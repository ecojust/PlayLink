// Run from a pureTV checkout containing the game's generated web/catalog.json:
// cargo run --manifest-path tools/horizon-drive-apk-qa/Cargo.toml --locked -- \
//   game-library horizon-drive /path/to/manager-data /path/to/horizon-drive-puretv.apk
#[path = "../../../desktop/src-tauri/src/android_game_host.rs"]
mod android_game_host;

use sha2::{Digest, Sha256};
use std::{env, fs, path::Path, sync::atomic::AtomicBool};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<_> = env::args().collect();
    if args.len() != 5 {
        return Err("expected GAME_LIBRARY GAME_ID MANAGER_DATA OUTPUT_APK".into());
    }
    let root = Path::new(&args[1]);
    let id = &args[2];
    let manager = Path::new(&args[3]);
    let catalog: serde_json::Value = serde_json::from_slice(&fs::read(root.join("web/catalog.json"))?)?;
    let entry = catalog["games"].as_array().ok_or("missing games")?.iter()
        .find(|game| game["id"] == *id).ok_or("missing game")?;
    let mut files = Vec::new();
    for asset in entry["files"].as_array().ok_or("missing assets")? {
        let path = asset["path"].as_str().ok_or("missing path")?;
        let data = fs::read(root.join(path))?;
        assert_eq!(format!("{:x}", Sha256::digest(&data)), asset["sha256"].as_str().unwrap(), "{path}");
        assert_eq!(data.len() as u64, asset["bytes"].as_u64().unwrap(), "{path}");
        files.push(path.to_string());
    }
    fs::create_dir_all(manager)?;
    let labels = (entry["zh"].as_str().ok_or("missing zh")?, entry["en"].as_str().ok_or("missing en")?);
    android_game_host::build(manager, root, id, &files, labels, fs::File::create(&args[4])?, &AtomicBool::new(false))
}
