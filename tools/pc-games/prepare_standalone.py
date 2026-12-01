"""Prepare the catalog-verified APK and game metadata used by each standalone desktop build."""

import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from package import REPOSITORY_RAW
from player_assets import PLAYER_FILE, file_sha256, write_player_assets

ROOT = Path(__file__).resolve().parents[2]
BOTH_PLATFORMS = {
    "alien-shooter", "clawd-pop",
    "jackal", "jewel", "lumenrift", "operation-ironhold",
    "super-mario", "tank", "tetris", "turbo-kart-rally", "used-car-racing",
}
WINDOWS_ONLY = {"cf-transport-ship", "emberbrood", "glup", "neon-rush", "qq-speed"}


def tracked_file(path):
    local = ROOT / path
    if local.is_file():
        return local.read_bytes()
    return subprocess.check_output(["git", "-C", str(ROOT), "show", f"HEAD:{path}"])


def source_revision():
    if (ROOT / '.git').exists():
        return subprocess.check_output(['git', '-C', str(ROOT), 'rev-parse', 'HEAD'], text=True).strip()
    return 'refs/heads/master'


def write_notices(archive, game, page, directory):
    directory.mkdir()
    slug = game["id"]
    resource_games = json.loads(tracked_file("tools/resource-order.json"))["game"]
    # Some historical checkouts published the APK under joystick-games before moving the source.
    legacy_resource = f"apps/{slug}" in resource_games
    if legacy_resource:
        page = f"resource/apps/{slug}"
    # Preserve upstream notices verbatim. The project license covers its own host code.
    filenames = ["LICENSE", "NOTICE.md", "upstream.json", "licenses"]
    if slug == "jackal":
        filenames.extend(["docs/reference.md", "docs/reference-audio.md"])
    candidates = [f"{page}/{name}" for name in filenames]
    if (ROOT / ".git").exists():
        tracked = subprocess.check_output(
            ["git", "-C", str(ROOT), "ls-tree", "-r", "--name-only", "HEAD", "--", *candidates],
            text=True
        ).splitlines()
    else:
        tracked = []
        for candidate in candidates:
            path = ROOT / candidate
            if path.is_file():
                tracked.append(candidate)
            elif path.is_dir():
                tracked.extend(sorted(p.relative_to(ROOT).as_posix() for p in path.rglob("*") if p.is_file()))
    for path in tracked:
        (directory / ("game-" + Path(path).name)).write_bytes(tracked_file(path))
    (directory / "desktop-host-LICENSE.txt").write_bytes(tracked_file("LICENSE"))
    for name in archive.namelist():
        leaf = Path(name).name
        if (name.startswith("assets/") or name == "res/raw/license.txt") and re.search(
            r"(?:license|notice|provenance).*\.(?:txt|md|json)$", leaf, re.I
        ):
            (directory / ("apk-" + name.replace("/", "_"))).write_bytes(archive.read(name))
    if b"com/google/zxing" in archive.read("classes.dex"):
        if (ROOT / ".git").exists():
            roots = subprocess.check_output(
                ["git", "-C", str(ROOT), "ls-tree", "-d", "--name-only", "HEAD", "--", "tv-apps", "resource"],
                text=True,
            ).splitlines()
            tv_apps = "tv-apps" if "tv-apps" in roots else "resource"
        else:
            tv_apps = "tv-apps" if (ROOT / "tv-apps").is_dir() else "resource"
        for name in ("zxing-LICENSE.txt", "zxing-NOTICE.txt"):
            (directory / name).write_bytes(tracked_file(f"{tv_apps}/apps/hifini/third-party/{name}"))
    revision = source_revision()
    source = {
        "game": slug,
        "game_directory": f"https://github.com/ecojust/PlayLink/tree/{revision}/{page}",
        "source_apk": game["url"].replace('/refs/heads/master/', f'/{revision}/', 1),
        "apk_sha256": game["sha256"],
    }
    if legacy_resource or page in resource_games:
        resource = json.loads(tracked_file(f"{page}/resource.json"))
        source.update({k: resource[k] for k in ("author", "license", "romIncluded") if k in resource})
    (directory / "source.json").write_text(
        json.dumps(source, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def prepare(game, output):
    slug = game["id"]
    url = game["url"]
    path = url.removeprefix(REPOSITORY_RAW)
    page, _, filename = path.rpartition("/")
    # Frozen catalogs use the directory layout of their own checkout.
    game_roots = ("reference/joystick-games", "joystick-games", "resource/apps")
    if (not url.startswith(REPOSITORY_RAW) or not re.fullmatch(r"[a-z0-9-]+", slug)
            or page not in {f"{root}/{slug}" for root in game_roots}):
        raise ValueError(f"{slug}: expected an official repository game APK")
    match = re.fullmatch(re.escape(slug) + r"-(\d+\.\d+\.\d+)\.apk", filename)
    if not match:
        raise ValueError(f"{slug}: check game ID and version against the source APK")
    data = tracked_file(path)
    if len(data) != game["bytes"] or hashlib.sha256(data).hexdigest() != game["sha256"]:
        raise ValueError(f"{slug}: repository APK does not match the desktop catalog")

    target = output / slug
    target.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target) as staging:
        apk = Path(staging) / "game.apk"
        apk.write_bytes(data)
        licenses = Path(staging) / "licenses"
        with ZipFile(apk) as archive:
            if archive.testzip() or not archive.read("AndroidManifest.xml"):
                raise ValueError(f"{slug}: damaged APK")
            html = archive.read("assets/tv.html").decode("utf-8-sig")
            if not re.search(r"<head(?:\s[^>]*)?>", html, re.I):
                raise ValueError(f"{slug}: missing game page entry point")
            write_notices(archive, game, page, licenses)
            player = Path(staging) / PLAYER_FILE
            source = ROOT / 'game-library/web' / slug
            receipt = source / 'playlink-licenses/source.json'
            if page.startswith('reference/joystick-games/') or (receipt.is_file() and
                    json.loads(receipt.read_bytes()).get('apk_sha256') == game['sha256']):
                write_player_assets(player, source, game, archive)
        metadata = {key: game[key] for key in ("id", "en", "zh", "sha256")}
        if player.exists():
            metadata["player_sha256"] = file_sha256(player)
        metadata["version"] = match.group(1)
        metadata["platforms"] = ["macos", "windows"] if slug in BOTH_PLATFORMS else ["windows"]
        info = Path(staging) / "game.json"
        info.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        installed_licenses = target / "licenses"
        # Keep only the notices belonging to this verified APK on repeated builds.
        previous = Path(staging) / "previous-licenses"
        if installed_licenses.exists():
            installed_licenses.replace(previous)
        try:
            licenses.replace(installed_licenses)
        except OSError:
            if previous.exists():
                previous.replace(installed_licenses)
            raise
        if player.exists():
            player.replace(target / player.name)
        else:
            (target / player.name).unlink(missing_ok=True)
        apk.replace(target / apk.name)
        info.replace(target / info.name)
    print(f"{slug} {metadata['version']} {game['sha256']}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--game", choices=sorted(BOTH_PLATFORMS | WINDOWS_ONLY))
    parser.add_argument("--platform", choices=["macos", "windows"])
    args = parser.parse_args()
    selected = BOTH_PLATFORMS if args.platform == "macos" else BOTH_PLATFORMS | WINDOWS_ONLY
    if args.game:
        if args.game not in selected:
            parser.error(f"{args.game} has no build target for {args.platform}")
        selected = {args.game}
    catalog = json.loads((ROOT / "tools/pc-games/catalog.json").read_text(encoding="utf-8"))
    games = {game["id"]: game for game in catalog}
    if len(games) != len(catalog):
        raise ValueError("Duplicate desktop catalog game ID")
    for slug in sorted(selected):
        prepare(games[slug], args.output)


if __name__ == "__main__":
    main()
