//! Fetch the library index independently of game payloads. A revision's files
//! keep their published relative layout for the desktop player and APK assembler.
use crate::market::Progress;
use reqwest::{blocking::Client, redirect::Policy, StatusCode};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::HashSet,
    fs::{self, File},
    io::{self, Read, Write},
    path::{Path, PathBuf},
    sync::atomic::{AtomicBool, Ordering},
    time::{Duration, Instant},
};
use tauri::Manager;
use tempfile::NamedTempFile;

const SOURCE: &str = "https://apps.b14f.com/game-library/";
const RELEASE_SOURCE: &str = concat!(
    "https://raw.githubusercontent.com/ecojust/PlayLink/",
    env!("PLAYLINK_GAME_REVISION"),
    "/game-library/"
);
const INDEX_LIMIT: u64 = 4 * 1024 * 1024;
// Release receipts for directory listings and published projects awaiting a mirror sync.
const ORIGINAL_INDEX: &[u8] = include_bytes!("../../../game-library/web/catalog.json");
const INVALID: &str = "游戏库清单无效";

#[derive(Debug, Deserialize, Serialize)]
pub(crate) struct Catalog {
    version: u32,
    #[serde(rename = "gameLanguage", skip_serializing_if = "Option::is_none")]
    game_language: Option<String>,
    groups: Vec<Group>,
    pub(crate) shared: Vec<Asset>,
    games: Vec<Game>,
}
#[derive(Debug, Deserialize, Serialize)]
struct Group {
    id: String,
    zh: String,
    en: String,
}
#[derive(Debug, Deserialize, Serialize)]
struct Labels {
    zh: String,
    en: String,
}
#[derive(Debug, Deserialize, Serialize)]
pub(crate) struct Game {
    pub id: String,
    pub(crate) zh: String,
    pub(crate) en: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    author: Option<String>,
    category: String,
    pub kind: String,
    #[serde(rename = "playUrl", skip_serializing)]
    play_url: Option<String>,
    #[serde(rename = "versionCode", skip_serializing_if = "Option::is_none")]
    version_code: Option<u32>,
    #[serde(
        rename = "builtAt",
        default,
        deserialize_with = "deserialize_built_at",
        skip_serializing_if = "Option::is_none"
    )]
    built_at: Option<String>,
    #[serde(
        rename = "releaseBase",
        skip_deserializing,
        skip_serializing_if = "Option::is_none"
    )]
    release_base: Option<&'static str>,
    #[serde(
        rename = "releaseShared",
        skip_deserializing,
        skip_serializing_if = "Option::is_none"
    )]
    release_shared: Option<Vec<Asset>>,
    #[serde(skip_deserializing, skip_serializing_if = "Option::is_none")]
    downloaded: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    controls: Option<Labels>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub apk: Option<Apk>,
    pub(crate) files: Vec<Asset>,
}
#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Apk {
    pub file_name: String,
    pub bytes: u64,
    pub sha256: String,
}
#[derive(Debug, Clone, Deserialize, Serialize)]
pub(crate) struct Asset {
    pub(crate) path: String,
    bytes: u64,
    sha256: String,
}

impl Game {
    pub(crate) fn shared_assets<'a>(&'a self, mirror_shared: &'a [Asset]) -> &'a [Asset] {
        self.release_shared.as_deref().unwrap_or(mirror_shared)
    }

    fn official_web_project(&self) -> bool {
        let page = format!(
            "https://ecojust.github.io/PlayLink/games/{}/tv.html",
            self.id
        );
        self.kind == "project" && self.play_url.as_deref() == Some(page.as_str())
    }

    fn covers_release(&self, release: &Self) -> bool {
        let Some(minimum) = release.version_code else {
            return true;
        };
        if let Some(version) = self.version_code {
            return version >= minimum;
        }
        // Older mirrors publish the config receipt without a separate version code.
        let path = format!("web/{}/game-config.json", self.id);
        let config = release.files.iter().find(|file| file.path == path);
        config.is_some_and(|config| {
            self.files
                .iter()
                .any(|file| file.path == path && file.sha256 == config.sha256)
        })
    }

    fn has_web_entry(&self) -> bool {
        let entry = format!("web/{}/tv.html", self.id);
        self.files
            .iter()
            .any(|file| file.path == entry && file.bytes > 0)
    }

    fn has_build_metadata(&self) -> bool {
        let receipt = format!("web/{}/build-info.json", self.id);
        self.built_at.is_some()
            && self
                .files
                .iter()
                .any(|file| file.path == receipt && file.bytes > 0)
    }
}

// The published format is UTC to whole seconds. Check the calendar explicitly:
// some date parsers silently normalize impossible dates such as February 30.
pub(crate) fn build_time(value: &str) -> Option<String> {
    let bytes = value.as_bytes();
    if bytes.len() != 20
        || bytes.iter().enumerate().any(|(i, byte)| match i {
            4 | 7 => *byte != b'-',
            10 => *byte != b'T',
            13 | 16 => *byte != b':',
            19 => *byte != b'Z',
            _ => !byte.is_ascii_digit(),
        })
    {
        return None;
    }
    let year: u32 = value[..4].parse().ok()?;
    let month: u32 = value[5..7].parse().ok()?;
    let day: u32 = value[8..10].parse().ok()?;
    let hour: u32 = value[11..13].parse().ok()?;
    let minute: u32 = value[14..16].parse().ok()?;
    let second: u32 = value[17..19].parse().ok()?;
    let days = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) => 29,
        2 => 28,
        _ => return None,
    };
    (year > 0 && day > 0 && day <= days && hour < 24 && minute < 60 && second < 60)
        .then(|| value.to_owned())
}

fn deserialize_built_at<'de, D>(deserializer: D) -> Result<Option<String>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let value = serde_json::Value::deserialize(deserializer)?;
    Ok(value.as_str().and_then(build_time))
}

fn safe_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 100
        && id
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

fn safe_name(name: &str) -> bool {
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    !stem.is_empty()
        && !name.ends_with('.')
        && name.len() <= 255
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b".-_".contains(&b))
        && !matches!(stem.as_str(), "CON" | "AUX" | "NUL" | "PRN")
        && !(stem.len() == 4
            && (stem.starts_with("COM") || stem.starts_with("LPT"))
            && stem.as_bytes()[3].is_ascii_digit())
}

fn digest_valid(digest: &str) -> bool {
    digest.len() == 64
        && digest
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

impl Catalog {
    pub(crate) fn game(&self, id: &str) -> Result<&Game, String> {
        self.games
            .iter()
            .find(|game| game.id == id)
            .ok_or_else(|| "游戏不在目录中".into())
    }

    fn with_release_projects(self) -> Result<Self, String> {
        Ok(self.with_release(Self::parse(ORIGINAL_INDEX)?))
    }

    fn with_release(mut self, release: Self) -> Self {
        // Attribution may be backfilled independently; build time must follow the
        // matching asset receipts and is only changed by whole-record replacement.
        for entry in &mut self.games {
            if entry
                .author
                .as_deref()
                .unwrap_or_default()
                .trim()
                .is_empty()
            {
                if let Ok(original) = release.game(&entry.id) {
                    entry.author.clone_from(&original.author);
                    entry.zh.clone_from(&original.zh);
                    entry.en.clone_from(&original.en);
                }
            }
        }
        let mirror_has_sdk = self.shared.iter().any(|file| {
            file.bytes > 0
                && matches!(
                    file.path.as_str(),
                    "web/playlink-gamepad.js" | "web/puretv-gamepad.js"
                )
        });
        let mirror_has_localization = self.game_language == release.game_language;
        for mut game in release.games {
            let existing = self.games.iter_mut().find(|entry| entry.id == game.id);
            let official = game.official_web_project();
            let use_release = match &existing {
                Some(entry) => {
                    !mirror_has_sdk
                        || !mirror_has_localization
                        || (official && !entry.covers_release(&game))
                        || (game.has_build_metadata()
                            && !entry.has_build_metadata()
                            && match (entry.version_code, game.version_code) {
                                (Some(mirror), Some(release)) => mirror <= release,
                                (Some(_), None) => false,
                                _ => true,
                            })
                }
                None => official,
            };
            if use_release {
                game.release_base = Some(RELEASE_SOURCE);
                game.release_shared = Some(release.shared.clone());
                if let Some(entry) = existing {
                    *entry = game;
                } else {
                    self.games.push(game);
                }
            }
        }
        for group in release.groups {
            if !self.groups.iter().any(|entry| entry.id == group.id)
                && self.games.iter().any(|game| game.category == group.id)
            {
                self.groups.push(group);
            }
        }
        self
    }

    fn parse(bytes: &[u8]) -> Result<Self, String> {
        let mut catalog: Self = serde_json::from_slice(bytes).map_err(|_| INVALID)?;
        let mut groups = HashSet::new();
        let mut ids = HashSet::new();
        let mut paths = HashSet::new();
        if catalog.version != 1
            || catalog
                .groups
                .iter()
                .any(|g| !safe_id(&g.id) || !groups.insert(&g.id))
        {
            return Err(INVALID.into());
        }
        let mut valid_asset = |file: &Asset| {
            file.path.len() <= 1024
                && file.path.split('/').all(safe_name)
                && digest_valid(&file.sha256)
                && paths.insert(file.path.to_ascii_lowercase())
        };
        for asset in &catalog.shared {
            if !asset
                .path
                .strip_prefix("web/")
                .is_some_and(|name| !name.contains('/'))
                || !valid_asset(asset)
            {
                return Err(INVALID.into());
            }
        }
        for game in &catalog.games {
            if !safe_id(&game.id)
                || !safe_name(&game.id)
                || !ids.insert(&game.id)
                || !groups.contains(&game.category)
                || !matches!(game.kind.as_str(), "project" | "online" | "hosted")
            {
                return Err(INVALID.into());
            }
            if let Some(apk) = &game.apk {
                if !safe_name(&apk.file_name)
                    || !apk.file_name.ends_with(".apk")
                    || apk.bytes == 0
                    || !digest_valid(&apk.sha256)
                {
                    return Err(INVALID.into());
                }
            } else if game.kind == "online" {
                return Err(INVALID.into());
            }
            let overlay = format!("web/{}/", game.id);
            if game
                .files
                .iter()
                .any(|file| !file.path.starts_with(&overlay) || !valid_asset(file))
            {
                return Err(INVALID.into());
            }
            if game.kind == "project"
                && ["tv.html", "android-entry.html"].iter().any(|name| {
                    !game
                        .files
                        .iter()
                        .any(|file| file.path == format!("{overlay}{name}"))
                })
            {
                return Err(INVALID.into());
            }
        }
        // Both old mirrors and saved catalogs can still advertise withdrawn games.
        let retired: Vec<&str> =
            serde_json::from_str(include_str!("../../src/retired-web-games.json"))
                .map_err(|_| INVALID)?;
        catalog
            .games
            .retain(|game| !retired.contains(&game.id.as_str()));
        Ok(catalog)
    }
}

fn client() -> Result<Client, String> {
    Client::builder()
        .https_only(true)
        .redirect(Policy::none())
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(300))
        .user_agent(concat!("PlayLink/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|_| "无法准备游戏下载".into())
}

fn read_index(source: impl Read) -> Result<Vec<u8>, String> {
    let mut bytes = Vec::new();
    source
        .take(INDEX_LIMIT + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| "无法读取游戏库清单")?;
    if bytes.len() as u64 > INDEX_LIMIT {
        return Err(INVALID.into());
    }
    Ok(bytes)
}

fn from_listing(bytes: &[u8]) -> Result<Catalog, String> {
    let html = std::str::from_utf8(bytes).map_err(|_| INVALID)?;
    let mut ids = HashSet::new();
    let lower = html.to_ascii_lowercase();
    for (i, _) in lower.match_indices("<a") {
        let start = i + 2;
        if !html
            .as_bytes()
            .get(start)
            .is_some_and(u8::is_ascii_whitespace)
        {
            continue;
        }
        let (attrs, _) = html[start..].split_once('>').ok_or(INVALID)?;
        if let Some(id) = crate::app_store::href_attribute(attrs)
            .and_then(|href| href.strip_suffix('/'))
            .filter(|id| safe_id(id))
        {
            ids.insert(id);
        }
    }
    if ids.is_empty() {
        return Err("游戏服务器未返回可识别的游戏列表".into());
    }
    let mut catalog = Catalog::parse(ORIGINAL_INDEX)?;
    // A listing has no mirror receipts. Keep this distinction in the saved index so
    // with_release_projects uses matching release files and shared scripts on every load.
    catalog.shared.clear();
    catalog
        .games
        .retain(|game| ids.contains(game.id.as_str()) && !game.official_web_project());
    Ok(catalog)
}

fn remote_catalog(client: &Client, base: &str) -> Result<Catalog, String> {
    let get = |name: &str| {
        client
            .get(format!("{base}{name}"))
            .timeout(Duration::from_secs(15))
            .send()
            .map_err(|_| "无法连接游戏库服务器")
    };
    let response = get("web/catalog.json")?;
    if response.status() == StatusCode::NOT_FOUND {
        let listing = get("web/")?
            .error_for_status()
            .map_err(|_| "无法读取游戏目录")?;
        return from_listing(&read_index(listing)?);
    }
    let response = response
        .error_for_status()
        .map_err(|_| "无法读取游戏库清单")?;
    Catalog::parse(&read_index(response)?)
}

fn saved(directory: &Path) -> Result<Catalog, String> {
    let file =
        File::open(directory.join("game-library/catalog.json")).map_err(|_| "本地尚无游戏目录")?;
    Catalog::parse(&read_index(file)?)?.with_release_projects()
}

fn refresh(directory: &Path, remote: Result<Catalog, String>) -> Result<Catalog, String> {
    let index = match remote {
        Ok(index) => index,
        Err(error) => return saved(directory).map_err(|_| error),
    };
    let directory = directory.join("game-library");
    fs::create_dir_all(&directory).map_err(|_| "无法创建游戏缓存目录")?;
    let mut temporary = NamedTempFile::new_in(&directory).map_err(|_| "无法创建游戏目录缓存")?;
    // Cache only the mirror response. Each Manager release supplies its own missing projects.
    serde_json::to_writer(&mut temporary, &index).map_err(|_| "无法写入游戏目录缓存")?;
    temporary
        .persist(directory.join("catalog.json"))
        .map_err(|_| "无法保存游戏目录缓存")?;
    index.with_release_projects()
}

pub(crate) fn catalog(directory: &Path) -> Result<Catalog, String> {
    saved(directory).or_else(|_| refresh(directory, remote_catalog(&client()?, SOURCE)))
}

fn revision_directory(directory: &Path, shared: &[Asset], game: &Game) -> Result<PathBuf, String> {
    let revision =
        serde_json::to_vec(&(game.shared_assets(shared), &game.files)).map_err(|_| INVALID)?;
    Ok(directory
        .join("game-library/games")
        .join(&game.id)
        .join(format!("{:x}", Sha256::digest(revision))))
}

fn with_download_status(directory: &Path, mut catalog: Catalog) -> Result<Catalog, String> {
    for game in &mut catalog.games {
        if game.has_web_entry() {
            let root = revision_directory(directory, &catalog.shared, game)?;
            // Downloads publish verified files by rename. Inspect their sizes
            // here; the player and APK builder verify hashes on actual use.
            game.downloaded = Some(
                game.shared_assets(&catalog.shared)
                    .iter()
                    .chain(&game.files)
                    .all(|file| {
                        fs::metadata(root.join(&file.path))
                            .is_ok_and(|info| info.is_file() && info.len() == file.bytes)
                    }),
            );
        }
    }
    Ok(catalog)
}

#[tauri::command]
pub(crate) async fn game_library_catalog(app: tauri::AppHandle) -> Result<Catalog, String> {
    let directory = app.path().app_data_dir().map_err(|_| "无法定位数据目录")?;
    tauri::async_runtime::spawn_blocking(move || {
        let catalog = refresh(
            &directory,
            client().and_then(|client| remote_catalog(&client, SOURCE)),
        )?;
        with_download_status(&directory, catalog)
    })
    .await
    .map_err(|_| "游戏目录任务异常结束")?
}

#[tauri::command]
pub(crate) async fn download_library_game(
    app: tauri::AppHandle,
    game_id: String,
    webview: tauri::Webview,
    on_progress: Option<tauri::ipc::JavaScriptChannelId>,
) -> Result<(), String> {
    let directory = app.path().app_data_dir().map_err(|_| "无法定位数据目录")?;
    let channel = on_progress.map(|id| id.channel_on(webview));
    tauri::async_runtime::spawn_blocking(move || ensure(&directory, &game_id, channel).map(|_| ()))
        .await
        .map_err(|_| "游戏下载任务异常结束")?
}

fn check_cancel(cancel: &AtomicBool) -> Result<(), String> {
    if cancel.load(Ordering::Acquire) {
        Err("游戏下载已取消".into())
    } else {
        Ok(())
    }
}

fn verified_copy(
    mut input: impl Read,
    mut output: impl Write,
    asset: &Asset,
    cancel: &AtomicBool,
    mut progress: impl FnMut(u64) -> Result<(), String>,
) -> Result<bool, String> {
    let mut sha = Sha256::new();
    let mut bytes = 0u64;
    let mut chunk = [0u8; 64 * 1024];
    loop {
        check_cancel(cancel)?;
        let size = input.read(&mut chunk).map_err(|_| "游戏文件读取中断")?;
        if size == 0 {
            break;
        }
        bytes += size as u64;
        if bytes > asset.bytes {
            return Ok(false);
        }
        sha.update(&chunk[..size]);
        output
            .write_all(&chunk[..size])
            .map_err(|_| "无法写入本地游戏文件")?;
        progress(bytes)?;
    }
    Ok(bytes == asset.bytes && format!("{:x}", sha.finalize()) == asset.sha256)
}

fn asset_url(base: &str, path: &str) -> String {
    // The catalog pins the original game bytes. The player's first download
    // retrieves them directly from the author, alongside the local adapter.
    if let Some(name) = path.strip_prefix("web/emberwake/original/") {
        return format!("https://dylanslife.com/games/emberwake/{name}");
    }
    if let Some(name) = path.strip_prefix("web/tachyon-sprint/original/") {
        if matches!(name, "index.html" | "config.js") {
            return format!("https://raw.githubusercontent.com/satyam-fp/race/48623f4acf86ca3a7e1747c94b9cb25733b4ca13/v2/{name}");
        }
        // Game Kit serves the texture list as binary data under its asset allowlist.
        let name = match name {
            "assets/bc/list.1bdbd89fe6.bin" => "assets/bc/list.1bdbd89fe6.txt",
            other => other,
        };
        return format!("https://dwotvqq4zvox.cloudfront.net/v2/{name}");
    }
    format!("{base}{path}")
}

fn response(client: &Client, base: &str, file: &Asset) -> Result<Box<dyn Read>, String> {
    let get = |url: &str| {
        client
            .get(url)
            .header(reqwest::header::ACCEPT_ENCODING, "identity")
            .send()
            .map_err(|_| "无法连接游戏库服务器")
    };
    let url = asset_url(base, &file.path);
    let mut response = get(&url)?;
    // Source builds may precede the first desktop tag containing this adapter.
    // On a missing tag asset, the same embedded receipt verifies the repository copy.
    if response.status() == StatusCode::NOT_FOUND
        && url.starts_with(RELEASE_SOURCE)
        && file.path.starts_with("web/emberwake/")
    {
        let repository = "https://raw.githubusercontent.com/ecojust/PlayLink/master/game-library/";
        response = get(&format!("{repository}{}", file.path))?;
    }
    if response.status() != StatusCode::OK {
        return Err(format!(
            "游戏文件下载失败 (HTTP {})",
            response.status().as_u16()
        ));
    }
    // The publisher sends precompressed Brotli assets even for Accept-Encoding: identity.
    // install() limits and hashes the decoded stream against the same receipt as the APK.
    if response
        .headers()
        .get(reqwest::header::CONTENT_ENCODING)
        .is_some_and(|value| value == "br")
    {
        return Ok(Box::new(brotli_decompressor::Decompressor::new(
            response,
            32 * 1024,
        )));
    }
    if response
        .content_length()
        .is_some_and(|bytes| bytes != file.bytes)
    {
        return Err("游戏文件大小与清单不符".into());
    }
    Ok(Box::new(response))
}

fn cached_file_matches(path: &Path, asset: &Asset, cancel: &AtomicBool) -> Result<bool, String> {
    let Ok(file) = File::open(path) else {
        return Ok(false);
    };
    if !file
        .metadata()
        .is_ok_and(|meta| meta.is_file() && meta.len() == asset.bytes)
    {
        return Ok(false);
    }
    verified_copy(file, io::sink(), asset, cancel, |_| Ok(()))
}

fn install(
    directory: &Path,
    catalog: &Catalog,
    id: &str,
    cancel: &AtomicBool,
    mut report: impl FnMut(Progress) -> Result<(), String>,
    mut fetch: impl FnMut(&Asset) -> Result<Box<dyn Read>, String>,
) -> Result<PathBuf, String> {
    let game = catalog.game(id)?;
    if !game.has_web_entry() {
        return Err("暂无可下载的游戏包".into());
    }
    let root = revision_directory(directory, &catalog.shared, game)?;
    let mut progress = |stage: &str, downloaded, total| {
        report(Progress {
            stage: stage.into(),
            downloaded,
            total,
            item_id: Some(id.into()),
        })
    };
    progress("verifying", 0, 0)?;
    let mut missing = Vec::new();
    let mut total = 0u64;
    for asset in game
        .shared_assets(&catalog.shared)
        .iter()
        .chain(&game.files)
    {
        check_cancel(cancel)?;
        if !cached_file_matches(&root.join(&asset.path), asset, cancel)? {
            total = total.checked_add(asset.bytes).ok_or(INVALID)?;
            missing.push(asset);
        }
    }
    if missing.is_empty() {
        return Ok(root);
    }
    progress("downloading", 0, total)?;
    let mut completed = 0;
    let mut last_report = Instant::now();
    for asset in missing {
        check_cancel(cancel)?;
        let target = root.join(&asset.path);
        let parent = target.parent().ok_or(INVALID)?;
        fs::create_dir_all(parent).map_err(|_| "无法创建游戏缓存目录")?;
        let mut pending = NamedTempFile::new_in(parent).map_err(|_| "无法创建游戏缓存文件")?;
        if !verified_copy(fetch(asset)?, &mut pending, asset, cancel, |bytes| {
            let downloaded = completed + bytes;
            if downloaded < total && last_report.elapsed() >= Duration::from_millis(150) {
                progress("downloading", downloaded, total)?;
                last_report = Instant::now();
            }
            Ok(())
        })? {
            return Err(format!("游戏文件校验失败 ({})", asset.path));
        }
        // Windows can reject replacement when another player has already
        // opened the identical file downloaded by a concurrent request.
        if pending.persist(&target).is_err() && !cached_file_matches(&target, asset, cancel)? {
            return Err("无法保存游戏缓存文件".into());
        }
        completed += asset.bytes;
    }
    progress("downloading", completed, total)?;
    Ok(root)
}

pub(crate) fn ensure(
    directory: &Path,
    id: &str,
    channel: Option<tauri::ipc::Channel<Progress>>,
) -> Result<PathBuf, String> {
    ensure_with_catalog(
        directory,
        &catalog(directory)?,
        id,
        &AtomicBool::new(false),
        |progress| {
            if let Some(channel) = &channel {
                channel.send(progress).map_err(|_| "游戏窗口已关闭")?;
            }
            Ok(())
        },
    )
}

pub(crate) fn ensure_with_catalog(
    directory: &Path,
    index: &Catalog,
    id: &str,
    cancel: &AtomicBool,
    report: impl FnMut(Progress) -> Result<(), String>,
) -> Result<PathBuf, String> {
    let base = index.game(id)?.release_base.unwrap_or(SOURCE);
    let mut connection = None;
    install(directory, index, id, cancel, report, |asset| {
        let connection = match &connection {
            Some(client) => client,
            None => connection.insert(client()?),
        };
        response(connection, base, asset)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn build_time_accepts_only_real_calendar_dates_in_canonical_utc() {
        for value in [
            "2026-12-06T14:15:16Z",
            "2000-02-29T00:00:00Z",
            "2024-02-29T23:59:59Z",
        ] {
            assert_eq!(build_time(value).as_deref(), Some(value));
        }
        for value in [
            "",
            "2026-12-06",
            "2026-12-06T14:15:16.000Z",
            "2026-12-06T14:15:16+00:00",
            "2026-12-06t14:15:16z",
            "2026-02-29T00:00:00Z",
            "1900-02-29T00:00:00Z",
            "2026-04-31T00:00:00Z",
            "2026-00-01T00:00:00Z",
            "2026-13-01T00:00:00Z",
            "2026-01-00T00:00:00Z",
            "0000-01-01T00:00:00Z",
            "2026-01-01T24:00:00Z",
            "2026-01-01T00:60:00Z",
            "2026-01-01T00:00:60Z",
            "２０２６-12-06T00:00:00Z",
        ] {
            assert!(build_time(value).is_none(), "{value}");
        }
    }

    #[test]
    fn optional_catalog_build_time_does_not_break_legacy_or_malformed_metadata() {
        let fixture = from_listing(br#"<a href="tetris/">T</a>"#).unwrap();
        let mut raw = serde_json::to_value(fixture).unwrap();
        for value in [
            serde_json::Value::Null,
            serde_json::json!(123),
            serde_json::json!({}),
            serde_json::json!("2026-02-30T00:00:00Z"),
        ] {
            raw["games"][0]["builtAt"] = value;
            let catalog = Catalog::parse(&serde_json::to_vec(&raw).unwrap()).unwrap();
            assert!(catalog.games[0].built_at.is_none());
            assert!(serde_json::to_value(&catalog.games[0])
                .unwrap()
                .get("builtAt")
                .is_none());
        }
        raw["games"][0].as_object_mut().unwrap().remove("builtAt");
        assert!(Catalog::parse(&serde_json::to_vec(&raw).unwrap())
            .unwrap()
            .games[0]
            .built_at
            .is_none());
        raw["games"][0]["builtAt"] = "2026-12-06T14:15:16Z".into();
        let catalog = Catalog::parse(&serde_json::to_vec(&raw).unwrap()).unwrap();
        assert_eq!(
            serde_json::to_value(&catalog.games[0]).unwrap()["builtAt"],
            "2026-12-06T14:15:16Z"
        );
    }

    #[test]
    fn build_metadata_fallback_pins_time_and_receipts_as_one_revision() {
        let mut release = Catalog::parse(ORIGINAL_INDEX).unwrap();
        release.games.retain(|game| game.id == "tetris");
        let game = &mut release.games[0];
        game.built_at = Some("2026-12-06T14:15:16Z".into());
        game.files
            .retain(|file| !file.path.ends_with("/build-info.json"));
        game.files.push(Asset {
            path: "web/tetris/build-info.json".into(),
            bytes: 120,
            sha256: "a".repeat(64),
        });
        let release_bytes = serde_json::to_vec(&release).unwrap();
        for (time, receipt, replace) in [
            (false, false, true),
            (true, false, true),
            (false, true, true),
            (true, true, false),
        ] {
            let mut mirror = Catalog::parse(&release_bytes).unwrap();
            let game = &mut mirror.games[0];
            game.built_at = time.then(|| "2027-01-02T03:04:05Z".into());
            game.author = None; // Attribution backfill must not backfill time.
            game.files[0].sha256 = "b".repeat(64);
            if !receipt {
                game.files
                    .retain(|file| !file.path.ends_with("/build-info.json"));
            }
            let mirror_bytes = serde_json::to_vec(&mirror).unwrap();
            // Both live mirrors and the same JSON read back from a saved catalog.
            for source in [mirror, Catalog::parse(&mirror_bytes).unwrap()] {
                let index = source.with_release(Catalog::parse(&release_bytes).unwrap());
                let game = &index.games[0];
                assert_eq!(game.release_base.is_some(), replace);
                assert_eq!(
                    game.built_at.as_deref(),
                    Some(if replace {
                        "2026-12-06T14:15:16Z"
                    } else {
                        "2027-01-02T03:04:05Z"
                    })
                );
                if replace {
                    assert_eq!(
                        serde_json::to_value(&game.files).unwrap(),
                        serde_json::to_value(&release.games[0].files).unwrap()
                    );
                    assert_eq!(
                        serde_json::to_value(game.release_shared.as_ref().unwrap()).unwrap(),
                        serde_json::to_value(&release.shared).unwrap()
                    );
                } else {
                    assert_eq!(game.files[0].sha256, "b".repeat(64));
                    assert!(game.release_shared.is_none());
                }
            }
        }
    }

    #[test]
    fn missing_build_metadata_never_downgrades_a_newer_versioned_mirror() {
        for (release_version, mirror_version) in [(Some(5), 6), (None, 1)] {
            let mut release = Catalog::parse(ORIGINAL_INDEX).unwrap();
            release.games.retain(|game| game.id == "tetris");
            let game = &mut release.games[0];
            game.version_code = release_version;
            game.built_at = Some("2026-12-06T14:15:16Z".into());
            game.files
                .retain(|file| !file.path.ends_with("/build-info.json"));
            game.files.push(Asset {
                path: "web/tetris/build-info.json".into(),
                bytes: 120,
                sha256: "a".repeat(64),
            });
            let release_bytes = serde_json::to_vec(&release).unwrap();
            let mut mirror = Catalog::parse(&release_bytes).unwrap();
            let game = &mut mirror.games[0];
            game.version_code = Some(mirror_version);
            game.built_at = None;
            game.files
                .retain(|file| !file.path.ends_with("/build-info.json"));
            game.files[0].sha256 = "b".repeat(64);
            let mirror_bytes = serde_json::to_vec(&mirror).unwrap();
            for source in [mirror, Catalog::parse(&mirror_bytes).unwrap()] {
                let index = source.with_release(Catalog::parse(&release_bytes).unwrap());
                let game = &index.games[0];
                assert_eq!(game.version_code, Some(mirror_version));
                assert_eq!(game.files[0].sha256, "b".repeat(64));
                assert!(game.built_at.is_none());
                assert!(game.release_base.is_none());
                assert!(game.release_shared.is_none());
                assert!(!game
                    .files
                    .iter()
                    .any(|file| file.path.ends_with("/build-info.json")));
            }
        }
    }

    #[test]
    fn emberwake_downloads_only_its_original_files_from_the_author() {
        let path = "web/emberwake/original/4243102677/src/main.js";
        assert_eq!(
            asset_url(RELEASE_SOURCE, path),
            "https://dylanslife.com/games/emberwake/4243102677/src/main.js"
        );
        for path in ["web/emberwake/tv.html", "web/tetris/original/index.html"] {
            assert_eq!(asset_url(SOURCE, path), format!("{SOURCE}{path}"));
        }
    }

    #[test]
    fn tachyon_originals_use_pinned_sources_and_verify_decoded_brotli_bytes() {
        let original = "web/tachyon-sprint/original/";
        for name in ["index.html", "config.js"] {
            assert_eq!(
                asset_url(SOURCE, &format!("{original}{name}")),
                format!("https://raw.githubusercontent.com/satyam-fp/race/48623f4acf86ca3a7e1747c94b9cb25733b4ca13/v2/{name}")
            );
        }
        assert_eq!(
            asset_url(SOURCE, &format!("{original}assets/bc/list.1bdbd89fe6.bin")),
            "https://dwotvqq4zvox.cloudfront.net/v2/assets/bc/list.1bdbd89fe6.txt"
        );
        assert_eq!(
            asset_url(SOURCE, &format!("{original}car_bg.967b3e79d8.wasm")),
            "https://dwotvqq4zvox.cloudfront.net/v2/car_bg.967b3e79d8.wasm"
        );
        let path = "web/tachyon-sprint/load.js";
        assert_eq!(asset_url(SOURCE, path), format!("{SOURCE}{path}"));

        // Brotli encoding of "road-data " repeated 30 times. The CDN's Content-Length
        // describes the wire representation, while receipts describe decompressed bytes.
        let wire = [
            27, 43, 1, 248, 141, 212, 89, 205, 31, 155, 117, 75, 216, 155, 156, 6, 9, 35, 163, 19,
            3, 134, 2, 112, 207, 200, 5,
        ];
        let data = b"road-data ".repeat(30);
        let mut asset = Asset {
            path: path.into(),
            bytes: data.len() as u64,
            sha256: format!("{:x}", Sha256::digest(&data)),
        };
        let server = tiny_http::Server::http("127.0.0.1:0").unwrap();
        let base = format!("http://{}/", server.server_addr());
        let worker = std::thread::spawn(move || {
            for len in [wire.len(), wire.len() / 2, wire.len()] {
                let request = server
                    .recv_timeout(Duration::from_secs(5))
                    .unwrap()
                    .unwrap();
                assert_eq!(request.url(), "/web/tachyon-sprint/load.js");
                let response = tiny_http::Response::from_data(wire[..len].to_vec())
                    .with_header(tiny_http::Header::from_bytes("Content-Encoding", "br").unwrap());
                request.respond(response).unwrap();
            }
        });
        let http = Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(5))
            .build()
            .unwrap();
        let cancel = AtomicBool::new(false);
        let verify = |file: &Asset| {
            let source = response(&http, &base, file).unwrap();
            verified_copy(source, io::sink(), file, &cancel, |_| Ok(()))
        };
        assert!(verify(&asset).unwrap());
        assert!(!verify(&asset).unwrap_or(false));
        asset.sha256 = "0".repeat(64);
        assert!(!verify(&asset).unwrap());
        worker.join().unwrap();
    }

    #[test]
    fn directory_fallback_only_lists_current_relative_game_links() {
        let index = from_listing(br#"<a href="../">back</a><a HREF='tetris/'>T</a><a href="https://example.org/jewel/">J</a><a href="thumb.png">image</a>"#).unwrap();
        assert_eq!(index.games.len(), 1);
        assert_eq!(index.games[0].id, "tetris");
        assert!(from_listing(b"<html>login</html>").is_err());
    }

    #[test]
    fn remote_index_accepts_new_games_without_requesting_payloads() {
        let mut release = from_listing(br#"<a href="tetris/">T</a>"#).unwrap();
        let game = &mut release.games[0];
        game.id = "new-game".into();
        for asset in &mut game.files {
            asset.path = asset.path.replace("/tetris/", "/new-game/");
        }
        let body = serde_json::to_vec(&release).unwrap();
        let server = tiny_http::Server::http("127.0.0.1:0").unwrap();
        let base = format!("http://{}/game-library/", server.server_addr());
        let responder = std::thread::spawn(move || {
            let request = server
                .recv_timeout(Duration::from_secs(5))
                .unwrap()
                .unwrap();
            assert_eq!(request.url(), "/game-library/web/catalog.json");
            request
                .respond(tiny_http::Response::from_data(body))
                .unwrap();
        });
        let http = Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(5))
            .build()
            .unwrap();
        let index = remote_catalog(&http, &base).unwrap();
        assert_eq!(index.games.len(), 1);
        assert_eq!(index.games[0].id, "new-game");
        responder.join().unwrap();
    }

    #[test]
    fn stale_mirror_and_saved_catalog_hide_withdrawn_games() {
        let directory = tempfile::tempdir().unwrap();
        let old = from_listing(br#"<a href='tetris/'>T</a>"#).unwrap();
        let mut stale = serde_json::to_value(old).unwrap();
        let games = stale["games"].as_array_mut().unwrap();
        let category = games[0]["category"].clone();
        games[0].as_object_mut().unwrap().remove("author");
        games[0]["zh"] = "Old localized title".into();
        for id in [
            "silent-meridian",
            "zof-duty",
            "frontline-warfare-deathmatch",
            "new-game",
        ] {
            games.push(serde_json::json!({
                "id": id, "zh": id, "en": id, "category": category,
                "kind": "hosted", "files": []
            }));
        }
        let raw = serde_json::to_vec(&stale).unwrap();
        let fresh = refresh(directory.path(), Ok(Catalog::parse(&raw).unwrap())).unwrap();
        // Simulate upgrading with a catalog saved before the games were removed.
        fs::write(directory.path().join("game-library/catalog.json"), raw).unwrap();
        let offline = saved(directory.path()).unwrap();
        let release = Catalog::parse(ORIGINAL_INDEX).unwrap();
        let original = release.game("tetris").unwrap();
        for index in [fresh, offline] {
            let upgraded = index.game("tetris").unwrap();
            assert_eq!(upgraded.zh, original.zh);
            assert_eq!(upgraded.author, original.author);
            assert!(index.game("silent-meridian").is_err());
            assert!(index.game("zof-duty").is_err());
            assert!(index.game("frontline-warfare-deathmatch").is_err());
            assert!(index.game("tetris").is_ok());
            assert!(index.game("new-game").is_ok());
        }
    }

    #[test]
    fn old_language_catalog_uses_the_pinned_chinese_game_and_shared_assets() {
        let mut remote: serde_json::Value = serde_json::from_slice(ORIGINAL_INDEX).unwrap();
        remote.as_object_mut().unwrap().remove("gameLanguage");
        let index = Catalog::parse(&serde_json::to_vec(&remote).unwrap())
            .unwrap()
            .with_release_projects()
            .unwrap();
        let game = index.game("tetris").unwrap();
        assert_eq!(game.release_base, Some(RELEASE_SOURCE));
        assert!(game.release_shared.is_some());
    }

    #[test]
    fn published_project_supplements_the_mirror_and_old_cache_until_the_mirror_lists_it() {
        let old = from_listing(br#"<a href="tetris/">Tetris</a>"#).unwrap();
        let directory = tempfile::tempdir().unwrap();
        let index = refresh(directory.path(), Ok(old)).unwrap();
        assert_eq!(
            index.game("horizon-drive").unwrap().release_base,
            Some(RELEASE_SOURCE)
        );
        assert_eq!(
            index.game("tetris").unwrap().release_base,
            Some(RELEASE_SOURCE)
        );
        assert!(index.game("neon-rush").is_err());

        // The saved data has the old server format and must work after upgrading offline.
        let cached = catalog(directory.path()).unwrap();
        assert_eq!(
            cached.game("horizon-drive").unwrap().release_base,
            Some(RELEASE_SOURCE)
        );

        // A mirror may publish its own receipt, but cannot supply a new download host.
        let mut remote: serde_json::Value = serde_json::from_slice(ORIGINAL_INDEX).unwrap();
        let game = remote["games"]
            .as_array_mut()
            .unwrap()
            .iter_mut()
            .find(|game| game["id"] == "horizon-drive")
            .unwrap();
        game["en"] = "Updated on mirror".into();
        game["releaseBase"] = "https://example.org/".into();
        game["playUrl"] = "https://example.org/play".into();
        let index = Catalog::parse(&serde_json::to_vec(&remote).unwrap()).unwrap();
        let index = refresh(directory.path(), Ok(index)).unwrap();
        assert_eq!(index.game("horizon-drive").unwrap().en, "Updated on mirror");
        assert!(index.game("horizon-drive").unwrap().release_base.is_none());
        assert_eq!(
            index
                .games
                .iter()
                .filter(|game| game.id == "horizon-drive")
                .count(),
            1
        );
    }

    #[test]
    fn stale_sdk_mirror_uses_matching_release_receipts_for_known_games_only() {
        let directory = tempfile::tempdir().unwrap();
        let release = Catalog::parse(ORIGINAL_INDEX).unwrap();
        let mut remote = serde_json::to_value(&release).unwrap();
        let tetris = remote["games"]
            .as_array()
            .unwrap()
            .iter()
            .find(|game| game["id"] == "tetris")
            .unwrap()
            .clone();
        let mut unknown = tetris.clone();
        unknown["id"] = "new-game".into();
        for asset in unknown["files"].as_array_mut().unwrap() {
            let name = asset["path"]
                .as_str()
                .unwrap()
                .replace("/tetris/", "/new-game/");
            asset["path"] = name.into();
        }
        // Neither the mirror nor a saved index can inject release-specific shared paths.
        unknown["releaseShared"] = serde_json::json!([{"path":"../other"}]);
        remote["games"] = serde_json::json!([tetris, unknown]);
        remote["games"][0]["files"][0]["sha256"] = "c".repeat(64).into();
        remote["shared"] = serde_json::json!([{
            "path":"web/pc-bridge.js", "bytes":6, "sha256": "f".repeat(64)
        }]);
        let mirror = Catalog::parse(&serde_json::to_vec(&remote).unwrap()).unwrap();
        let old_root = revision_directory(
            directory.path(),
            &mirror.shared,
            mirror.game("tetris").unwrap(),
        )
        .unwrap();
        let fresh = refresh(directory.path(), Ok(mirror)).unwrap();
        for index in [fresh, saved(directory.path()).unwrap()] {
            // Includes a known game on the mirror and an official project missing from it.
            for id in ["tetris", "horizon-drive"] {
                let game = index.game(id).unwrap();
                assert_eq!(game.release_base, Some(RELEASE_SOURCE));
                let files = game.shared_assets(&index.shared);
                assert_eq!(
                    serde_json::to_value(files).unwrap(),
                    serde_json::to_value(&release.shared).unwrap()
                );
                assert_eq!(
                    game.files[0].sha256,
                    release.game(id).unwrap().files[0].sha256
                );
                assert!(serde_json::to_value(game).unwrap()["releaseShared"].is_array());
            }
            let root = revision_directory(
                directory.path(),
                &index.shared,
                index.game("tetris").unwrap(),
            )
            .unwrap();
            assert_ne!(root, old_root);
            let game = index.game("new-game").unwrap();
            assert!(game.release_base.is_none());
            assert!(game.release_shared.is_none());
            assert_eq!(game.shared_assets(&index.shared)[0].sha256, "f".repeat(64));
        }
    }

    #[test]
    fn project_revision_works_with_old_mirrors_and_cached_manifests() {
        let directory = tempfile::tempdir().unwrap();
        let release = Catalog::parse(ORIGINAL_INDEX).unwrap();
        let minimum = release.game("horizon-drive").unwrap().version_code.unwrap();
        for (version, same_config, use_release) in [
            (None, false, true),
            (None, true, false),
            (Some(minimum - 1), true, true),
            (Some(minimum), true, false),
            (Some(minimum + 1), false, false),
        ] {
            let mut mirror = Catalog::parse(ORIGINAL_INDEX).unwrap();
            let game = mirror
                .games
                .iter_mut()
                .find(|game| game.id == "horizon-drive")
                .unwrap();
            game.version_code = version;
            if !same_config {
                game.files
                    .iter_mut()
                    .find(|asset| asset.path.ends_with("/game-config.json"))
                    .unwrap()
                    .sha256 = "c".repeat(64);
            }
            let fresh = refresh(directory.path(), Ok(mirror)).unwrap();
            let offline = refresh(directory.path(), Err("offline".into())).unwrap();
            for index in [fresh, offline] {
                let game = index.game("horizon-drive").unwrap();
                assert_eq!(
                    game.release_base.is_some(),
                    use_release,
                    "{version:?} {same_config}"
                );
                assert_eq!(
                    game.version_code,
                    if use_release { Some(minimum) } else { version }
                );
            }
        }
    }

    #[test]
    fn unsafe_or_cross_game_file_paths_are_rejected() {
        for path in [
            "../a",
            "web/tetris/../a",
            "web/tetris/%2Foutside",
            "web/tetris/nul.txt",
            "web/jewel/cover.png",
            "https://example.org/file",
            "web/tetris/C:tmp",
        ] {
            let mut catalog = from_listing(br#"<a href="tetris/">T</a>"#).unwrap();
            catalog.games[0].files[0].path = path.into();
            assert!(
                Catalog::parse(&serde_json::to_vec(&catalog).unwrap()).is_err(),
                "{path}"
            );
        }
    }

    #[test]
    fn download_progress_counts_remaining_payload_and_streams_within_a_file() {
        let dir = tempfile::tempdir().unwrap();
        let mut catalog = from_listing(br#"<a href="tetris/">T</a>"#).unwrap();
        let cancel = AtomicBool::new(false);
        let large = vec![42; 128 * 1024];
        let shared = b"shared";
        let asset = |path: &str, data: &[u8]| Asset {
            path: path.into(),
            bytes: data.len() as u64,
            sha256: format!("{:x}", Sha256::digest(data)),
        };
        catalog.shared = vec![asset("web/old-bridge.js", b"old")];
        catalog.games[0].release_shared = Some(vec![asset("web/shared.js", shared)]);
        catalog.games[0].files = vec![asset("web/tetris/tv.html", &large)];
        let mut progress = Vec::new();
        let mut run = |fetch: &mut dyn FnMut(&Asset) -> Result<Box<dyn Read>, String>| {
            let mut events = Vec::new();
            let result = install(
                dir.path(),
                &catalog,
                "tetris",
                &cancel,
                |event| {
                    assert_eq!(event.item_id.as_deref(), Some("tetris"));
                    if event.stage == "downloading" {
                        events.push((event.downloaded, event.total));
                    }
                    Ok(())
                },
                fetch,
            );
            progress.push(events);
            result
        };
        // The first request saves a shared script before its next response is truncated.
        assert!(run(
            &mut |asset| Ok(Box::new(Cursor::new(if asset.path == "web/shared.js" {
                &shared[..]
            } else {
                b"partial"
            })))
        )
        .is_err());
        run(&mut |asset| {
            assert_eq!(asset.path, "web/tetris/tv.html");
            std::thread::sleep(Duration::from_millis(160));
            Ok(Box::new(Cursor::new(large.clone())))
        })
        .unwrap();
        run(&mut |_| panic!("unexpected download on a cache hit")).unwrap();

        let total = large.len() as u64;
        let initial = total + shared.len() as u64;
        assert_eq!(progress[0].first(), Some(&(0, initial)));
        assert!(progress[0].iter().all(|&(done, bytes)| done < bytes));
        assert_eq!(
            progress[1],
            vec![(0, total), (64 * 1024, total), (total, total)]
        );
        assert!(progress[2].is_empty());
        let index = with_download_status(dir.path(), catalog).unwrap();
        assert_eq!(index.game("tetris").unwrap().downloaded, Some(true));
    }

    #[test]
    fn download_requires_a_web_entry_independent_of_apk_kind() {
        let directory = tempfile::tempdir().unwrap();
        let mut catalog = from_listing(br#"<a href="kart-rush/">K</a>"#).unwrap();
        catalog.games.push(
            serde_json::from_value(serde_json::json!({
                "id": "fish-loop", "zh": "鱼群环线", "en": "Fish Loop", "category": "puzzle",
                "kind": "hosted", "files": []
            }))
            .unwrap(),
        );
        catalog.shared.clear();
        assert_eq!(catalog.games.len(), 2);
        for game in &mut catalog.games {
            let path = format!("web/{}/tv.html", game.id);
            game.files = vec![Asset {
                path,
                bytes: 4,
                sha256: format!("{:x}", Sha256::digest(b"game")),
            }];
        }
        let catalog = with_download_status(directory.path(), catalog).unwrap();
        let cancel = AtomicBool::new(false);
        for game in &catalog.games {
            assert_eq!(game.downloaded, Some(false));
            install(
                directory.path(),
                &catalog,
                &game.id,
                &cancel,
                |_| Ok(()),
                |_| Ok(Box::new(Cursor::new(b"game"))),
            )
            .unwrap();
        }
        let mut catalog = with_download_status(directory.path(), catalog).unwrap();
        for game in &mut catalog.games {
            assert_eq!(game.downloaded, Some(true));
            // Previous online/hosted catalog revisions listed only the cover.
            game.files[0].path = format!("web/{}/thumb.png", game.id);
        }
        let legacy = with_download_status(
            directory.path(),
            Catalog::parse(&serde_json::to_vec(&catalog).unwrap()).unwrap(),
        )
        .unwrap();
        for game in &legacy.games {
            assert_eq!(game.downloaded, None);
            assert_eq!(
                install(
                    directory.path(),
                    &legacy,
                    &game.id,
                    &cancel,
                    |_| Ok(()),
                    |_| panic!("cover-only download")
                )
                .unwrap_err(),
                "暂无可下载的游戏包"
            );
        }
    }

    #[test]
    fn install_verifies_each_selected_file_and_reuses_it_offline() {
        let dir = tempfile::tempdir().unwrap();
        let mut catalog = Catalog::parse(ORIGINAL_INDEX).unwrap();
        let selected = catalog
            .games
            .iter_mut()
            .find(|game| game.id == "tetris")
            .unwrap();
        let count = selected.files.len() + catalog.shared.len();
        let content = |asset: &Asset| asset.path.as_bytes().to_vec();
        for file in selected.files.iter_mut().chain(&mut catalog.shared) {
            file.bytes = content(file).len() as u64;
            file.sha256 = format!("{:x}", Sha256::digest(content(file)));
        }
        let catalog =
            with_download_status(dir.path(), refresh(dir.path(), Ok(catalog)).unwrap()).unwrap();
        assert_eq!(catalog.game("tetris").unwrap().downloaded, Some(false));
        let cancel = AtomicBool::new(false);
        let mut requests = 0;
        let root = install(
            dir.path(),
            &catalog,
            "tetris",
            &cancel,
            |_| Ok(()),
            |asset| {
                assert!(
                    asset.path.starts_with("web/tetris/") || asset.path.split('/').count() == 2
                );
                requests += 1;
                Ok(Box::new(Cursor::new(content(asset))))
            },
        )
        .unwrap();
        assert_eq!(requests, count);
        let cached = refresh(dir.path(), Err("offline".into())).unwrap();
        assert!(cached.game("tetris").unwrap().downloaded.is_none());
        let offline = with_download_status(dir.path(), cached).unwrap();
        assert_eq!(offline.game("tetris").unwrap().downloaded, Some(true));
        assert_eq!(
            install(
                dir.path(),
                &offline,
                "tetris",
                &cancel,
                |_| Ok(()),
                |_| panic!("unnecessary network request")
            )
            .unwrap(),
            root
        );

        // A partial response cannot overwrite a file. A retry requests only
        // the damaged item and restores the player's original directory.
        let target = root.join("web/tetris/android-entry.html");
        fs::write(&target, b"damaged").unwrap();
        assert!(install(
            dir.path(),
            &offline,
            "tetris",
            &cancel,
            |_| Ok(()),
            |_| Ok(Box::new(Cursor::new(b"partial")))
        )
        .is_err());
        assert_eq!(fs::read(&target).unwrap(), b"damaged");
        let repaired = install(
            dir.path(),
            &offline,
            "tetris",
            &cancel,
            |_| Ok(()),
            |file| {
                assert_eq!(file.path, "web/tetris/android-entry.html");
                Ok(Box::new(Cursor::new(content(file))))
            },
        )
        .unwrap();
        assert_eq!(repaired, root);
        cancel.store(true, Ordering::Release);
        assert!(install(
            dir.path(),
            &offline,
            "tetris",
            &cancel,
            |_| Ok(()),
            |_| panic!()
        )
        .unwrap_err()
        .contains("取消"));
    }
}
