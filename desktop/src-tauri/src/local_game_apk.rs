//! Build a signed TV app from the public web files of a registered local project.
use crate::{android_game_host, local_games, market::Progress, web_game_apk};
use std::{
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    sync::atomic::{AtomicBool, Ordering},
    time::{Duration, Instant},
};
use tempfile::NamedTempFile;
use zip::{write::SimpleFileOptions, CompressionMethod};

const HOST: &[u8] = include_bytes!("../../web-game-templates/local-android-host.zip");

// The selected folder is a published web root. A game's data format need not
// have a known extension (e.g. Unity data or a fetched extensionless level).
fn web_asset(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    let (stem, ext) = lower.rsplit_once('.').unwrap_or((&lower, ""));
    let build_file = matches!(
        stem,
        "vite.config"
            | "webpack.config"
            | "rollup.config"
            | "esbuild.config"
            | "babel.config"
            | "postcss.config"
            | "tailwind.config"
            | "eslint.config"
            | "prettier.config"
            | "jest.config"
            | "vitest.config"
            | "playwright.config"
            | "svelte.config"
            | "next.config"
            | "nuxt.config"
    ) || lower.ends_with(".js.map")
        || lower.ends_with(".css.map")
        || stem == "tsconfig"
        || stem.starts_with("tsconfig.")
        || matches!(
            lower.as_str(),
            "package.json"
                | "package-lock.json"
                | "npm-shrinkwrap.json"
                | "composer.json"
                | "deno.json"
                | "jsconfig.json"
                | "cargo.toml"
                | "pyproject.toml"
                | "makefile"
                | "cmakelists.txt"
                | "dockerfile"
                | "gradlew"
                | "bun.lockb"
                | "yarn.lock"
                | "pnpm-workspace.yaml"
                | "pnpm-lock.yaml"
        )
        || matches!(
            ext,
            "lock"
                | "sh"
                | "ps1"
                | "bat"
                | "cmd"
                | "pyc"
                | "gradle"
                | "apk"
                | "aab"
                | "exe"
                | "dmg"
                | "deb"
        );
    let private_file = lower.starts_with("id_rsa")
        || lower.starts_with("id_ed25519")
        || lower.starts_with("id_ecdsa")
        || lower.starts_with("client_secret")
        || lower.contains("-firebase-adminsdk-")
        || matches!(
            lower.as_str(),
            "credentials.json"
                | "credentials"
                | "service-account.json"
                | "service_account.json"
                | "google-services.json"
                | "mcp-session.json"
                | "game-mcp-session.json"
                | "local.properties"
                | "gradle.properties"
        )
        || matches!(
            ext,
            "key" | "pem" | "p12" | "pfx" | "jks" | "keystore" | "ppk" | "mobileprovision"
        );
    !build_file && !private_file
}

struct Asset {
    name: String,
    path: PathBuf,
    metadata: fs::Metadata,
}

fn files(root: &Path, cancel: &AtomicBool) -> Result<Vec<Asset>, String> {
    let mut dirs = vec![root.to_owned()];
    let mut assets = Vec::new();
    while let Some(dir) = dirs.pop() {
        if dir.canonicalize().map_err(|e| e.to_string())? != dir {
            return Err("游戏目录已移动，请重新打包。".into());
        }
        for item in fs::read_dir(dir).map_err(|e| e.to_string())? {
            if cancel.load(Ordering::Acquire) {
                return Err("游戏 APK 操作已取消".into());
            }
            let item = item.map_err(|e| e.to_string())?;
            let name = item
                .file_name()
                .into_string()
                .map_err(|_| "游戏资源路径不是 UTF-8。")?;
            if name.starts_with('.')
                || matches!(
                    name.as_str(),
                    "node_modules"
                        | "__pycache__"
                        | "target"
                        | "vendor-bundle"
                        | "build-tools"
                        | "venv"
                )
            {
                continue;
            }
            let path = item.path();
            let kind = item.file_type().map_err(|e| e.to_string())?;
            if kind.is_symlink() {
                if web_asset(&name) || path.is_dir() {
                    return Err(format!(
                        "请将符号链接替换为游戏目录内的实际文件后再打包：{}",
                        path.display()
                    ));
                }
            } else if kind.is_dir() {
                dirs.push(path);
            } else if kind.is_file() && web_asset(&name) {
                let relative = path.strip_prefix(root).map_err(|e| e.to_string())?;
                let parts = relative
                    .iter()
                    .map(|c| c.to_str().ok_or("游戏资源路径不是 UTF-8。"))
                    .collect::<Result<Vec<_>, _>>()?;
                if parts
                    .iter()
                    .any(|part| part.contains(['\\', ':']) || part.chars().any(char::is_control))
                {
                    return Err(format!("电视不能读取此资源路径：{}", relative.display()));
                }
                assets.push(Asset {
                    name: parts.join("/"),
                    metadata: item.metadata().map_err(|e| e.to_string())?,
                    path,
                });
            }
        }
    }
    assets.sort_unstable_by(|a, b| a.name.cmp(&b.name));
    Ok(assets)
}

pub(crate) fn prepare(
    directory: &Path,
    game: &local_games::LocalGame,
    cancel: &AtomicBool,
    report: impl FnMut(Progress) -> Result<(), String>,
) -> Result<web_game_apk::GameApk, String> {
    let icon = local_games::apk_cover_png(game)?;
    build(
        directory,
        &game.directory,
        &game.id,
        &game.title,
        &icon,
        cancel,
        report,
    )
}

fn build(
    directory: &Path,
    root: &Path,
    id: &str,
    title: &str,
    icon: &[u8],
    cancel: &AtomicBool,
    mut report: impl FnMut(Progress) -> Result<(), String>,
) -> Result<web_game_apk::GameApk, String> {
    let mut progress = |downloaded, total| {
        report(Progress {
            stage: "preparing".into(),
            downloaded,
            total,
            item_id: Some(id.into()),
        })
    };
    progress(0, 0)?;
    let assets = files(root, cancel)?;
    if !assets.iter().any(|file| file.name == "index.html") {
        return Err("游戏文件夹中找不到可读取的 index.html。".into());
    }
    let total = assets.iter().map(|a| a.metadata.len()).sum();
    progress(0, total)?;
    let mut zip = android_game_host::archive(directory, HOST, id, (title, title), icon)
        .map_err(|e| e.to_string())?;
    let compressed = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Deflated)
        .last_modified_time(zip::DateTime::default());
    let mut buffer = vec![0; 64 * 1024];
    let mut written = 0;
    let mut last_report = Instant::now();
    for asset in assets {
        let resolved = asset.path.canonicalize().map_err(|e| e.to_string())?;
        if resolved != asset.path || !resolved.starts_with(root) {
            return Err(format!("游戏资源已移动，请重新打包：{}", asset.name));
        }
        zip.start_file(format!("assets/game/{}", asset.name), compressed)
            .map_err(|e| e.to_string())?;
        let mut file = fs::File::open(resolved).map_err(|e| e.to_string())?;
        let opened = file.metadata().map_err(|e| e.to_string())?;
        if !opened.is_file() || opened.modified().ok() != asset.metadata.modified().ok() {
            return Err(format!("游戏资源已更改，请重新打包：{}", asset.name));
        }
        #[cfg(unix)]
        {
            use std::os::unix::fs::MetadataExt;
            if (opened.dev(), opened.ino()) != (asset.metadata.dev(), asset.metadata.ino()) {
                return Err(format!("游戏资源已移动，请重新打包：{}", asset.name));
            }
        }
        let mut bytes = 0;
        loop {
            if cancel.load(Ordering::Acquire) {
                return Err("游戏 APK 操作已取消".into());
            }
            let count = file.read(&mut buffer).map_err(|e| e.to_string())?;
            if count == 0 {
                break;
            }
            zip.write_all(&buffer[..count]).map_err(|e| e.to_string())?;
            bytes += count as u64;
            written += count as u64;
            if bytes > asset.metadata.len() {
                break;
            }
            if last_report.elapsed() >= Duration::from_millis(200) {
                progress(written, total)?;
                last_report = Instant::now();
            }
        }
        if bytes != asset.metadata.len()
            || file.metadata().map_err(|e| e.to_string())?.modified().ok() != opened.modified().ok()
        {
            return Err(format!("游戏资源已更改，请重新打包：{}", asset.name));
        }
    }
    let mut output = NamedTempFile::new_in(directory).map_err(|e| e.to_string())?;
    android_game_host::finish(directory, zip, &mut output, cancel).map_err(|e| e.to_string())?;
    let apk = web_game_apk::cache_built_apk(directory, id, output, cancel)?;
    progress(total, total)?;
    Ok(apk)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;
    use zip::ZipArchive;

    #[test]
    fn signed_package_uses_registered_identity_and_current_public_web_files() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().canonicalize().unwrap().join("果园 发布");
        fs::create_dir_all(root.join("画 面")).unwrap();
        let entry = include_bytes!("../../docs/examples/snake/index.html");
        fs::write(root.join("index.html"), entry).unwrap();
        fs::write(root.join("画 面/apple.png"), b"first image").unwrap();
        fs::write(root.join("画 面/第一关"), b"level 1").unwrap();
        fs::write(root.join("engine.tablepack"), b"custom data").unwrap();
        fs::write(root.join("game.config.json"), b"{}").unwrap();
        fs::write(root.join("game.json"), r#"{"title":"果园"}"#).unwrap();
        fs::create_dir_all(root.join("node_modules/lib")).unwrap();
        for secret in [
            "node_modules/lib/index.js",
            ".env",
            "signing.pem",
            "store.jks",
            "previous.apk",
            "vite.config.js",
            "package-lock.json",
        ] {
            fs::write(root.join(secret), b"private").unwrap();
        }
        let title = "果园🍎".repeat(40);
        let icon = include_bytes!("../icons/32x32.png");
        let cancel = AtomicBool::new(false);
        let make =
            |id: &str| build(temp.path(), &root, id, &title, icon, &cancel, |_| Ok(())).unwrap();
        let apk = make("orchard");
        assert_eq!(
            apk.package_name.as_deref(),
            Some(android_game_host::package_name("orchard").as_str())
        );
        let bytes = fs::read(&apk.path).unwrap();
        assert!(bytes.windows(16).any(|w| w == b"APK Sig Block 42"));
        let mut zip = ZipArchive::new(Cursor::new(&bytes)).unwrap();
        let mut names = zip
            .file_names()
            .map(|s| s.unwrap().into_owned())
            .filter(|s| s.starts_with("assets/game/"))
            .collect::<Vec<_>>();
        names.sort();
        assert_eq!(
            names,
            [
                "assets/game/engine.tablepack",
                "assets/game/game.config.json",
                "assets/game/game.json",
                "assets/game/index.html",
                "assets/game/画 面/apple.png",
                "assets/game/画 面/第一关"
            ]
        );
        let mut member = |name: &str| {
            let mut bytes = Vec::new();
            zip.by_name(name).unwrap().read_to_end(&mut bytes).unwrap();
            bytes
        };
        assert_eq!(member("assets/game/index.html"), entry);
        assert_eq!(member("res/drawable-nodpi-v4/ic_game.png"), icon);
        assert_eq!(member("res/drawable-nodpi-v4/banner.png"), icon);
        let title_bytes = [&[0x80, 160, 0x81, 144][..], title.as_bytes()].concat();
        assert!(member("resources.arsc")
            .windows(title_bytes.len())
            .any(|w| w == title_bytes));
        fs::write(&apk.path, b"broken cache").unwrap();
        assert_eq!(make("orchard").path, apk.path);
        assert_eq!(fs::read(&apk.path).unwrap(), bytes);
        fs::write(root.join("画 面/apple.png"), b"other image").unwrap();
        let edited = make("orchard");
        assert_ne!(edited.sha256, apk.sha256);
        assert_eq!(edited.package_name, apk.package_name);
        assert_ne!(make("other").package_name, apk.package_name);
    }

    #[cfg(unix)]
    #[test]
    fn external_symlinks_and_cancel_do_not_publish() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().canonicalize().unwrap().join("game");
        fs::create_dir(&root).unwrap();
        fs::write(root.join("index.html"), "hello").unwrap();
        let private = temp.path().join("device-key.pem");
        fs::write(&private, "private").unwrap();
        std::os::unix::fs::symlink(private, root.join("image.png")).unwrap();
        let result = build(
            temp.path(),
            &root,
            "id",
            "Game",
            &[],
            &AtomicBool::new(false),
            |_| Ok(()),
        );
        assert!(result.err().unwrap().contains("image.png"));
        fs::remove_file(root.join("image.png")).unwrap();
        let cancel = AtomicBool::new(false);
        let result = build(temp.path(), &root, "id", "Game", &[], &cancel, |progress| {
            if progress.total > 0 {
                cancel.store(true, Ordering::Release);
            }
            Ok(())
        });
        assert!(result.err().unwrap().contains("取消"));
        assert!(!temp.path().join("game-apks").exists());
    }
}
