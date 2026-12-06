"""Stage the README games as static browser pages from their verified web assets."""

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from host import ALIASES, APK_SDK_FILE_NAMES, APK_SDK_TAGS, with_controller_scripts
from launcher import cache_directory, fetch_game
from package import REPOSITORY_RAW
from prepare_standalone import ROOT, tracked_file, write_notices
from web_projects import stage_web_projects, web_projects
from web_titles import restore_player_branding
from game_build_info import stage_build_info

sys.path.insert(0, str(ROOT / 'tools'))

# These pages need desktop-specific presentation newer than their signed TV assets.
WEB_BUNDLES = {
    'alien-shooter': 'src/main/assets/runtime.js',
    'nerd-of-duty': 'dist/nerd-of-duty.js',
    'used-car-racing': 'src/main/assets/game.js',
}


SDK_TAG = '<script src="../playlink-gamepad.js"></script>'


def stage_shared_assets(output):
    source = Path(__file__).resolve().parent
    shutil.copyfile(ROOT / 'playlink-joystick/playlink-gamepad.js', output / 'playlink-gamepad.js')
    for name in ('pc-bridge.js', 'web-host.js', 'web-host.css'):
        shutil.copyfile(source / name, output / name)


def write_player_cover(directory, target):
    from game_icons import save_banner
    save_banner(ROOT / directory, target / 'thumb.png', size=(480, 270))


def stage_localized_player(source, target, apk_sha256):
    """Use the maintained Chinese presentation for its matching signed base game."""
    receipt = source / 'playlink-licenses/source.json'
    if not receipt.is_file() or not (source / 'tv.html').is_file():
        raise ValueError(f'Missing Chinese game entry or source receipt in {source}')
    if json.loads(receipt.read_bytes()).get('apk_sha256') != apk_sha256:
        raise ValueError(f'Chinese game assets in {source} belong to a different signed APK')
    android = (target / 'android-entry.html').is_file()
    added = []
    for path in sorted(source.rglob('*')):
        relative = path.relative_to(source)
        if (not path.is_file() or relative.parts[0] == 'playlink-licenses'
                or path.suffix.lower() not in {'.html', '.js', '.mjs', '.css', '.json', '.svg', '.webmanifest'}
                or relative.name == 'assets-index.json' or (relative.name == 'android-entry.html' and not android)):
            continue
        destination = target / relative
        if not destination.is_file() and relative.name != 'build-info.json':
            added.append(relative.as_posix())
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, destination)
    index = target / 'assets-index.json'
    if added and index.is_file():
        assets = list(dict.fromkeys(json.loads(index.read_bytes()) + added))
        index.write_text(json.dumps(assets, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


def write_player_assets(archive, game, directory, target):
    """Write the PC entry and adapters alongside the unmodified signed game assets."""
    slug = game['id']
    write_notices(archive, game, directory, target / 'playlink-licenses')
    if slug in WEB_BUNDLES:
        bundle_path = f'{directory}/{WEB_BUNDLES[slug]}'
        data = tracked_file(bundle_path)
        (target / Path(bundle_path).name).write_bytes(data)
        source_file = target / 'playlink-licenses/source.json'
        source = json.loads(source_file.read_text(encoding='utf-8'))
        source['web_bundle'] = {'path': bundle_path, 'sha256': hashlib.sha256(data).hexdigest()}
        source_file.write_text(json.dumps(source, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    entry = target / 'tv.html'
    config = json.dumps({'alias': ALIASES.get(slug), 'gameKit': slug == 'neon-rush'})
    scripts = (f'{SDK_TAG}<script>const playLinkPCConfig={config};</script>'
               '<script src="../web-host.js"></script><script src="../pc-bridge.js"></script>')
    layout = Path(__file__).with_name('web-layouts') / f'{slug}.css'
    if layout.is_file():
        shutil.copyfile(layout, target / 'web-layout.css')
        scripts += '<link rel="stylesheet" href="web-layout.css">'
    adapter = layout.with_suffix('.js')
    if adapter.is_file():
        shutil.copyfile(adapter, target / 'web-layout.js')
        scripts += '<script src="web-layout.js"></script>'
    source = archive.read('assets/tv.html').decode('utf-8-sig')
    entry.write_text(with_controller_scripts(source, scripts), encoding='utf-8')
    # Signed packages may carry either generation of the SDK. The staged page
    # loads the shared copy at the library root.
    for name, tag in zip(APK_SDK_FILE_NAMES, APK_SDK_TAGS):
        if tag in source and (target / name).is_file():
            (target / name).unlink()
            index = target / 'assets-index.json'
            if index.exists():
                assets = [item for item in json.loads(index.read_bytes()) if item != name]
                index.write_text(json.dumps(assets, separators=(',', ':')) + '\n', encoding='utf-8')
    restore_player_branding(target)
    stage_localized_player(ROOT / 'game-library/web' / slug, target, game['sha256'])
    write_player_cover(directory, target)


def stage(game, output, cache, revision):
    slug = game['id']
    directory = f'reference/joystick-games/{slug}'
    prefix = REPOSITORY_RAW + directory + '/'
    if not re.fullmatch(r'[a-z0-9-]+', slug) or not game['url'].startswith(prefix):
        raise ValueError(f'Invalid catalog entry for {slug}')
    pinned = game['url'].replace(REPOSITORY_RAW, f'https://github.com/ecojust/PlayLink/raw/{revision}/', 1)
    pinned_game = {**game, 'url': pinned}
    apk = fetch_game(pinned_game, cache)
    with TemporaryDirectory(dir=output) as temporary:
        target = Path(temporary) / slug
        target.mkdir()
        with ZipFile(apk) as archive:
            for member in archive.infolist():
                if not member.filename.startswith('assets/') or member.is_dir():
                    continue
                path = PurePosixPath(member.filename.removeprefix('assets/'))
                if path.is_absolute() or '..' in path.parts or '\\' in member.filename:
                    raise ValueError(f'Invalid asset path in {slug}: {member.filename}')
                destination = target / path
                destination.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(member) as source, destination.open('xb') as file:
                    shutil.copyfileobj(source, file)
            write_player_assets(archive, pinned_game, directory, target)
        target.rename(output / slug)
    print(f'{slug} ready', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True, help='Destination games directory')
    parser.add_argument('--apk-cache', type=Path, default=cache_directory())
    parser.add_argument('--game', help='Stage only this game for local testing')
    args = parser.parse_args()
    source = Path(__file__).resolve().parent
    games = json.loads((source / 'catalog.json').read_text(encoding='utf-8'))
    genres = json.loads((ROOT / 'tools/readme-app-games.json').read_text(encoding='utf-8'))
    featured = [Path(item.get('page') or item['resource']).name for genre in genres for item in genre['games']]
    if [game['id'] for game in games] != featured or len(featured) != len(set(featured)):
        raise ValueError('Desktop and README game catalogs differ')
    projects = web_projects(catalog_ids=featured)
    if args.game and args.game not in featured and args.game not in {p['id'] for p in projects}:
        parser.error('Unknown game ID')
    revision = subprocess.check_output(['git', '-C', str(ROOT), 'rev-parse', 'HEAD'], text=True).strip()
    args.output.mkdir(parents=True, exist_ok=True)
    stage_shared_assets(args.output)
    for game in games:
        if not args.game or args.game == game['id']:
            stage(game, args.output, args.apk_cache, revision)

    selected = [p for p in projects if not args.game or args.game == p['id']]
    stage_web_projects(args.output, selected, public_pages=True)
    # Pages variants may rewrite entries or stream publisher assets. Stamp their
    # final output, not the canonical library's different package identity.
    ids = [game['id'] for game in games if not args.game or args.game == game['id']]
    stage_build_info(args.output, ids + [game['id'] for game in selected])


if __name__ == '__main__':
    main()
