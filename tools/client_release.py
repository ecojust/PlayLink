#!/usr/bin/env python3
"""Verify and assemble one PlayLink release containing desktop and Android clients."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile


PLATFORMS = ('windows-x64', 'macos-arm64', 'macos-x64', 'linux-x64')
ANDROID_PACKAGE = 'com.ecojust.playlink.mobile'
ANDROID_TV_PACKAGE = 'com.ecojust.playlink.tv'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha256(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def version_code(version):
    require(re.fullmatch(r'(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)', version),
            'Version must be a canonical major.minor.patch number')
    major, minor, patch = map(int, version.split('.'))
    require(minor < 1000 and patch < 1000, 'Minor and patch versions must be below 1000')
    code = major * 1_000_000 + minor * 1_000 + patch
    require(0 < code <= 2_100_000_000, 'Version code exceeds Android limits')
    return code


def desktop_names(version):
    prefix = f'PlayLink-{version}-'
    return {
        'windows-x64': {prefix + 'windows-x64-setup.exe', prefix + 'windows-x64-portable.exe'},
        'macos-arm64': {prefix + 'macos-arm64.dmg'},
        'macos-x64': {prefix + 'macos-x64.dmg'},
        'linux-x64': {prefix + 'linux-x64.deb'},
    }


def inventory(directory, allowed_directories=()):
    """Inventory regular nonempty files, rejecting links, nesting and duplicate basenames."""
    directory = Path(directory)
    require(directory.is_dir() and not directory.is_symlink(), f'Invalid artifact directory: {directory}')
    files = {}

    def visit(folder, allow_children):
        entries = list(folder.iterdir())
        require(entries, f'Empty artifact directory: {folder}')
        for path in entries:
            require(not path.is_symlink(), f'Symlink artifact is forbidden: {path}')
            if path.is_dir():
                require(allow_children and path.name in allowed_directories,
                        f'Unexpected artifact directory: {path}')
                visit(path, False)
                continue
            require(path.is_file() and path.stat().st_size > 0, f'Missing or empty regular artifact: {path}')
            require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', path.name), f'Invalid artifact filename: {path.name}')
            require(path.name not in files, f'Duplicate artifact filename: {path.name}')
            files[path.name] = path

    visit(directory, bool(allowed_directories))
    return files


def read_manifest(path):
    entries = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})  ([A-Za-z0-9][A-Za-z0-9._-]*)', line)
        require(match is not None, f'Invalid checksum line in {path.name}: {line!r}')
        digest, name = match.groups()
        require(name not in entries, f'Duplicate checksum entry: {name}')
        entries[name] = digest
    require(entries, f'Empty checksum manifest: {path.name}')
    return entries


def verify_manifest(manifest, names, files):
    entries = read_manifest(manifest)
    require(set(entries) == names, f'Unexpected or missing checksums in {manifest.name}')
    for name, expected in entries.items():
        require(name in files and sha256(files[name]) == expected, f'Checksum mismatch: {name}')
    return entries


def unique_json_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f'Duplicate receipt field: {key}')
        result[key] = value
    return result


def verify_android(directory, variant, package_name, version, code, source_sha,
                   build_tools, expected_certificate, apk_reader):
    android = inventory(directory)
    original_apk = f'playlink-{variant}-{version}.apk'
    require(set(android) == {original_apk, 'build-info.json', 'SHA256SUMS.txt'},
            'Unexpected or missing Android artifacts')
    android_hashes = verify_manifest(android['SHA256SUMS.txt'], {original_apk}, android)
    receipt = json.loads(android['build-info.json'].read_text(encoding='utf-8'),
                         object_pairs_hook=unique_json_object)
    require(isinstance(receipt, dict), 'Android build receipt must be an object')
    require(receipt.get('sourceSha') == source_sha, 'Android source SHA mismatch')
    identity = apk_reader(android[original_apk], Path(build_tools))
    expected = {
        'packageName': package_name,
        'versionName': version,
        'versionCode': code,
        'certificateSha256': expected_certificate,
        'bytes': android[original_apk].stat().st_size,
        'sha256': android_hashes[original_apk],
    }
    for field, value in expected.items():
        require(type(identity.get(field)) is type(value) and identity[field] == value,
                f'Android APK {field} mismatch')
        require(type(receipt.get(field)) is type(value) and receipt[field] == value,
                f'Android receipt {field} mismatch')

    return android, original_apk, android_hashes


def prepare_release(desktop_dir, android_dir, android_tv_dir, output, version, source_sha,
                    build_tools, certificate_file, apk_reader=None):
    """Validate all artifacts before atomically assembling a new, exact release directory."""
    code = version_code(version)
    require(re.fullmatch(r'[0-9a-f]{40}', source_sha), 'Source SHA must be a complete lowercase Git commit SHA')
    certificate_file = Path(certificate_file)
    require(certificate_file.is_file() and not certificate_file.is_symlink(), 'Invalid certificate pin file')
    expected_certificate = certificate_file.read_text(encoding='utf-8').strip()
    require(re.fullmatch(r'[0-9a-f]{64}', expected_certificate), 'Invalid signing certificate pin')

    platforms = desktop_names(version)
    desktop = inventory(desktop_dir, set(PLATFORMS) | {f'playlink-{name}' for name in PLATFORMS})
    desktop_binaries = set().union(*platforms.values())
    manifests = {f'SHA256SUMS-{platform}.txt' for platform in PLATFORMS}
    require(set(desktop) == desktop_binaries | manifests, 'Unexpected or missing desktop artifacts')
    verified = {}
    for platform, names in platforms.items():
        verified.update(verify_manifest(desktop[f'SHA256SUMS-{platform}.txt'], names, desktop))

    if apk_reader is None:
        from resource_catalog import apk_info
        apk_reader = apk_info
    android_clients = []
    for directory, variant, package in (
            (android_dir, 'android', ANDROID_PACKAGE),
            (android_tv_dir, 'android-tv', ANDROID_TV_PACKAGE)):
        android, original_apk, hashes = verify_android(
            directory, variant, package, version, code, source_sha,
            build_tools, expected_certificate, apk_reader)
        android_clients.append((variant, android, original_apk, hashes))

    output = Path(output)
    require(not output.is_symlink(), 'Output directory must not be a symlink')
    require(not output.exists() or output.is_dir() and not any(output.iterdir()),
            'Output directory must be absent or empty')
    sources = {name: desktop[name] for name in desktop_binaries}
    for variant, android, original_apk, hashes in android_clients:
        public_apk = f'PlayLink-{version}-{variant}.apk'
        public_receipt = f'{variant}-build-info.json'
        sources[public_apk] = android[original_apk]
        sources[public_receipt] = android['build-info.json']
        verified[public_apk] = hashes[original_apk]
        verified[public_receipt] = sha256(android['build-info.json'])

    output.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix=f'.{output.name}-', dir=output.parent))
    try:
        for name, source in sources.items():
            target = staging / name
            shutil.copyfile(source, target)
            require(sha256(target) == verified[name], f'Artifact changed during assembly: {name}')
        (staging / 'SHA256SUMS.txt').write_text(
            ''.join(f'{verified[name]}  {name}\n' for name in sorted(verified)), encoding='utf-8')
        os.replace(staging, output)
    finally:
        if staging.exists():
            shutil.rmtree(staging)
    return verified


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ('desktop-dir', 'android-dir', 'android-tv-dir', 'output', 'version', 'source-sha',
                     'build-tools', 'certificate-file'):
        parser.add_argument('--' + argument, required=True)
    args = parser.parse_args()
    verified = prepare_release(args.desktop_dir, args.android_dir, args.android_tv_dir, args.output, args.version,
                               args.source_sha, args.build_tools, args.certificate_file)
    print(f'Verified {len(verified)} release assets for PlayLink {args.version} at {args.source_sha}')
    for name in sorted(verified):
        print(f'{verified[name]}  {name}')


if __name__ == '__main__':
    main()
