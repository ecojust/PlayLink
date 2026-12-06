"""Record when a PlayLink game package was assembled, bound to its asset receipts.

This is the build time of the distributed PlayLink web package, not an upstream
compiler date, a download time, or the client's clock. Existing packages without
metadata receive the time of their first metadata/package assembly. Unchanged
packages retain a matching record. Git dates and filesystem mtimes are never used.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
from tempfile import NamedTemporaryFile


BUILD_INFO = 'build-info.json'
_ID = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*\Z')
_SHA256 = re.compile(r'[a-f0-9]{64}\Z')
_UTC = re.compile(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ\Z')


def valid_time(value):
    if not isinstance(value, str) or not _UTC.fullmatch(value):
        return False
    try:
        datetime.strptime(value, '%Y-%m-%dT%H:%M:%SZ')
        return True
    except ValueError:
        return False


def utc_now():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def read_info(path):
    try:
        value = json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if (not isinstance(value, dict) or type(value.get('schemaVersion')) is not int
            or value['schemaVersion'] != 1 or not _ID.fullmatch(str(value.get('gameId', '')))
            or not valid_time(value.get('builtAt'))
            or not _SHA256.fullmatch(str(value.get('assetsSha256', '')))):
        return None
    return {key: value[key] for key in ('schemaVersion', 'gameId', 'builtAt', 'assetsSha256')}


def asset_receipt(root, path):
    if not path.resolve().is_relative_to(root.resolve()):
        raise ValueError(f'Asset escapes package directory: {path}')
    data = path.read_bytes()
    if data.startswith(b'version https://git-lfs.github.com/spec/'):
        raise ValueError(f'Fetch the game payload with git lfs pull: {path}')
    return {'path': path.relative_to(root).as_posix(), 'bytes': len(data),
            'sha256': hashlib.sha256(data).hexdigest()}


def normalized_assets(assets):
    result, seen = [], set()
    for asset in assets:
        name = asset.get('path', '')
        if not isinstance(name, str):
            raise ValueError('Invalid asset path')
        parts = PurePosixPath(name).parts
        if (not name or '\\' in name
                or name.startswith('/') or any(part in ('.', '..') for part in parts)
                or PurePosixPath(name).as_posix() != name or name.casefold() in seen
                or type(asset.get('bytes')) is not int or asset['bytes'] < 0
                or not _SHA256.fullmatch(str(asset.get('sha256', '')))):
            raise ValueError(f'Invalid or duplicate asset receipt: {name}')
        seen.add(name.casefold())
        result.append({key: asset[key] for key in ('path', 'bytes', 'sha256')})
    return sorted(result, key=lambda item: item['path'])


def assets_sha256(game_id, files, shared):
    if not isinstance(game_id, str) or not _ID.fullmatch(game_id):
        raise ValueError('Invalid game ID')
    # Relative names keep a copied package stable across installation directories.
    # The record cannot hash itself; all other bytes, including shared runtime,
    # belong to the package's identity.
    files = normalized_assets([asset for asset in files if asset['path'] != BUILD_INFO])
    value = {'gameId': game_id, 'files': files, 'shared': normalized_assets(shared)}
    data = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode('utf-8')
    return hashlib.sha256(data).hexdigest()


def write_json(path, value):
    data = json.dumps(value, ensure_ascii=False, indent=2) + '\n'
    with NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False) as temporary:
        temporary.write(data)
        pending = Path(temporary.name)
    try:
        pending.replace(path)
    finally:
        pending.unlink(missing_ok=True)


def write_build_info(directory, game_id, files, shared, *, built_at=None, check=False):
    path = directory / BUILD_INFO
    fingerprint = assets_sha256(game_id, files, shared)
    previous = read_info(path)
    if previous and previous['gameId'] == game_id and previous['assetsSha256'] == fingerprint:
        return previous
    if check:
        raise ValueError(f'Missing or stale game build metadata: {path}')
    built_at = built_at or utc_now()
    if not valid_time(built_at):
        raise ValueError('Build time must be an actual UTC assembly time (YYYY-MM-DDTHH:MM:SSZ)')
    info = {'schemaVersion': 1, 'gameId': game_id, 'builtAt': built_at, 'assetsSha256': fingerprint}
    directory.mkdir(parents=True, exist_ok=True)
    write_json(path, info)
    return info


def stage_build_info(web, game_ids, *, built_at=None, declared_files=None):
    """Stamp actual final staged files after all adapters/covers/entries are written."""
    built_at = built_at or utc_now()
    shared = [asset_receipt(web, path) for path in sorted(web.iterdir())
              if path.is_file() and path.name != 'catalog.json']
    result = {}
    for game_id in game_ids:
        directory = web / game_id
        files = [asset_receipt(directory, path) for path in sorted(directory.rglob('*'))
                 if path.is_file() and path != directory / BUILD_INFO]
        files += (declared_files or {}).get(game_id, [])
        result[game_id] = write_build_info(directory, game_id, files, shared, built_at=built_at)
    return result


def catalog_assets(game, shared):
    prefix = f"web/{game['id']}/"
    if any(not item['path'].startswith(prefix) for item in game['files']):
        raise ValueError(f"Asset outside game directory: {game['id']}")
    if any(not item['path'].startswith('web/') or '/' in item['path'][4:] for item in shared):
        raise ValueError('Invalid shared asset path')
    return ([{**item, 'path': item['path'][len(prefix):]} for item in game['files']],
            [{**item, 'path': item['path'][4:]} for item in shared])


def stamp_catalog(library, catalog, *, built_at=None, check=False):
    built_at = built_at or utc_now()
    for game in catalog['games']:
        files, shared = catalog_assets(game, catalog['shared'])
        directory = library / 'web' / game['id']
        info = write_build_info(directory, game['id'], files, shared, built_at=built_at, check=check)
        metadata = asset_receipt(library, directory / BUILD_INFO)
        expected = sorted([item for item in game['files'] if item['path'] != metadata['path']] + [metadata],
                          key=lambda item: item['path'])
        if check and (game.get('builtAt') != info['builtAt'] or game['files'] != expected):
            raise ValueError(f"Catalog build metadata differs: {game['id']}")
        game['builtAt'] = info['builtAt']
        game['files'] = expected
    return catalog


def verify_catalog_inputs(library, catalog, catalog_path):
    """Validate sparse inputs without downloading payloads or inventing rebuilds.

    Missing bytes must retain their exact receipt from the committed catalog.
    Locally available Git blobs are also hashed. Absent historical/external blobs
    are explicitly reported as inherited receipts, not newly rebuilt payloads.
    """
    assets = normalized_assets(catalog['shared'] + [a for g in catalog['games'] for a in g['files']
                                                   if a['path'] != f"web/{g['id']}/{BUILD_INFO}"])
    missing, present = [], 0

    def verify(asset, data):
        if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
            raise ValueError(f"Stale asset receipt; refresh catalog before stamping: {asset['path']}")

    for asset in assets:
        file = library / asset['path']
        if not file.resolve().is_relative_to(library.resolve()):
            raise ValueError(f"Asset escapes library: {asset['path']}")
        if file.is_file():
            verify(asset, file.read_bytes())
            present += 1
        else:
            missing.append(asset)
    if not missing:
        return {'materialized': present, 'gitBlobs': 0, 'inheritedReceipts': 0}
    env = {**os.environ, 'GIT_NO_LAZY_FETCH': '1', 'GIT_TERMINAL_PROMPT': '0'}
    try:
        repo = Path(subprocess.check_output(['git', '-C', str(library), 'rev-parse', '--show-toplevel'],
                                           env=env, stderr=subprocess.DEVNULL, text=True).strip())
        relative_catalog = catalog_path.resolve().relative_to(repo).as_posix()
        baseline = json.loads(subprocess.check_output(['git', '-C', str(repo), 'show', f'HEAD:{relative_catalog}'],
                                                     env=env, stderr=subprocess.DEVNULL))
    except (subprocess.CalledProcessError, ValueError) as error:
        raise ValueError('Sparse assembly needs the existing committed catalog as its receipt baseline') from error
    known = {a['path']: a for a in baseline['shared'] + [a for g in baseline['games'] for a in g['files']]}
    for asset in missing:
        if known.get(asset['path']) != asset:
            raise ValueError(f"Missing payload has no unchanged published receipt: {asset['path']}")
    prefix = library.resolve().relative_to(repo).as_posix() + '/'
    tree = subprocess.check_output(['git', '-C', str(repo), 'ls-tree', '-r', '-z', 'HEAD', '--', prefix], env=env)
    index = subprocess.check_output(['git', '-C', str(repo), 'ls-files', '-v', '-z', '--', prefix], env=env)
    sparse_paths = {row[2:].decode('utf-8') for row in index.split(b'\0') if row[:1] in (b'S', b's')}
    objects = {}
    for line in tree.split(b'\0'):
        if line:
            metadata, name = line.split(b'\t', 1)
            objects[name.decode('utf-8')] = metadata.split()[2].decode('ascii')
    tracked = [(asset, objects[prefix + asset['path']]) for asset in missing if prefix + asset['path'] in objects]
    for asset, _ in tracked:
        if prefix + asset['path'] not in sparse_paths:
            raise ValueError(f"Missing tracked payload is not a sparse omission: {asset['path']}")
    request = ''.join(oid + '\n' for _, oid in tracked).encode('ascii')
    available = subprocess.check_output(['git', '-C', str(repo), 'cat-file', '--batch-check'], input=request, env=env).splitlines()
    count = 0
    with subprocess.Popen(['git', '-C', str(repo), 'cat-file', '--batch'], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, env=env) as process:
        for (asset, oid), header in zip(tracked, available):
            if header.endswith(b' missing'):
                continue
            process.stdin.write((oid + '\n').encode('ascii'))
            process.stdin.flush()
            size = int(process.stdout.readline().split()[-1])
            verify(asset, process.stdout.read(size))
            if process.stdout.read(1) != b'\n':
                raise ValueError('Invalid Git blob stream')
            count += 1
        process.stdin.close()
    return {'materialized': present, 'gitBlobs': count, 'inheritedReceipts': len(missing) - count}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--from-catalog', type=Path, required=True,
                        help='Stamp existing verified packages, including a sparse checkout; update this catalog')
    parser.add_argument('--check', action='store_true', help='Verify metadata and receipts without writing')
    args = parser.parse_args()
    path = args.from_catalog.resolve()
    library = path.parent.parent
    catalog = json.loads(path.read_text(encoding='utf-8'))
    if catalog.get('version') != 1:
        parser.error('Unsupported game catalog')
    stats = verify_catalog_inputs(library, catalog, path)
    stamp_catalog(library, catalog, check=args.check)
    if not args.check:
        write_json(path, catalog)
    print(f"Game build metadata: {len(catalog['games'])} packages; {json.dumps(stats, sort_keys=True)}")


if __name__ == '__main__':
    main()
