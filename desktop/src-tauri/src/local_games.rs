//! The manager keeps references to user-selected web game folders. Edits to their
//! web assets take effect the next time the page requests them.
mod metadata;

use crate::local_game_player::{GameLaunch, Player};
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalGame {
    pub id: String,
    pub title: String,
    pub directory: PathBuf,
    #[serde(default)]
    pub cover: Option<String>,
    #[serde(default, skip_deserializing)]
    pub metadata_error: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameCard {
    #[serde(flatten)]
    game: LocalGame,
    author: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    built_at: Option<String>,
    cover_url: Option<String>,
}

#[derive(Default)]
pub struct Library {
    player: Player,
    pending_open: Mutex<Option<LocalGame>>,
}

fn registry_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("local-games.json"))
}

fn read_registry(path: &Path) -> Result<Vec<LocalGame>, String> {
    match fs::File::open(path) {
        Ok(file) => serde_json::from_reader(file).map_err(|e| e.to_string()),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(Vec::new()),
        Err(err) => Err(err.to_string()),
    }
}

fn project_root(directory: &Path) -> Result<PathBuf, String> {
    if !directory.is_absolute() {
        return Err("请选择包含 index.html 的游戏文件夹。".into());
    }
    let root = directory.canonicalize().map_err(|e| e.to_string())?;
    let entry = root.join("index.html");
    if !entry
        .canonicalize()
        .is_ok_and(|file| file.starts_with(&root) && file.is_file() && fs::File::open(file).is_ok())
    {
        return Err("游戏文件夹中找不到可读取的 index.html。".into());
    }
    Ok(root)
}

fn register_folder(
    registry: &Path,
    directory: &Path,
    title: Option<&str>,
    cover: Option<&str>,
) -> Result<LocalGame, String> {
    let root = project_root(directory)?;
    let (title, cover) = metadata::metadata(&root, title, cover)?;
    metadata::decode_cover(&root, &cover)?;
    let parent = registry.parent().ok_or("本地游戏目录不可用。")?;
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    // Separate running manager instances can register folders at the same time.
    // Keep the lock on a stable file while replacing the registry atomically.
    let guard = fs::OpenOptions::new()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(registry.with_extension("lock"))
        .map_err(|e| e.to_string())?;
    guard.lock().map_err(|e| e.to_string())?;
    let mut games = read_registry(registry)?;
    let previous = games.iter().position(|game| game.directory == root);
    let game = LocalGame {
        id: match previous {
            Some(i) => games[i].id.clone(),
            None => crate::local_game_player::random_token()?,
        },
        title,
        directory: root,
        cover: Some(cover),
        metadata_error: None,
    };
    if let Some(i) = previous {
        games[i] = game.clone();
    } else {
        games.push(game.clone());
    }
    let mut temp = tempfile::NamedTempFile::new_in(parent).map_err(|e| e.to_string())?;
    serde_json::to_writer(temp.as_file_mut(), &games).map_err(|e| e.to_string())?;
    temp.flush().map_err(|e| e.to_string())?;
    temp.persist(registry).map_err(|e| e.to_string())?;
    Ok(game)
}

pub fn register(
    app: &tauri::AppHandle,
    directory: &str,
    title: Option<&str>,
    cover: Option<&str>,
) -> Result<LocalGame, String> {
    let game = register_folder(&registry_path(app)?, Path::new(directory), title, cover)?;
    let _ = app.emit_to("main", "local-games-changed", ());
    Ok(game)
}

fn registered_root(game: &LocalGame) -> Result<PathBuf, String> {
    let root = project_root(&game.directory)?;
    if root != game.directory {
        return Err("游戏目录已移动，请重新添加。".into());
    }
    Ok(root)
}

fn registered_cover(game: &LocalGame) -> Result<image::DynamicImage, String> {
    let cover = game.cover.as_deref().ok_or(metadata::LEGACY)?;
    metadata::title(Some(&game.title))?;
    metadata::decode_cover(&registered_root(game)?, cover)
}

fn card(mut game: LocalGame) -> GameCard {
    let preview =
        registered_cover(&game).and_then(|image| metadata::thumbnail_png(image, 384, 216));
    let cover_url = match preview {
        Ok(bytes) => Some(format!(
            "data:image/png;base64,{}",
            base64::engine::general_purpose::STANDARD.encode(bytes)
        )),
        Err(error) => {
            game.metadata_error = Some(error);
            None
        }
    };
    // Read the live manifest so projects registered by older versions also receive attribution.
    let author = registered_root(&game)
        .ok()
        .and_then(|root| metadata::author(&root));
    let built_at = registered_root(&game)
        .ok()
        .and_then(|root| metadata::built_at(&root));
    GameCard {
        game,
        author,
        built_at,
        cover_url,
    }
}

pub fn find(app: &tauri::AppHandle, id: &str) -> Result<LocalGame, String> {
    read_registry(&registry_path(app)?)?
        .into_iter()
        .find(|game| game.id == id)
        .ok_or_else(|| "本地游戏未登记。".into())
}

pub fn validated_game(app: &tauri::AppHandle, id: &str) -> Result<LocalGame, String> {
    let game = find(app, id)?;
    registered_cover(&game)?;
    Ok(game)
}

pub fn apk_cover_png(game: &LocalGame) -> Result<Vec<u8>, String> {
    metadata::thumbnail_png(registered_cover(game)?, 512, 512)
}

pub fn list(app: &tauri::AppHandle) -> Result<Vec<LocalGame>, String> {
    let mut games = read_registry(&registry_path(app)?)?;
    for game in &mut games {
        game.metadata_error = registered_cover(game).err();
    }
    Ok(games)
}

#[tauri::command]
pub async fn list_local_games(app: tauri::AppHandle) -> Result<Vec<GameCard>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        Ok(read_registry(&registry_path(&app)?)?
            .into_iter()
            .map(card)
            .collect())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn choose_local_game(app: tauri::AppHandle) -> Result<Option<GameCard>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let folder = app
            .dialog()
            .file()
            .set_title(crate::dialog_text(
                &app,
                "选择包含 index.html 和 game.json 的游戏文件夹",
                "選擇包含 index.html 和 game.json 的遊戲資料夾",
                "Choose a game folder containing index.html and game.json",
            ))
            .blocking_pick_folder();
        folder
            .map(|file| {
                let path = file.into_path().map_err(|_| "请选择本地文件夹。")?;
                register(
                    &app,
                    path.to_str().ok_or("游戏目录路径不是 UTF-8。")?,
                    None,
                    None,
                )
                .map(card)
            })
            .transpose()
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn play_local_game(id: String, app: tauri::AppHandle) -> Result<GameLaunch, String> {
    let game = find(&app, &id)?;
    let preference = registry_path(&app)?.with_file_name("local-project-player-port");
    launch_project(game, &app.state::<Library>().player, &preference)
}

fn launch_project(
    game: LocalGame,
    player: &Player,
    preference: &Path,
) -> Result<GameLaunch, String> {
    let root = registered_root(&game)?;
    let built_at = metadata::built_at(&root);
    let base = player.mount_project(game.id, root, preference)?;
    Ok(GameLaunch {
        url: format!("{base}index.html"),
        built_at,
    })
}

#[tauri::command]
pub fn release_local_game(url: String, library: tauri::State<'_, Library>) {
    library.player.release_project(Some(&url));
}

#[tauri::command]
pub fn pending_local_game_open(
    library: tauri::State<'_, Library>,
) -> Result<Option<LocalGame>, String> {
    Ok(library
        .pending_open
        .lock()
        .map_err(|_| "本地游戏目录不可用")?
        .clone())
}

#[tauri::command]
pub fn finish_local_game_open(
    id: String,
    library: tauri::State<'_, Library>,
) -> Result<(), String> {
    library.finish_open(&id)
}

impl Library {
    pub(super) fn request_open(
        &self,
        game: LocalGame,
        notify: impl FnOnce() -> Result<(), String>,
    ) -> Result<(), String> {
        let mut pending = self.pending_open.lock().map_err(|_| "本地游戏目录不可用")?;
        if let Some(request) = pending.as_ref() {
            return if request.id == game.id {
                Ok(())
            } else {
                Err("另一个游戏正在打开，请稍后重试".into())
            };
        }
        *pending = Some(game);
        if let Err(error) = notify() {
            *pending = None;
            return Err(error);
        }
        Ok(())
    }

    fn finish_open(&self, id: &str) -> Result<(), String> {
        let mut pending = self.pending_open.lock().map_err(|_| "本地游戏目录不可用")?;
        if pending.as_ref().is_some_and(|g| g.id == id) {
            *pending = None;
        }
        Ok(())
    }

    pub(super) fn close_player(&self) {
        self.player.release_project(None);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn open_requests_survive_an_absent_listener_and_are_coalesced_until_finished() {
        let library = Library::default();
        let game = |id: &str| LocalGame {
            id: id.into(),
            title: id.into(),
            directory: PathBuf::from(id),
            cover: None,
            metadata_error: None,
        };
        library.request_open(game("snake"), || Ok(())).unwrap();
        library
            .request_open(game("snake"), || panic!("duplicate notification"))
            .unwrap();
        assert!(library
            .request_open(game("race"), || panic!("conflicting notification"))
            .is_err());
        library.finish_open("race").unwrap();
        assert_eq!(
            library.pending_open.lock().unwrap().as_ref().unwrap().id,
            "snake"
        );
        library.finish_open("snake").unwrap();
        assert!(library.pending_open.lock().unwrap().is_none());
        assert!(library
            .request_open(game("race"), || Err("notify failed".into()))
            .is_err());
        assert!(library.pending_open.lock().unwrap().is_none());
        library.request_open(game("snake"), || Ok(())).unwrap();
    }

    fn write_game(path: &Path, title: &str) {
        fs::create_dir_all(path.join("art")).unwrap();
        fs::write(path.join("index.html"), "<!doctype html>").unwrap();
        fs::write(
            path.join("game.json"),
            serde_json::to_vec(&serde_json::json!({"name":title,"cover":"art/cover.png"})).unwrap(),
        )
        .unwrap();
        image::RgbImage::from_pixel(32, 18, image::Rgb([10, 32, 80]))
            .save(path.join("art/cover.png"))
            .unwrap();
    }

    #[test]
    fn cards_read_live_optional_build_time_without_changing_the_registry() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("project");
        let registry = temp.path().join("local-games.json");
        write_game(&root, "Game");
        let game = register_folder(&registry, &root, None, None).unwrap();
        assert!(card(game.clone()).built_at.is_none());
        let registered = fs::read(&registry).unwrap();
        for value in [
            serde_json::json!("2024-02-29T12:30:00Z"),
            serde_json::json!("2026-12-06T00:00:00Z"),
            serde_json::json!("2026-02-30T00:00:00Z"),
            serde_json::json!(123),
            serde_json::Value::Null,
        ] {
            fs::write(
                root.join("game.json"),
                serde_json::to_vec(
                    &serde_json::json!({"title":"Game", "cover":"art/cover.png", "builtAt":value}),
                )
                .unwrap(),
            )
            .unwrap();
            let expected = value
                .as_str()
                .and_then(crate::offline_game_library::build_time);
            let card = card(game.clone());
            assert_eq!(card.built_at, expected);
            assert!(card.game.metadata_error.is_none());
            assert!(card.cover_url.is_some());
            assert_eq!(
                serde_json::to_value(card).unwrap()["builtAt"],
                serde_json::to_value(expected).unwrap()
            );
            assert!(register_folder(&registry, &root, None, None).is_ok());
            assert_eq!(fs::read(&registry).unwrap(), registered);
        }
        fs::remove_file(root.join("game.json")).unwrap();
        assert!(card(game).built_at.is_none());
    }

    #[test]
    fn local_launch_reads_current_manifest_instead_of_an_earlier_card() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("project");
        let registry = temp.path().join("local-games.json");
        write_game(&root, "Game");
        let game = register_folder(&registry, &root, None, None).unwrap();
        let write = |built_at: serde_json::Value| {
            fs::write(
                root.join("game.json"),
                serde_json::to_vec(
                    &serde_json::json!({"title":"Game","cover":"art/cover.png","builtAt":built_at}),
                )
                .unwrap(),
            )
            .unwrap();
        };
        write(serde_json::json!("2024-01-02T03:04:05Z"));
        let prior_card = card(game.clone());
        write(serde_json::json!("2026-12-06T14:15:16Z"));
        let player = Player::default();
        let launch = launch_project(game.clone(), &player, &temp.path().join("port")).unwrap();
        assert_eq!(prior_card.built_at.as_deref(), Some("2024-01-02T03:04:05Z"));
        assert_eq!(launch.built_at.as_deref(), Some("2026-12-06T14:15:16Z"));
        assert!(launch.url.ends_with("/index.html"));
        write(serde_json::json!("invalid"));
        assert!(launch_project(game, &player, &temp.path().join("port"))
            .unwrap()
            .built_at
            .is_none());
    }

    #[test]
    fn concurrent_registrations_preserve_both_projects() {
        let temp = tempfile::tempdir().unwrap();
        let registry = temp.path().join("settings/local-games.json");
        std::thread::scope(|scope| {
            for name in ["one", "two"] {
                let path = temp.path().join(name);
                write_game(&path, name);
                let registry = &registry;
                scope.spawn(move || register_folder(registry, &path, None, None).unwrap());
            }
        });
        assert_eq!(read_registry(&registry).unwrap().len(), 2);
    }

    #[test]
    fn register_only_when_directory_title_and_cover_are_valid() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("folder-name-is-not-a-title");
        let registry = temp.path().join("settings/local-games.json");
        write_game(&root, "Game");
        let manifest = root.join("game.json");
        fs::remove_file(&manifest).unwrap();
        assert!(register_folder(&registry, &root, None, None).is_err());
        assert!(register_folder(&registry, &root, Some("Game"), None).is_err());
        assert!(register_folder(&registry, &root, None, Some("art/cover.png")).is_err());

        for bytes in [
            b"{".as_slice(),
            b"[]",
            br#"["title","name","cover"]"#,
            br#"{"title":7}"#,
        ] {
            fs::write(&manifest, bytes).unwrap();
            assert!(
                register_folder(&registry, &root, Some("Title"), Some("art/cover.png")).is_err()
            );
        }
        for (title, cover) in [
            ("", "art/cover.png"),
            ("   ", "art/cover.png"),
            ("bad\0title", "art/cover.png"),
            ("bad\ntitle", "art/cover.png"),
            ("title", ""),
            ("title", "absent.png"),
            ("title", "art"),
            ("title", "../outside.png"),
            ("title", "https://example.test/art.png"),
            ("title", "C:\\art.png"),
            ("title", "/art.png"),
        ] {
            fs::write(
                &manifest,
                serde_json::to_vec(&serde_json::json!({"title":title,"cover":cover})).unwrap(),
            )
            .unwrap();
            assert!(
                register_folder(&registry, &root, None, None).is_err(),
                "{title:?}, {cover}"
            );
        }
        fs::write(&manifest, "{}").unwrap();
        assert!(register_folder(
            &registry,
            &root,
            Some(&"名".repeat(121)),
            Some("art/cover.png")
        )
        .is_err());
        fs::remove_file(root.join("index.html")).unwrap();
        assert!(register_folder(&registry, &root, Some("Game"), Some("art/cover.png")).is_err());
        assert!(read_registry(&registry).unwrap().is_empty());
    }

    #[test]
    fn registering_again_updates_the_existing_card_and_retains_id_after_failures() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("project");
        let registry = temp.path().join("local-games.json");
        write_game(&root, " Game ");
        let game = register_folder(&registry, &root, None, None).unwrap();
        assert!(card(game.clone()).author.is_none());
        fs::write(
            root.join("game.json"),
            br#"{"name":"Game","cover":"art/cover.png","author":"Original Studio"}"#,
        )
        .unwrap();
        assert_eq!(
            card(read_registry(&registry).unwrap().remove(0))
                .author
                .as_deref(),
            Some("Original Studio")
        );
        assert_eq!(game.title, "Game");
        assert_eq!(game.cover.as_deref(), Some("art/cover.png"));
        assert!(game.metadata_error.is_none());
        assert!(card(game.clone())
            .cover_url
            .unwrap()
            .starts_with("data:image/png;base64,"));
        assert!(serde_json::to_value(&game)
            .unwrap()
            .get("coverUrl")
            .is_none());

        let renamed = register_folder(&registry, &root, Some("Local override"), None).unwrap();
        assert_eq!(renamed.id, game.id);
        assert_eq!(renamed.title, "Local override");
        let header = fs::read(root.join("art/cover.png")).unwrap();
        fs::write(root.join("header.png"), &header[..33]).unwrap();
        assert!(register_folder(&registry, &root, None, Some("header.png")).is_err());
        fs::remove_file(root.join("game.json")).unwrap();
        image::RgbImage::new(600, 300)
            .save(root.join("cover.jpg"))
            .unwrap();
        let updated = register_folder(&registry, &root, Some("新游戏"), Some("cover.jpg")).unwrap();
        assert_eq!(updated.id, game.id);
        assert_eq!(updated.title, "新游戏");
        assert_eq!(updated.cover.as_deref(), Some("cover.jpg"));
        let png = apk_cover_png(&updated).unwrap();
        let icon = image::load_from_memory_with_format(&png, image::ImageFormat::Png).unwrap();
        assert_eq!((icon.width(), icon.height()), (512, 256));

        let prior = fs::read(&registry).unwrap();
        for invalid in [vec![0xff, 0xd8, 0xff], vec![1; 4 * 1024 * 1024 + 1]] {
            fs::write(root.join("cover.jpg"), invalid).unwrap();
            assert!(
                register_folder(&registry, &root, Some("Replacement"), Some("cover.jpg")).is_err()
            );
            assert_eq!(fs::read(&registry).unwrap(), prior);
            let broken = card(updated.clone());
            assert!(broken.game.metadata_error.is_some() && broken.cover_url.is_none());
            assert!(apk_cover_png(&updated).is_err());
        }
        image::GrayImage::new(4097, 1)
            .save(root.join("wide.png"))
            .unwrap();
        assert!(register_folder(&registry, &root, Some("Replacement"), Some("wide.png")).is_err());
        fs::write(&registry, "{").unwrap();
        assert!(register_folder(&registry, &root, Some("Game"), Some("art/cover.png")).is_err());
        assert_eq!(fs::read_to_string(&registry).unwrap(), "{");
    }

    #[test]
    fn legacy_cards_can_still_play_and_reregister_with_the_original_id() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("game");
        let registry = temp.path().join("local-games.json");
        write_game(&root, "New title");
        let root = root.canonicalize().unwrap();
        fs::write(
            &registry,
            serde_json::to_vec(
                &serde_json::json!([{"id":"old-id","title":"Old title","directory":root}]),
            )
            .unwrap(),
        )
        .unwrap();
        let legacy = read_registry(&registry).unwrap().remove(0);
        assert_eq!(registered_root(&legacy).unwrap(), root);
        assert_eq!(
            card(legacy).game.metadata_error.as_deref(),
            Some(metadata::LEGACY)
        );
        let game = register_folder(&registry, &root, None, None).unwrap();
        assert_eq!(game.id, "old-id");
        assert_eq!(game.title, "New title");
        assert!(card(game).cover_url.is_some());
        assert_eq!(read_registry(&registry).unwrap().len(), 1);
    }

    #[cfg(unix)]
    #[test]
    fn metadata_and_cover_links_must_remain_inside_the_project() {
        use std::os::unix::fs::symlink;
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("project");
        let registry = temp.path().join("local-games.json");
        write_game(&root, "Game");
        let cover = root.join("art/cover.png");
        let outside = temp.path().join("outside.png");
        fs::rename(&cover, &outside).unwrap();
        symlink(&outside, &cover).unwrap();
        assert!(register_folder(&registry, &root, None, None).is_err());
        fs::remove_file(&cover).unwrap();
        fs::rename(&outside, &cover).unwrap();
        let manifest = root.join("game.json");
        let outside = temp.path().join("elsewhere.json");
        fs::rename(&manifest, &outside).unwrap();
        symlink(&outside, &manifest).unwrap();
        assert!(register_folder(&registry, &root, None, None).is_err());
        assert!(read_registry(&registry).unwrap().is_empty());
    }
}
