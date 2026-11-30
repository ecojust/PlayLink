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


def web_projects(web=WEB):
    projects = []
    for manifest in sorted(web.glob('*/game-config.json')):
        config = json.loads(manifest.read_text(encoding='utf-8-sig'))
        if 'category' not in config:
            continue
        if config['id'] != manifest.parent.name:
            raise ValueError(f'Game ID must match the project directory: {manifest}')
        project = {'id': config['id'], 'zh': config['name'], 'en': config['nameEn'],
                   'category': config['category'],
                   'playUrl': f"https://ecojust.github.io/pureTV/games/{config['id']}/tv.html"}
        if 'versionCode' in config:
            project['versionCode'] = config['versionCode']
        if config.get('upstream'):
            project['upstream'] = config['upstream']
        projects.append(project)
    return projects


def emberwake_originals(manifest):
    files = []
    seen = set()
    for item in json.loads(manifest.read_text(encoding='utf-8')):
        name = item['path']
        if (not all(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', part) for part in name.split('/'))
                or name.lower() in seen or item['bytes'] <= 0
                or not re.fullmatch(r'[0-9a-f]{64}', item['sha256'])):
            raise ValueError(f'Invalid Emberwake upstream receipt: {name}')
        seen.add(name.lower())
        # The author's unversioned landing page identifies the release. The local
        # entries load that release directly, including after the landing page changes.
        if name != 'index.html':
            files.append(item)
    if 'index.html' not in seen:
        raise ValueError('Missing Emberwake original entry')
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
        for name in ('tv.html', 'index.html'):
            (target / name).write_text(shell, encoding='utf-8')
        originals = emberwake_originals(Path(__file__).with_name('emberwake-original.json'))

        def download(item):
            name = item['path']
            request = Request('https://dylanslife.com/games/emberwake/' + name,
                              headers={'User-Agent': 'pureTV-game-player', 'Accept-Encoding': 'identity'})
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
        else:
            shutil.copytree(WEB / game['id'], output / game['id'])
