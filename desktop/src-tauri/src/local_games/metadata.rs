//! Metadata and image bytes for a user-selected game project.
use image::{DynamicImage, ImageFormat, ImageReader};
use serde::Deserialize;
use std::{
    fs,
    io::{Cursor, Read},
    path::{Component, Path},
};

const MAX_MANIFEST: u64 = 64 * 1024;
const MAX_COVER: u64 = 4 * 1024 * 1024;
const MAX_DIMENSION: u32 = 4096;
const INVALID_MANIFEST: &str = "game.json 必须是有效的 JSON 对象，名称和封面路径须为文本。";
const INVALID_IMAGE: &str = "封面必须是可解码的 PNG 或 JPEG 图片。";
pub(super) const LEGACY: &str = "请补充 game.json 和封面，然后重新添加此文件夹。";

#[derive(Default, Deserialize)]
struct Manifest {
    title: Option<String>,
    name: Option<String>,
    #[serde(default)]
    author: serde_json::Value,
    #[serde(default, rename = "builtAt")]
    built_at: serde_json::Value,
    cover: Option<String>,
}

fn read_project_file(
    root: &Path,
    relative: &str,
    limit: u64,
    too_large: &str,
) -> Result<Vec<u8>, String> {
    let path = root
        .join(relative)
        .canonicalize()
        .map_err(|_| format!("无法读取游戏文件：{relative}"))?;
    if !path.starts_with(root) || !path.is_file() {
        return Err(format!("游戏文件必须位于游戏文件夹内：{relative}"));
    }
    let mut bytes = Vec::new();
    fs::File::open(path)
        .and_then(|file| file.take(limit + 1).read_to_end(&mut bytes))
        .map_err(|_| format!("无法读取游戏文件：{relative}"))?;
    if bytes.len() as u64 > limit {
        return Err(too_large.into());
    }
    Ok(bytes)
}

pub(super) fn title(value: Option<&str>) -> Result<&str, String> {
    let input = value.unwrap_or_default();
    if input.chars().any(char::is_control) {
        return Err("游戏名称不能包含控制字符。".into());
    }
    let title = input.trim();
    if title.is_empty() || title.chars().count() > 120 {
        return Err("游戏名称应包含 1 至 120 个字符。".into());
    }
    Ok(title)
}

fn manifest(root: &Path) -> Result<Option<Manifest>, String> {
    match fs::symlink_metadata(root.join("game.json")) {
        Ok(_) => {
            let bytes = read_project_file(
                root,
                "game.json",
                MAX_MANIFEST,
                "game.json 不能超过 64 KiB。",
            )?;
            if bytes.iter().copied().find(|b| !b.is_ascii_whitespace()) != Some(b'{') {
                return Err(INVALID_MANIFEST.into());
            }
            serde_json::from_slice(&bytes)
                .map(Some)
                .map_err(|_| INVALID_MANIFEST.into())
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(_) => Err("无法读取游戏文件：game.json".into()),
    }
}

pub(super) fn author(root: &Path) -> Option<String> {
    let manifest = manifest(root).ok()??;
    let author = manifest.author.as_str()?.trim();
    (!author.is_empty()).then(|| author.to_owned())
}

pub(super) fn built_at(root: &Path) -> Option<String> {
    let manifest = manifest(root).ok()??;
    manifest
        .built_at
        .as_str()
        .and_then(crate::offline_game_library::build_time)
}

pub(super) fn metadata(
    root: &Path,
    explicit_title: Option<&str>,
    explicit_cover: Option<&str>,
) -> Result<(String, String), String> {
    let manifest = match manifest(root)? {
        Some(manifest) => manifest,
        None if explicit_title.is_some() && explicit_cover.is_some() => Manifest::default(),
        None => {
            return Err("请在游戏文件夹中添加 game.json，填写游戏名称 title 和封面 cover。".into())
        }
    };
    let name = title(
        explicit_title
            .or(manifest.title.as_deref())
            .or(manifest.name.as_deref()),
    )?;
    let cover = explicit_cover
        .or(manifest.cover.as_deref())
        .unwrap_or_default()
        .trim();
    if cover.is_empty() {
        return Err("请在 game.json 的 cover 中填写封面图片的相对路径。".into());
    }
    Ok((name.to_owned(), cover.to_owned()))
}

pub(super) fn decode_cover(root: &Path, cover: &str) -> Result<DynamicImage, String> {
    let relative = Path::new(cover);
    if cover.contains(['\\', ':', '\0'])
        || relative
            .components()
            .any(|part| !matches!(part, Component::Normal(_) | Component::CurDir))
        || relative.file_name().is_none()
    {
        return Err("封面必须使用游戏文件夹内的相对路径。".into());
    }
    let format = match relative
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase()
        .as_str()
    {
        "png" => ImageFormat::Png,
        "jpg" | "jpeg" => ImageFormat::Jpeg,
        _ => return Err(INVALID_IMAGE.into()),
    };
    let bytes = read_project_file(root, cover, MAX_COVER, "封面文件不能超过 4 MiB。")?;
    let reader = || ImageReader::with_format(Cursor::new(&bytes), format);
    let (width, height) = reader().into_dimensions().map_err(|_| INVALID_IMAGE)?;
    if width == 0 || height == 0 || width.max(height) > MAX_DIMENSION {
        return Err("封面边长必须在 1 至 4096 像素之间。".into());
    }
    let mut decoder = reader();
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(MAX_DIMENSION);
    limits.max_image_height = Some(MAX_DIMENSION);
    decoder.limits(limits);
    decoder.decode().map_err(|_| INVALID_IMAGE.into())
}

pub(super) fn thumbnail_png(
    image: DynamicImage,
    width: u32,
    height: u32,
) -> Result<Vec<u8>, String> {
    let thumbnail = if image.width() > width || image.height() > height {
        image.thumbnail(width, height)
    } else {
        image
    };
    let mut out = Cursor::new(Vec::new());
    DynamicImage::ImageRgba8(thumbnail.into_rgba8())
        .write_to(&mut out, ImageFormat::Png)
        .map_err(|_| "无法生成游戏封面。")?;
    Ok(out.into_inner())
}
