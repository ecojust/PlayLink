"""Read and stage games authored directly in the repository's web library."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen


WEB = Path(__file__).resolve().parents[2] / 'game-library' / 'web'


def web_projects(web=WEB, *, catalog_ids=()):
    manifests = sorted(web.glob('*/game-config.json'))
    retired_file = Path(__file__).resolve().parents[2] / 'desktop/src/retired-web-games.json'
    retired = set(json.loads(retired_file.read_text(encoding='utf-8')))
    blocked = retired.intersection(set(catalog_ids).union(p.parent.name for p in manifests))
    if blocked:
        raise ValueError(f'Remove retired games from the publication sources: {", ".join(sorted(blocked))}')

    projects = []
    for manifest in manifests:
        config = json.loads(manifest.read_text(encoding='utf-8-sig'))
        if 'category' not in config:
            continue
        if config['id'] != manifest.parent.name:
            raise ValueError(f'Game ID must match the project directory: {manifest}')
        project = {'id': config['id'], 'zh': config['name'], 'en': config['nameEn'],
                   'category': config['category'],
                   'playUrl': f"https://ecojust.github.io/PlayLink/games/{config['id']}/tv.html"}
        if 'versionCode' in config:
            project['versionCode'] = config['versionCode']
        if config.get('upstream'):
            project['upstream'] = config['upstream']
        projects.append(project)
    return projects


def original_assets(manifest, *, include_entry=True):
    files = []
    seen = set()
    for item in json.loads(manifest.read_text(encoding='utf-8')):
        name = item['path']
        if (not all(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', part) for part in name.split('/'))
                or name.lower() in seen or item['bytes'] <= 0
                or not re.fullmatch(r'[0-9a-f]{64}', item['sha256'])):
            raise ValueError(f'Invalid upstream receipt in {manifest.name}: {name}')
        seen.add(name.lower())
        if include_entry or name != 'index.html':
            files.append(item)
    if 'index.html' not in seen:
        raise ValueError(f'Missing original entry in {manifest.name}')
    return files


def stage_emberwake_page(output):
    # Publish the complete verified release in one move. A bad or missing asset
    # leaves no game directory that could later be deployed by mistake.
    with TemporaryDirectory(dir=output) as temporary:
        target = Path(temporary) / 'emberwake'
        target.mkdir()
        source = WEB / 'emberwake'
        for name in ('adapter.user.js', 'thumb.png'):
            shutil.copyfile(source / name, target / name)
        # Use the standalone game layout without the Android controller room.
        shell = (source / 'android-entry.html').read_text(encoding='utf-8')
        room = '<script type="module" src="./host/room.js"></script>'
        shell = ''.join(line for line in shell.splitlines(keepends=True) if line.strip() != room)
        sdk = '<script src="../playlink-gamepad.js"></script>'
        if shell.count(sdk) != 1:
            raise ValueError('Emberwake public entry needs one shared gamepad SDK')
        # Pages has no Android room or desktop window to show navigation/save state.
        # Install only the UI shell; the game's adapter retains its own input path.
        shell = shell.replace(sdk, sdk + '\n<script>const playLinkPCConfig = {alias: null, gameKit: false};</script>'
                              '\n<script defer src="../web-host.js"></script>', 1)
        for name in ('tv.html', 'index.html'):
            (target / name).write_text(shell, encoding='utf-8')
        originals = original_assets(Path(__file__).with_name('emberwake-original.json'), include_entry=False)

        def download(item):
            name = item['path']
            request = Request('https://dylanslife.com/games/emberwake/' + name,
                              headers={'User-Agent': 'PlayLink-game-player', 'Accept-Encoding': 'identity'})
            with urlopen(request, timeout=45) as response:
                data = response.read(item['bytes'] + 1)
            if len(data) != item['bytes'] or hashlib.sha256(data).hexdigest() != item['sha256']:
                raise ValueError(f'Emberwake original size or SHA-256 differs: {name}')
            destination = target / 'original' / name
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(data)

        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(download, originals))
        target.rename(output / 'emberwake')


def stage_web_projects(output, projects, *, public_pages=False):
    for game in projects:
        if public_pages and game['id'] == 'emberwake':
            output.mkdir(parents=True, exist_ok=True)
            stage_emberwake_page(output)
        elif public_pages and game['id'] == 'tachyon-sprint':
            # Pages streams the original game from its publisher. Desktop and TV use verified local files.
            target = output / game['id']
            shutil.copytree(WEB / game['id'], target, ignore=shutil.ignore_patterns('original', 'android-entry.html'))
            entry = target / 'tv.html'
            html = entry.read_text(encoding='utf-8')
            if html.count('data-release="local"') != 1:
                raise ValueError('Missing Tachyon Sprint release selector')
            html = html.replace('data-release="local"', 'data-release="upstream"')
            for name in ('tv.html', 'index.html'):
                (target / name).write_text(html, encoding='utf-8')
        else:
            shutil.copytree(WEB / game['id'], output / game['id'])
