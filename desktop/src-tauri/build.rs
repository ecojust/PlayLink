use std::process::Command;

fn main() {
    // Pin bundled receipts to the checkout that supplied them. Source builds may
    // include newer game assets while still using the previous desktop version.
    println!("cargo:rerun-if-changed=../../game-library/web/catalog.json");
    // git archive substitutes this field in source downloads without a .git directory.
    let archive_revision = "$Format:%H$";
    let valid = |value: &str| value.len() == 40 && value.bytes().all(|b| b.is_ascii_hexdigit());
    let revision = if valid(archive_revision) {
        archive_revision.to_owned()
    } else {
        Command::new("git")
            .args(["rev-parse", "HEAD"])
            .output()
            .ok()
            .filter(|output| output.status.success())
            .and_then(|output| String::from_utf8(output.stdout).ok())
            .map(|text| text.trim().to_owned())
            .filter(|value| valid(value))
            .unwrap_or_else(|| format!("desktop-v{}", env!("CARGO_PKG_VERSION")))
    };
    println!("cargo:rustc-env=PLAYLINK_GAME_REVISION={revision}");
    tauri_build::build()
}
