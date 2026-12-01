#!/usr/bin/env python3
"""Verify published game APKs and the separately curated web game gallery."""

from functools import cache
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit
from zipfile import ZipFile, BadZipFile


ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'tools'))
from readme_game_gallery import game_index

GAMES = ROOT / 'reference/joystick-games'
RAW = 'https://github.com/ecojust/PlayLink/raw/refs/heads/master/'
RAW_CONTENT = 'https://raw.githubusercontent.com/ecojust/PlayLink/master/'


def read_json(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


@cache
def apk_identity(path):
    if not path.is_file() or path.resolve() != path:
        raise ValueError(f'Missing regular APK: {path}')
    try:
        with ZipFile(path) as apk:
            apk.getinfo('AndroidManifest.xml')
    except (BadZipFile, KeyError) as error:
        raise ValueError(f'{path}: expected an APK with AndroidManifest.xml; check Git LFS checkout') from error
    with path.open('rb') as stream:
        return path.stat().st_size, hashlib.file_digest(stream, 'sha256').hexdigest()


def check(slug, filename, reference=None, *, version=None, size=None, sha256=None):
    if not re.fullmatch(r'[a-z0-9-]+', slug) or not re.fullmatch(re.escape(slug) + r'-[0-9][\w.-]*\.apk', filename):
        raise ValueError(f'{slug}: invalid APK filename {filename}')
    if version and filename != f'{slug}-{version}.apk':
        raise ValueError(f'{filename}: expected version {version}')
    path = GAMES / slug / filename
    relative = path.relative_to(ROOT).as_posix()
    if reference is not None and reference not in (relative, relative + '?raw=1', RAW + relative, RAW_CONTENT + relative):
        raise ValueError(f'{slug}: expected a repository APK link to {relative}, got {reference}')
    actual_size, actual_hash = apk_identity(path)
    if size is not None and actual_size != size:
        raise ValueError(f'{relative}: expected {size} bytes, found {actual_size}')
    if sha256 is not None and actual_hash != sha256:
        raise ValueError(f'{relative}: expected SHA-256 {sha256}, found {actual_hash}')
    return relative


def check_android(slug, data):
    filename = data.get('file') or Path(urlsplit(data['url']).path).name
    return check(slug, filename, data.get('url'), version=data.get('versionName', data.get('version')),
                 size=data['bytes'], sha256=data['sha256'])


def verify_apk_catalog():
    order = read_json('tools/resource-order.json')
    apps = ROOT / 'tv-apps/apps'
    indexed_apps = {m.parent.relative_to(ROOT / 'tv-apps').as_posix() for m in apps.glob('*/resource.json')}
    if indexed_apps != set(order['media'] + order['tools']) or any(apps.glob('*/game.json')):
        raise ValueError('Keep game projects under reference/joystick-games and register non-game apps in resource-order.json')
    resources = {}
    for resource in order['game']:
        if not re.fullmatch(r'reference/joystick-games/[a-z0-9-]+', resource):
            raise ValueError(f'Expected a joystick game directory, got {resource}')
        info = read_json(Path(resource) / 'resource.json')
        resources[resource] = check(Path(resource).name, info['apk'], info['downloadUrl'],
                                    version=info['version'], size=info['apkBytes'], sha256=info['sha256'])

    readme = (GAMES / 'README.md').read_text(encoding='utf-8')
    manifest, = set(re.findall(r'\((\.\./docs/releases/[\w.-]+/clients\.json)\)', readme))
    clients = read_json(GAMES / manifest)['games']
    for game in clients:
        if game['gameDir'] != 'reference/joystick-games/' + game['id']:
            raise ValueError(f"Unexpected game directory: {game['gameDir']}")
        if game.get('android'):
            # The frozen client manifest records the repository URL at release time.
            android = game['android'].copy()
            if 'url' in android:
                android['url'] = android['url'].replace('/ecojust/pureTV/', '/ecojust/PlayLink/', 1)
            check_android(game['id'], android)
    desktop = [(game['id'], check_android(game['id'], game))
               for game in read_json('tools/pc-games/catalog.json')]

    archived_packages = set()
    for path in GAMES.glob('*/packages.json'):
        android = read_json(path).get('android')
        if android and ('file' in android or 'url' in android):
            check_android(path.parent.name, android)
            archived_packages.add(path.parent.name)
    for path in GAMES.glob('*/android-release.json'):
        release = read_json(path)
        package = {**release, **release.get('package', {}), **release.get('apk', {})}
        check_android(path.parent.name, package)
        archived_packages.add(path.parent.name)

    # These manifests describe the native packages, independently of the web library.
    packages = []
    for genre in read_json('tools/readme-app-games.json'):
        for game in genre['games']:
            if 'resource' in game:
                slug = Path(game['resource']).name
                package = resources[game['resource']]
            else:
                slug = Path(game['page']).name
                reference = game['apk']
                package = check(slug, Path(urlsplit(reference).path).name, reference)
            packages.append((slug, package))
    slugs = {slug for slug, _ in packages}
    if len(slugs) != len(packages) or desktop != packages:
        raise ValueError('Native package catalog differs from the desktop APK catalog')
    # A frozen release can include games since removed from the active catalog.
    if not {game['id'] for game in clients} <= slugs | archived_packages:
        raise ValueError('Client release game is missing from both the catalog and the archived packages')
    if not {Path(resource).name for resource in resources} <= slugs:
        raise ValueError('Resource game is missing from the native package catalog')


def verify_web_gallery():
    library = ROOT / 'game-library'
    catalog = read_json(library / 'web/catalog.json')
    for game in catalog['games']:
        slug = game['id']
        if not re.fullmatch(r'[a-z0-9-]+', slug):
            raise ValueError(f'Invalid web game ID: {slug}')
        for filename in ('tv.html', 'thumb.png'):
            relative = f'web/{slug}/{filename}'
            matches = [entry for entry in game['files'] if entry['path'] == relative]
            if len(matches) != 1:
                raise ValueError(f'Expected exactly one {relative} in the web catalog')
            path = library / relative
            if not path.is_file() or path.resolve() != path:
                raise ValueError(f'Missing regular web gallery file: {relative}')
            with path.open('rb') as stream:
                digest = hashlib.file_digest(stream, 'sha256').hexdigest()
            if path.stat().st_size != matches[0]['bytes'] or digest != matches[0]['sha256']:
                raise ValueError(f'Web catalog size or SHA-256 differs for {relative}')

    start = '<!-- game-index:start -->'
    end = '<!-- game-index:end -->'
    for name, locale in (('README.md', 'zh'), ('README.en.md', 'en')):
        readme = (ROOT / name).read_text(encoding='utf-8')
        if readme.count(start) != 1 or readme.count(end) != 1 or readme.index(start) > readme.index(end):
            raise ValueError(f'{name}: expected one game gallery between its markers')
        gallery = readme.partition(start)[2].partition(end)[0].strip()
        if gallery != game_index(catalog, locale).strip():
            raise ValueError(f'{name}: game gallery differs from game-library/web/catalog.json; '
                             'regenerate it with tools/update-resource-index.py')
    return len(catalog['games'])


def main():
    verify_apk_catalog()
    count = verify_web_gallery()
    print(f'Verified {apk_identity.cache_info().currsize} distinct repository APKs '
          f'and {count} web game cards in each README.')


if __name__ == '__main__':
    main()
