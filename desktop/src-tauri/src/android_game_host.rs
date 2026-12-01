use openssl::{
    asn1::Asn1Time,
    hash::MessageDigest,
    pkey::{PKey, Private},
    rsa::Rsa,
    sign::Signer,
    x509::{X509NameBuilder, X509},
};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::{self, Cursor, Read, Seek, SeekFrom, Write},
    path::Path,
    sync::atomic::{AtomicBool, Ordering},
};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

const HOST: &[u8] = include_bytes!("../../web-game-templates/android-host.zip");
const PHONE_CONTROLLER: [(&str, &[u8]); 3] = [
    (
        "controller.html",
        include_bytes!("../../../reference/game-kit/web/controller.html"),
    ),
    (
        "controller.css",
        include_bytes!("../../../reference/game-kit/web/controller.css"),
    ),
    (
        "controller.js",
        include_bytes!("../../../reference/game-kit/web/controller.js"),
    ),
];
const ORIGINAL: &str = "com.ecojust.neonrushtv";
const SIGNATURE_ALGORITHM: u32 = 0x0103; // RSA PKCS#1 v1.5 with SHA-256

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

pub(crate) fn package_name(id: &str) -> String {
    format!("com.puretv.g{}", &format!("{:x}", Sha256::digest(id))[..10])
}

fn utf16(s: &str) -> Vec<u8> {
    s.encode_utf16().flat_map(u16::to_le_bytes).collect()
}

// The precompiled resource table starts with an unstyled UTF-8 string pool.
fn replace_labels(table: &mut Vec<u8>, title: &str) -> Result<()> {
    fn read(data: &[u8], at: usize) -> u32 {
        u32::from_le_bytes(data[at..at + 4].try_into().unwrap())
    }
    fn put(data: &mut [u8], at: usize, value: usize) {
        data[at..at + 4].copy_from_slice(&(value as u32).to_le_bytes());
    }
    const POOL: usize = 12;
    let pool_end = POOL + read(table, POOL + 4) as usize;
    let start = POOL + read(table, POOL + 20) as usize;
    let count = read(table, POOL + 8) as usize;
    if read(table, POOL + 12) != 0 || read(table, POOL + 16) != 256 {
        return Err("unexpected APK label pool".into());
    }
    let mut strings = Vec::new();
    for index in 0..count {
        let field = POOL + 28 + 4 * index;
        let offset = start + read(table, field) as usize;
        let byte_length = offset + if table[offset] & 0x80 == 0 { 1 } else { 2 };
        let content = byte_length + if table[byte_length] & 0x80 == 0 { 1 } else { 2 };
        let nul = table[content..pool_end]
            .iter()
            .position(|byte| *byte == 0)
            .ok_or("invalid APK label pool")?
            + content;
        put(table, field, strings.len());
        let label = match &table[content..nul] {
            bytes if bytes == "电视游戏".as_bytes() => title,
            b"pureTV TV TV" => title,
            _ => {
                strings.extend_from_slice(&table[offset..=nul]);
                continue;
            }
        };
        if label.is_empty() || label.len() > 0x7fff || label.contains('\0') {
            return Err("游戏名称无效".into());
        }
        for length in [label.encode_utf16().count(), label.len()] {
            if length > 127 {
                strings.push(0x80 | (length >> 8) as u8);
            }
            strings.push(length as u8);
        }
        strings.extend_from_slice(label.as_bytes());
        strings.push(0);
    }
    strings.resize((strings.len() + 3) & !3, 0);
    let new_size = table.len() + strings.len() - (pool_end - start);
    put(table, 4, new_size);
    put(table, POOL + 4, start + strings.len() - POOL);
    table.splice(start..pool_end, strings);
    Ok(())
}

fn identity(directory: &Path) -> Result<(PKey<Private>, X509)> {
    let path = directory.join("game-apk-signing.pem");
    if path.exists() {
        let pem = fs::read(path)?;
        return Ok((PKey::private_key_from_pem(&pem)?, X509::from_pem(&pem)?));
    }
    let key = PKey::from_rsa(Rsa::generate(2048)?)?;
    let mut name = X509NameBuilder::new()?;
    name.append_entry_by_text("CN", "PlayLink Local Games")?;
    let name = name.build();
    let mut cert = X509::builder()?;
    cert.set_version(2)?;
    cert.set_subject_name(&name)?;
    cert.set_issuer_name(&name)?;
    cert.set_pubkey(&key)?;
    cert.set_not_before(Asn1Time::days_from_now(0)?.as_ref())?;
    cert.set_not_after(Asn1Time::days_from_now(10950)?.as_ref())?;
    cert.sign(&key, MessageDigest::sha256())?;
    let cert = cert.build();
    let mut pending = tempfile::NamedTempFile::new_in(directory)?;
    pending.write_all(&key.private_key_to_pem_pkcs8()?)?;
    pending.write_all(&cert.to_pem()?)?;
    match pending.persist_noclobber(&path) {
        Ok(_) => Ok((key, cert)),
        Err(error) if error.error.kind() == io::ErrorKind::AlreadyExists => identity(directory),
        Err(error) => Err(error.error.into()),
    }
}

fn length_prefixed(data: &[u8]) -> Vec<u8> {
    [(data.len() as u32).to_le_bytes().as_slice(), data].concat()
}

// Android v2 hashes three separate regions in 1 MiB chunks. Stream the archive
// so exporting large web bundles never needs a second copy of the APK in RAM.
fn sign(
    mut zip: fs::File,
    key: &PKey<Private>,
    cert: &X509,
    mut output: impl Write,
    cancel: &AtomicBool,
) -> Result<()> {
    let end = zip.seek(SeekFrom::End(-22))?;
    let mut eocd = [0; 22];
    zip.read_exact(&mut eocd)?;
    if &eocd[..4] != b"PK\x05\x06" || end > u32::MAX as u64 {
        return Err("游戏超出 Android APK 的 ZIP32 格式上限".into());
    }
    let central = u32::from_le_bytes(eocd[16..20].try_into()?) as u64;
    let central_bytes = end
        .checked_sub(central)
        .ok_or("invalid APK central directory")?;
    zip.rewind()?;
    let mut buffer = vec![0; 1024 * 1024];
    let mut chunks = Vec::new();
    for mut remaining in [central, central_bytes, 22] {
        while remaining != 0 {
            if cancel.load(Ordering::Acquire) {
                return Err("游戏 APK 操作已取消".into());
            }
            let count = remaining.min(buffer.len() as u64) as usize;
            zip.read_exact(&mut buffer[..count])?;
            let mut hash = Sha256::new();
            hash.update([0xa5]);
            hash.update((count as u32).to_le_bytes());
            hash.update(&buffer[..count]);
            chunks.extend_from_slice(&hash.finalize());
            remaining -= count as u64;
        }
    }
    let mut hash = Sha256::new();
    hash.update([0x5a]);
    hash.update(((chunks.len() / 32) as u32).to_le_bytes());
    hash.update(chunks);
    let algorithm = SIGNATURE_ALGORITHM.to_le_bytes();
    let digest =
        length_prefixed(&[algorithm.as_slice(), &length_prefixed(&hash.finalize())].concat());
    let certificates = length_prefixed(&cert.to_der()?);
    let data = [
        length_prefixed(&digest),
        length_prefixed(&certificates),
        length_prefixed(&[]),
    ]
    .concat();
    let mut signer = Signer::new(MessageDigest::sha256(), key)?;
    signer.update(&data)?;
    let signature = length_prefixed(
        &[
            algorithm.as_slice(),
            &length_prefixed(&signer.sign_to_vec()?),
        ]
        .concat(),
    );
    let signer = [
        length_prefixed(&data),
        length_prefixed(&signature),
        length_prefixed(&key.public_key_to_der()?),
    ]
    .concat();
    let value = length_prefixed(&length_prefixed(&signer));
    let entry_size = (value.len() as u64 + 4).to_le_bytes();
    let size = (value.len() as u64 + 4 + 8 + 24).to_le_bytes();
    let block = [
        size.as_slice(),
        &entry_size,
        &0x7109871au32.to_le_bytes(),
        &value,
        &size,
        b"APK Sig Block 42",
    ]
    .concat();
    eocd[16..20].copy_from_slice(&u32::try_from(central + block.len() as u64)?.to_le_bytes());
    zip.rewind()?;
    io::copy(&mut (&mut zip).take(central), &mut output)?;
    output.write_all(&block)?;
    io::copy(&mut zip.take(central_bytes), &mut output)?;
    output.write_all(&eocd)?;
    Ok(())
}

pub(crate) fn archive(
    directory: &Path,
    template: &[u8],
    id: &str,
    title: &str,
    icon: &[u8],
) -> Result<ZipWriter<fs::File>> {
    let mut skeleton = ZipArchive::new(Cursor::new(template))?;
    let mut archive = ZipWriter::new(tempfile::tempfile_in(directory)?);
    let stored = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Stored)
        .last_modified_time(zip::DateTime::default())
        .with_alignment(4);
    let original = utf16(ORIGINAL);
    let package = utf16(&package_name(id));
    for i in 0..skeleton.len() {
        let mut member = skeleton.by_index(i)?;
        let name = member.name()?.into_owned();
        let mut bytes = Vec::new();
        member.read_to_end(&mut bytes)?;
        if matches!(name.as_str(), "AndroidManifest.xml" | "resources.arsc") {
            let position = bytes
                .windows(original.len())
                .position(|data| data == original)
                .ok_or("missing APK package placeholder")?;
            bytes[position..position + original.len()].copy_from_slice(&package);
        }
        if name == "resources.arsc" {
            replace_labels(&mut bytes, title)?;
        } else if name.ends_with(".png") {
            bytes = icon.to_vec();
        }
        archive.start_file(name, stored)?;
        archive.write_all(&bytes)?;
    }
    Ok(archive)
}

pub(crate) fn finish(
    directory: &Path,
    archive: ZipWriter<fs::File>,
    output: impl Write,
    cancel: &AtomicBool,
) -> Result<()> {
    let (key, cert) = identity(directory)?;
    sign(archive.finish()?, &key, &cert, output, cancel)
}

pub(crate) fn build<'a>(
    directory: &Path,
    root: &Path,
    id: &str,
    files: impl Iterator<Item = &'a str>,
    title: &str,
    output: impl Write,
    cancel: &AtomicBool,
) -> Result<()> {
    let icon = fs::read(root.join("web").join(id).join("thumb.png"))?;
    let mut archive = archive(directory, HOST, id, title, &icon)?;
    let compressed = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
    let prefix = format!("web/{id}/");
    let mut index = Vec::new();
    for path in files {
        if cancel.load(Ordering::Acquire) {
            return Err("游戏 APK 操作已取消".into());
        }
        // At the root of the Android WebView, ../playlink-gamepad.js resolves
        // to /playlink-gamepad.js. Use the same verified bytes as the web entry.
        let name = if matches!(path, "web/playlink-gamepad.js" | "web/puretv-gamepad.js") {
            &path["web/".len()..]
        } else if let Some(name) = path.strip_prefix(&prefix) {
            name
        } else {
            continue;
        };
        if matches!(name, "tv.html" | "assets-index.json") {
            continue;
        }
        let name = if name == "android-entry.html" {
            "tv.html"
        } else {
            name
        };
        archive.start_file(format!("assets/{name}"), compressed)?;
        io::copy(&mut fs::File::open(root.join(path))?, &mut archive)?;
        index.push(name);
    }
    if !index.contains(&"tv.html") {
        return Err("游戏缺少 Android 入口".into());
    }
    if !index.contains(&"controller.html") && index.contains(&"game-config.json") {
        let config = fs::File::open(root.join("web").join(id).join("game-config.json"))?;
        let config: serde_json::Value = serde_json::from_reader(config)?;
        if config["phoneControllerButtons"]
            .as_u64()
            .is_some_and(|count| count > 0)
        {
            for (name, data) in PHONE_CONTROLLER {
                if !index.contains(&name) {
                    archive.start_file(format!("assets/{name}"), compressed)?;
                    archive.write_all(data)?;
                    index.push(name);
                }
            }
        }
    }
    archive.start_file("assets/assets-index.json", compressed)?;
    serde_json::to_writer(&mut archive, &index)?;
    finish(directory, archive, output, cancel)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn phone_enabled_project_exports_the_shared_phone_page_and_indexes_its_assets() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path();
        let game = root.join("web/original");
        fs::create_dir_all(&game).unwrap();
        fs::write(game.join("thumb.png"), []).unwrap();
        fs::write(game.join("android-entry.html"), "<title>露境</title>").unwrap();
        fs::write(
            game.join("game-config.json"),
            r#"{"phoneControllerButtons":9}"#,
        )
        .unwrap();
        let files = [
            "web/original/android-entry.html",
            "web/original/game-config.json",
        ];
        let mut buffer = Vec::new();
        build(
            root,
            root,
            "original",
            files.into_iter(),
            "露境",
            &mut buffer,
            &AtomicBool::new(false),
        )
        .unwrap();
        let mut apk = ZipArchive::new(Cursor::new(buffer)).unwrap();
        let index: Vec<String> =
            serde_json::from_reader(apk.by_name("assets/assets-index.json").unwrap()).unwrap();
        for (name, expected) in PHONE_CONTROLLER {
            assert_eq!(index.iter().filter(|path| path.as_str() == name).count(), 1);
            let mut actual = Vec::new();
            apk.by_name(&format!("assets/{name}"))
                .unwrap()
                .read_to_end(&mut actual)
                .unwrap();
            assert_eq!(actual, expected);
        }
    }
}
