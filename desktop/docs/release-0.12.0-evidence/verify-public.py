#!/usr/bin/env python3
"""Verify publicly downloaded PlayLink release bytes and the actual APK signature.

No network requests occur on import or --help. All HTTP requests omit Authorization.
Run only after the release and its unified publishing workflow have completed.
Both Android variants must pass official aapt and apksigner checks locally.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request


ROOT = Path(__file__).resolve().parent
REPOSITORY_ROOT = ROOT.parents[2]
ANDROID_TARGETS = {
    'phone': {'package': 'com.ecojust.playlink.mobile', 'suffix': 'android',
              'receipt': 'android-build-info.json'},
    'tv': {'package': 'com.ecojust.playlink.tv', 'suffix': 'android-tv',
           'receipt': 'android-tv-build-info.json'},
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    value = {}
    for key, item in pairs:
        require(key not in value, f'Duplicate JSON field: {key}')
        value[key] = item
    return value


class HttpsRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        require(urllib.parse.urlsplit(new_url).scheme == 'https', 'Refusing a non-HTTPS redirect')
        return super().redirect_request(request, response, code, message, headers, new_url)


OPENER = urllib.request.build_opener(HttpsRedirects())


def public_get(url):
    require(urllib.parse.urlsplit(url).scheme == 'https', 'Only HTTPS downloads are allowed')
    # urllib does not load .netrc credentials; no GH_TOKEN or credential helper is used.
    request = urllib.request.Request(url, headers={'User-Agent': 'PlayLink-public-release-verifier',
                                                 'Accept': 'application/vnd.github+json' if 'api.github.com/' in url else '*/*'})
    require(not request.has_header('Authorization'), 'Authenticated download is forbidden')
    return OPENER.open(request, timeout=120)


def read_public_json(url):
    with public_get(url) as response:
        require(response.status == 200, f'Unexpected HTTP status for {url}')
        data = response.read(10_000_001)
    require(len(data) <= 10_000_000, 'Unexpectedly large API response')
    return json.loads(data, object_pairs_hook=unique_object)


def checksum(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def expected_names(version):
    prefix = f'PlayLink-{version}-'
    return {prefix + name for name in ('windows-x64-setup.exe', 'windows-x64-portable.exe',
            'macos-arm64.dmg', 'macos-x64.dmg', 'linux-x64.deb', 'android.apk',
            'android-tv.apk')} | {target['receipt'] for target in ANDROID_TARGETS.values()} | {'SHA256SUMS.txt'}


def read_manifest(path):
    result = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})  ([A-Za-z0-9][A-Za-z0-9._-]*)', line)
        require(match is not None, f'Invalid checksum line: {line!r}')
        digest, name = match.groups()
        require(name not in result, f'Duplicate checksum entry: {name}')
        result[name] = digest
    return result


def verify_release_metadata(release, names, repo, tag):
    require(release.get('tag_name') == tag, 'Unexpected release tag')
    require(release.get('draft') is False and release.get('prerelease') is False,
            'Release is not a public stable release')
    require(bool(release.get('published_at')), 'Release has no publication time')
    assets = release.get('assets', [])
    require(len(assets) == len(names) and {asset.get('name') for asset in assets} == names,
            'Unexpected, duplicate or missing public release assets')
    for asset in assets:
        name = asset['name']
        require(asset.get('state') == 'uploaded', f'Asset is not uploaded: {name}')
        require(type(asset.get('size')) is int and asset['size'] > 0, f'Invalid asset size: {name}')
        require(re.fullmatch(r'sha256:[0-9a-f]{64}', asset.get('digest') or ''),
                f'Missing or invalid GitHub SHA256 digest: {name}')
        expected_url = f'https://github.com/{repo}/releases/download/{tag}/{name}'
        require(asset.get('browser_download_url') == expected_url, f'Unexpected download URL: {name}')
    return {asset['name']: asset for asset in assets}


def download_asset(asset, directory):
    name = asset['name']
    target = directory / name
    require(not target.is_symlink(), f'Refusing to replace a symlink: {name}')
    digest = hashlib.sha256()
    size = 0
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(prefix='.download-', dir=directory, delete=False) as stream:
            temporary = Path(stream.name)
            with public_get(asset['browser_download_url']) as response:
                require(response.status == 200, f'Public download failed: {name}')
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    size += len(chunk)
                    require(size <= asset['size'], f'Download exceeds advertised size: {name}')
                    digest.update(chunk)
                    stream.write(chunk)
        actual = digest.hexdigest()
        require(size == asset['size'], f'Public download size mismatch: {name}')
        require('sha256:' + actual == asset['digest'], f'GitHub digest mismatch: {name}')
        os.replace(temporary, target)
        return {'name': name, 'url': asset['browser_download_url'], 'bytes': size,
                'sha256': actual, 'githubAssetDigest': asset['digest']}
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def run_checked(command):
    result = subprocess.run([str(item) for item in command], capture_output=True, text=True)
    require(result.returncode == 0, f'Verification command failed ({result.returncode}): {command[0]}\n{result.stderr}\n{result.stdout}')
    return result


def verify_apk_signature(apk, certificate, build_tools):
    result = run_checked([build_tools / 'apksigner', 'verify', '--verbose', '--print-certs', apk])
    certificates = re.findall(r'Signer #\d+ certificate SHA-256 digest: ([0-9a-fA-F]{64})', result.stdout)
    require([item.lower() for item in certificates] == [certificate],
            f'APK must have exactly the pinned signer: {apk.name}')
    schemes = re.findall(r'Verified using (v[0-9.]+) scheme[^\n]*: true', result.stdout)
    require(any(scheme in ('v2', 'v3', 'v3.1') for scheme in schemes),
            f'APK lacks a verified modern signing scheme: {apk.name}')
    return {'verified': True, 'signerCount': 1, 'certificateSha256': certificate,
            'verifiedSchemes': schemes,
            'verificationSource': 'Android Build Tools apksigner (actual downloaded APK)',
            'stdout': result.stdout.strip(), 'stderr': result.stderr.strip()}


def verify_receipt(receipt, target, version, version_code, certificate, downloaded, tag_commit):
    require(isinstance(receipt, dict), 'Android receipt must be an object')
    expected = {'packageName': target['package'], 'versionName': version, 'versionCode': version_code,
                'certificateSha256': certificate, 'bytes': downloaded['bytes'],
                'sha256': downloaded['sha256'], 'sourceSha': tag_commit}
    for key, value in expected.items():
        require(type(receipt.get(key)) is type(value) and receipt[key] == value,
                f'{target["receipt"]}: {key} mismatch')
    return expected


def verify_badging(badging, package, version, version_code, television=False):
    identity = re.search(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'",
                         badging, re.MULTILINE)
    require(identity is not None, 'Cannot read actual APK identity')
    require(identity.groups() == (package, str(version_code), version), 'Actual APK identity mismatch')
    evidence = {'readFromDownloadedApk': True, 'source': 'Android Build Tools aapt',
                'badgingPackageLine': identity.group(0)}
    if television:
        leanback = re.search(r"^leanback-launchable-activity: name='([^']+)'[^\n]*", badging, re.MULTILINE)
        require(leanback is not None, 'TV APK has no launchable Leanback activity')
        required = set(re.findall(r"^[ \t]*uses-feature: name='([^']+)'", badging, re.MULTILINE))
        optional = set(re.findall(r"^[ \t]*uses-feature-not-required: name='([^']+)'", badging, re.MULTILINE))
        implied = set(re.findall(r"^[ \t]*uses-implied-feature: name='([^']+)'", badging, re.MULTILINE))
        require('android.software.leanback' in required, 'TV APK must require Leanback')
        require('android.hardware.touchscreen' in optional, 'TV APK must declare touchscreen optional')
        require(not any(name.startswith('android.hardware.touchscreen') for name in required | implied),
                'TV APK requires a touchscreen, explicitly or implicitly')
        evidence['television'] = {'leanbackLaunchableActivity': leanback.group(1),
                                  'leanbackRequired': True, 'touchscreenRequired': False,
                                  'badgingLeanbackLine': leanback.group(0),
                                  'requiredFeatures': sorted(required), 'optionalFeatures': sorted(optional)}
    return evidence


def verify_tv_manifest(xmltree):
    # aapt's decoded binary manifest exposes resource references and typed booleans.
    # Keep element nesting so an unrelated banner/category cannot satisfy a check.
    roots, stack = [], []
    for line in xmltree.splitlines():
        element = re.fullmatch(r'(\s*)E: ([\w-]+)(?: \(.*\))?', line)
        if element:
            indent, name = len(element.group(1)), element.group(2)
            while stack and stack[-1][0] >= indent:
                stack.pop()
            node = {'name': name, 'attributes': {}, 'children': []}
            (stack[-1][1]['children'] if stack else roots).append(node)
            stack.append((indent, node))
            continue
        attribute = re.fullmatch(r'\s*A: ([\w:]+)(?:\(0x[0-9a-fA-F]+\))?=(.*)', line)
        if attribute and stack:
            key, raw = attribute.groups()
            quoted = re.match(r'"([^"\n]*)"', raw)
            stack[-1][1]['attributes'][key] = quoted.group(1) if quoted else raw
    manifests = [node for node in roots if node['name'] == 'manifest']
    require(len(manifests) == 1, 'Cannot decode the actual TV AndroidManifest.xml')
    applications = [node for node in manifests[0]['children'] if node['name'] == 'application']
    require(len(applications) == 1, 'TV manifest must contain one application')
    application = applications[0]
    banner = application['attributes'].get('android:banner', '')
    require(re.fullmatch(r'@0x[0-9a-fA-F]+', banner) is not None and int(banner[3:], 16) != 0,
            'TV application lacks a banner resource')
    launchers = []
    for activity in application['children']:
        if activity['name'] not in ('activity', 'activity-alias'):
            continue
        for intent in activity['children']:
            if intent['name'] != 'intent-filter':
                continue
            actions = {child['attributes'].get('android:name') for child in intent['children']
                       if child['name'] == 'action'}
            categories = {child['attributes'].get('android:name') for child in intent['children']
                          if child['name'] == 'category'}
            require('android.intent.category.HOME' not in categories, 'TV client must not replace the home launcher')
            if 'android.intent.category.LEANBACK_LAUNCHER' in categories:
                require('android.intent.action.MAIN' in actions, 'Leanback entry must have MAIN action')
                require(activity['attributes'].get('android:exported') == '(type 0x12)0xffffffff',
                        'Leanback launcher activity must be exported')
                launchers.append(activity['attributes'].get('android:name'))
    require(len(launchers) == 1 and bool(launchers[0]), 'Expected one exported Leanback MAIN entry')
    return {'readFromDownloadedApk': True, 'source': 'Android Build Tools aapt dump xmltree',
            'bannerResource': banner, 'mainLeanbackActivity': launchers[0], 'homeCategoryPresent': False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--expected-tag-commit', required=True)
    parser.add_argument('--workflow', required=True, help='Successful unified GitHub Actions run URL')
    parser.add_argument('--build-tools', type=Path,
                        default=Path('/workspace/scratch/playlink-release-0.12.0-tools/android-14'),
                        help='Directory containing aapt and apksigner (defaults to prepared official Build Tools)')
    parser.add_argument('--repo', default='ecojust/PlayLink')
    parser.add_argument('--tag', default='desktop-v0.12.0')
    parser.add_argument('--download-dir', type=Path, default=ROOT / 'public-assets')
    parser.add_argument('--output', type=Path, default=ROOT / 'public-downloads.json')
    parser.add_argument('--certificate-file', type=Path,
                        default=REPOSITORY_ROOT / 'tools/playlink-release-certificate-v2.sha256')
    args = parser.parse_args()
    require(re.fullmatch(r'[0-9a-f]{40}', args.expected_tag_commit), 'Expected commit must be 40 lowercase hex characters')
    require(re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', args.repo), 'Invalid repository')
    match = re.fullmatch(r'desktop-v((0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*))', args.tag)
    require(match is not None, 'Invalid stable release tag')
    version = match.group(1)
    major, minor, patch = map(int, version.split('.'))
    version_code = major * 1_000_000 + minor * 1_000 + patch
    require(minor < 1000 and patch < 1000 and 0 < version_code <= 2_100_000_000, 'Invalid Android version code')
    certificate = args.certificate_file.read_text(encoding='utf-8').strip()
    require(re.fullmatch(r'[0-9a-f]{64}', certificate), 'Invalid certificate pin')
    run_match = re.fullmatch(r'https://github\.com/' + re.escape(args.repo) + r'/actions/runs/([0-9]+)', args.workflow)
    require(run_match is not None, 'Workflow must be a run URL in the same repository')
    require(all((args.build_tools / name).is_file() for name in ('aapt', 'apksigner')),
            'Provided official Build Tools directory must contain aapt and apksigner')

    api = f'https://api.github.com/repos/{args.repo}'
    names = expected_names(version)
    release = read_public_json(f'{api}/releases/tags/{args.tag}')
    assets = verify_release_metadata(release, names, args.repo, args.tag)
    tag_commit = read_public_json(f'{api}/commits/{args.tag}')['sha']
    require(tag_commit == args.expected_tag_commit, 'Release tag points to an unexpected commit')
    latest = read_public_json(f'{api}/releases/latest')
    require(latest.get('tag_name') == args.tag and latest.get('id') == release.get('id'), 'Release is not Latest')
    run_id = run_match.group(1)
    workflow = read_public_json(f'{api}/actions/runs/{run_id}')
    require(workflow.get('status') == 'completed' and workflow.get('conclusion') == 'success',
            'Unified workflow has not completed successfully; retry after it finishes')
    require(workflow.get('head_sha') == tag_commit, 'Workflow source does not match the release tag')
    require(workflow.get('path', '').split('@')[0] == '.github/workflows/desktop.yml',
            'Expected the unified client release workflow')
    jobs_response = read_public_json(f'{api}/actions/runs/{run_id}/jobs?per_page=100')
    jobs = jobs_response.get('jobs', [])
    require(jobs_response.get('total_count') == len(jobs), 'Incomplete workflow job evidence')
    publish_jobs = [job for job in jobs if job.get('name') == 'Publish complete client release']
    sign_jobs = [job for job in jobs if job.get('name', '').startswith('Android phone /')
                 and job.get('name', '').endswith('/ sign')]
    require(len(publish_jobs) == 1 and len(sign_jobs) == 1, 'Missing publish or Android signing job evidence')
    require(all(job.get('conclusion') == 'success' for job in publish_jobs + sign_jobs),
            'Publishing or Android signing job did not succeed')

    # All publication/source checks above must pass before the public asset download loop.
    directory = args.download_dir
    require(not directory.is_symlink(), 'Download directory cannot be a symlink')
    directory.mkdir(parents=True, exist_ok=True)
    require(all(path.is_file() and not path.is_symlink() and path.name in names for path in directory.iterdir()),
            'Download directory contains unexpected files')
    downloaded = {}
    for name in sorted(names):
        downloaded[name] = download_asset(assets[name], directory)
        print(f'Public GET verified: {name} ({downloaded[name]["bytes"]} bytes)', flush=True)
    require({path.name for path in directory.iterdir()} == names, 'Unexpected downloaded file set')
    manifest = read_manifest(directory / 'SHA256SUMS.txt')
    require(set(manifest) == names - {'SHA256SUMS.txt'}, 'Combined manifest must contain exactly nine unique payloads')
    require(all(manifest[name] == downloaded[name]['sha256'] for name in manifest), 'Combined checksum manifest mismatch')
    android = {}
    for variant, target in ANDROID_TARGETS.items():
        receipt = json.loads((directory / target['receipt']).read_text(encoding='utf-8'),
                             object_pairs_hook=unique_object)
        apk_name = f'PlayLink-{version}-{target["suffix"]}.apk'
        apk = directory / apk_name
        expected_identity = verify_receipt(receipt, target, version, version_code,
                                           certificate, downloaded[apk_name], tag_commit)
        signature = verify_apk_signature(apk, certificate, args.build_tools)
        badging = run_checked([args.build_tools / 'aapt', 'dump', 'badging', apk]).stdout
        identity_evidence = verify_badging(badging, target['package'], version, version_code,
                                           television=variant == 'tv')
        if variant == 'tv':
            xmltree = run_checked([args.build_tools / 'aapt', 'dump', 'xmltree',
                                   apk, 'AndroidManifest.xml']).stdout
            identity_evidence['manifest'] = verify_tv_manifest(xmltree)
            require(identity_evidence['manifest']['mainLeanbackActivity'] ==
                    identity_evidence['television']['leanbackLaunchableActivity'],
                    'TV badging and manifest launcher activities differ')
        android[variant] = {
            'buildInfo': dict(downloaded[target['receipt']], receipt=receipt),
            'identity': dict(expected_identity, evidence=identity_evidence),
            'signature': signature, 'signingJobUrl': sign_jobs[0]['html_url']}

    # Guard against a moved tag or swapped release assets during verification.
    require(read_public_json(f'{api}/commits/{args.tag}')['sha'] == tag_commit, 'Release tag moved during verification')
    final_release = read_public_json(f'{api}/releases/tags/{args.tag}')
    final_assets = verify_release_metadata(final_release, names, args.repo, args.tag)
    require(final_release.get('id') == release.get('id'), 'Release was replaced during verification')
    for name in names:
        require(all(final_assets[name].get(key) == assets[name].get(key) for key in ('id', 'size', 'digest', 'browser_download_url')),
                f'Release asset changed during verification: {name}')

    payload_names = names - {'SHA256SUMS.txt'} - {target['receipt'] for target in ANDROID_TARGETS.values()}
    report = {
        'checkedAtUtc': datetime.now(timezone.utc).isoformat(), 'releaseUrl': release['html_url'],
        'tag': args.tag, 'latestTag': latest['tag_name'], 'publishedAt': release['published_at'],
        'tagCommit': tag_commit, 'workflowUrl': args.workflow, 'workflowRunId': int(run_id),
        'workflowConclusion': workflow['conclusion'], 'requestAuthentication': 'No Authorization header; anonymous HTTPS GET',
        'assetCount': len(names), 'manifestEntryCount': len(manifest), 'allChecksPassed': True,
        'manifest': downloaded['SHA256SUMS.txt'],
        'packages': [downloaded[name] for name in sorted(payload_names)],
        'totalPackageBytes': sum(downloaded[name]['bytes'] for name in payload_names),
        'android': android, 'sharedAndroidCertificateSha256': certificate,
        'runtimeTesting': {'physicalPhoneTested': False, 'physicalTvTested': False,
                           'desktopInstallersExecutedInThisCheck': False,
                           'note': 'This check verifies public distribution and APK identity/signature; runtime results remain in the linked build and validation jobs.'}}
    require(not args.output.is_symlink(), 'Report output cannot be a symlink')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'All public release checks passed. Evidence: {args.output}', flush=True)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'Public release verification FAILED: {error}', file=sys.stderr)
        raise SystemExit(1)
