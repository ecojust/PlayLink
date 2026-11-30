"""Regenerate the static, integrity-checked catalog from the published game files."""
import argparse
import hashlib
import json
from pathlib import Path
import re

from web_projects import web_projects


TOOLS = Path(__file__).resolve().parent
LIBRARY = TOOLS.parents[1] / 'game-library'


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def receipt(root, path):
    with path.open('rb') as stream:
        if stream.readline(80).startswith(b'version https://git-lfs.github.com/spec/'):
            raise ValueError(f'Fetch the game payload with git lfs pull: {path}')
        stream.seek(0)
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    return {'path': path.relative_to(root).as_posix(), 'bytes': path.stat().st_size, 'sha256': digest}


def emberwake_originals():
    files = []
    seen = set()
    for item in read_json(TOOLS / 'emberwake-original.json'):
        name = item['path']
        if (not all(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', part) for part in name.split('/'))
                or name.lower() in seen or item['bytes'] <= 0
                or not re.fullmatch(r'[0-9a-f]{64}', item['sha256'])):
            raise ValueError(f'Invalid Emberwake upstream receipt: {name}')
        seen.add(name.lower())
        # The author's unversioned landing page identifies the release. The local
        # entries load that release directly, including after the landing page changes.
        if name != 'index.html':
            files.append({**item, 'path': f'web/emberwake/original/{name}'})
    if 'index.html' not in seen:
        raise ValueError('Missing Emberwake original entry')
    return files


def build(root):
    catalog = {game['id']: game for game in read_json(TOOLS / 'catalog.json')}
    credits = read_json(TOOLS / 'game-credits.json')
    # These games use their original signed APK for TV deployment.
    prebuilt_apks = set(read_json(TOOLS / 'online-only.json'))
    projects = web_projects(root / 'web')
    shared = [receipt(root, path) for path in sorted((root / 'web').iterdir()) if path.is_file() and path.name != 'catalog.json']
    groups = []
    games = []
    upstream_paths = set()
    for section in read_json(TOOLS.parent / 'readme-app-games.json'):
        category = section['id']
        groups.append({key: section[key] for key in ('id', 'zh', 'en')})
        entries = []
        for ref in section['games']:
            path = ref.get('resource') or ref.get('page')
            game = catalog.get(Path(path).name) if path else None
            if game:
                entries.append(game)
        entries.extend(project for project in projects if project['category'] == category)
        for game in entries:
            ident = game['id']
            credit = credits.get(ident)
            if not credit or not all(isinstance(credit.get(key), str) and credit[key].strip()
                                     for key in ('title', 'author', 'source')):
                raise ValueError(f'Missing original game title, author or source: {ident}')
            entry = {'id': ident, 'zh': credit['title'], 'en': credit.get('titleEn', credit['title']),
                     'author': credit['author'], 'category': category}
            for key in ('upstream', 'playUrl', 'versionCode'):
                if key in game:
                    entry[key] = game[key]
            files = list((root / 'web' / ident).rglob('*'))
            if not (root / 'web' / ident / 'tv.html').is_file():
                raise ValueError(f'Missing desktop entry: {ident}')
            entry['kind'] = 'online' if ident in prebuilt_apks else 'project'
            if entry['kind'] == 'online':
                entry['apk'] = {'fileName': game['url'].rsplit('/', 1)[1],
                                'bytes': game['bytes'], 'sha256': game['sha256']}
            elif not (root / 'web' / ident / 'android-entry.html').is_file():
                raise ValueError(f'Missing Android entry: {ident}')
            if not (root / 'web' / ident / 'thumb.png').is_file():
                raise ValueError(f'Missing cover: {ident}')
            entry['files'] = [receipt(root, path) for path in sorted(files) if path.is_file()]
            if ident == 'emberwake':
                originals = emberwake_originals()
                upstream_paths.update(item['path'] for item in originals)
                entry['files'].extend(originals)
                entry['files'].sort(key=lambda item: item['path'])
            games.append(entry)
    if sorted(game['id'] for game in games) != sorted(set(catalog) | {p['id'] for p in projects}):
        raise ValueError('Every game must appear in exactly one category')
    expected = {path.relative_to(root).as_posix() for path in (root / 'web').rglob('*')
                if path.is_file() and path != root / 'web' / 'catalog.json'}
    if upstream_paths & expected:
        raise ValueError('Emberwake original files must be downloaded from the upstream site')
    expected.update(upstream_paths)
    indexed = {item['path'] for item in shared}
    indexed.update(item['path'] for game in games for item in game['files'])
    if indexed != expected:
        raise ValueError(f'Unindexed game resources: {sorted(expected - indexed)}')
    return {'version': 1, 'groups': groups, 'shared': shared, 'games': games}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--library', type=Path, default=LIBRARY)
    parser.add_argument('--check', action='store_true', help='Verify the existing catalog without writing it')
    args = parser.parse_args()
    catalog_path = args.library / 'web' / 'catalog.json'
    data = (json.dumps(build(args.library), indent=2, ensure_ascii=False) + '\n').encode('utf-8')
    if args.check:
        if catalog_path.read_bytes() != data:
            parser.exit(1, 'Catalog differs from game files and metadata\n')
    else:
        catalog_path.write_bytes(data)
