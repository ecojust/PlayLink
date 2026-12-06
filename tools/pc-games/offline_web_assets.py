"""Stage desktop overlays from the verified upstream packages used to build local game projects."""
import argparse
import json
from pathlib import Path
import shutil
from zipfile import ZipFile
from pathlib import PurePosixPath

from host import ALIASES, with_controller_scripts
from launcher import matching_file
from prepare_standalone import source_revision
from stage_web_games import SDK_TAG, stage_shared_assets, write_player_assets
from web_projects import original_assets, stage_web_projects, web_projects
from game_build_info import stage_build_info


def android_bridge(slug):
    bridge = ALIASES[slug]
    api = bridge.removesuffix('Host') + 'TV'
    # Adapt the older game runtime to the common Android JavaScript interface.
    return f"""<script>
    window.{bridge} = window.PureGameHost;
    window.PureGame = {{
      roomInfo: info => window.{api}?.updateRoom(info),
      networkChanged: info => window.{api}?.updateRoom(info),
      key: (button, down) => window.{api}?.key(button, down),
      suspend: paused => window.{api}?.suspend(paused),
      focus: active => window.{api}?.suspend(!active)
    }};
    </script>"""


def adapt_android_entry(slug, target):
    entry = target / 'android-entry.html'
    script = SDK_TAG + (android_bridge(slug) if slug in ALIASES else '')
    html = with_controller_scripts(entry.read_text(encoding='utf-8-sig'), script)
    entry.write_text(html, encoding='utf-8')


def stage(apks, output):
    source = Path(__file__).resolve().parent
    catalog = json.loads((source / 'catalog.json').read_text(encoding='utf-8'))
    projects = web_projects(catalog_ids=[game['id'] for game in catalog])
    revision = source_revision()
    output.mkdir(parents=True, exist_ok=True)
    stage_shared_assets(output)

    for game in catalog:
        slug = game['id']
        target = output / slug
        target.mkdir()
        directory = 'reference/joystick-games/' + slug
        filename = game['url'].rsplit('/', 1)[1]
        apk = apks / slug / filename
        if not matching_file(apk, game):
            raise ValueError(f'{slug}: missing or incorrect signed APK in {apks}')
        pinned = {**game, 'url': game['url'].replace('/refs/heads/master/', '/' + revision + '/')}
        with ZipFile(apk) as archive:
            for member in archive.infolist():
                if member.is_dir() or not member.filename.startswith('assets/'):
                    continue
                name = member.filename.removeprefix('assets/')
                path = PurePosixPath(name)
                if path.is_absolute() or '..' in path.parts or '\\' in name:
                    raise ValueError(f'Invalid asset path: {name}')
                if name == 'assets-index.json':
                    continue
                destination = target / ('android-entry.html' if name == 'tv.html' else name)
                destination.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(member) as source, destination.open('xb') as output_file:
                    shutil.copyfileobj(source, output_file)
            adapt_android_entry(slug, target)
            write_player_assets(archive, pinned, directory, target)

    stage_web_projects(output, projects)
    declared = {}
    for game in projects:
        if game['id'] in ('emberwake', 'tachyon-sprint'):
            manifest = Path(__file__).with_name(f"{game['id']}-original.json")
            declared[game['id']] = [{**item, 'path': 'original/' + item['path']}
                                    for item in original_assets(manifest, include_entry=game['id'] != 'emberwake')]
    stage_build_info(output, [game['id'] for game in catalog] + [game['id'] for game in projects],
                     declared_files=declared)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apk-dir', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    stage(args.apk_dir, args.output)
