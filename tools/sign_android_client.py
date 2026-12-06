#!/usr/bin/env python3
"""Sign a phone or TV client using the pinned existing PlayLink release certificate."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

from client_release import ANDROID_PACKAGE, ANDROID_TV_PACKAGE, require, sha256, version_code

PACKAGES = {'android': ANDROID_PACKAGE, 'android-tv': ANDROID_TV_PACKAGE}


def validate_badging(badging, variant, version):
    package = re.search(r"package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'", badging)
    require(package is not None and package.group(1) == PACKAGES[variant], 'Unexpected application ID')
    require(package.group(3) == version, 'Android version differs from desktop release version')
    require(int(package.group(2)) == version_code(version), 'Android versionCode differs from shared version mapping')
    if variant == 'android-tv':
        require('leanback-launchable-activity:' in badging, 'TV APK must expose a Leanback launcher activity')
        require("uses-feature: name='android.hardware.touchscreen'" not in badging,
                'TV APK must not require a touchscreen')
    return package.group(1)


def sign_client(source, output, variant, version, source_sha, release_tag, build_tools, certificate_file):
    source, output, build_tools = Path(source), Path(output), Path(build_tools)
    require(source.is_file() and not source.is_symlink(), 'Invalid unsigned APK')
    require(release_tag == f'desktop-v{version}', 'Release tag does not match shared version')
    require(re.fullmatch(r'[0-9a-f]{40}', source_sha), 'Invalid source revision')
    expected = Path(certificate_file).read_text().strip().lower()
    require(re.fullmatch(r'[0-9a-f]{64}', expected), 'Invalid release certificate pin')
    badging = subprocess.check_output([str(build_tools / 'aapt'), 'dump', 'badging', str(source)], text=True)
    package_name = validate_badging(badging, variant, version)
    require(os.environ.get('PLAYLINK_KEYSTORE_BASE64') and os.environ.get('PLAYLINK_KEYSTORE_PASSWORD'),
            'Existing release signing secrets are required')
    require(not output.exists(), 'Signing output must not already exist')
    output.mkdir(parents=True)
    target = output / f'playlink-{variant}-{version}.apk'
    with tempfile.TemporaryDirectory() as temporary:
        key = Path(temporary) / 'release.jks'
        key.write_bytes(base64.b64decode(os.environ['PLAYLINK_KEYSTORE_BASE64'], validate=True))
        key.chmod(0o600)
        certificate = subprocess.check_output(['keytool', '-exportcert', '-alias', 'puretv', '-keystore', str(key),
                                               '-storepass:env', 'PLAYLINK_KEYSTORE_PASSWORD'])
        require(hashlib.sha256(certificate).hexdigest() == expected, 'Unexpected release key')
        aligned = Path(temporary) / 'aligned.apk'
        subprocess.run([str(build_tools / 'zipalign'), '-p', '-f', '4', str(source), str(aligned)], check=True)
        subprocess.run([str(build_tools / 'apksigner'), 'sign', '--min-sdk-version', '26', '--ks', str(key),
                        '--ks-key-alias', 'puretv', '--ks-pass', 'env:PLAYLINK_KEYSTORE_PASSWORD',
                        '--key-pass', 'env:PLAYLINK_KEYSTORE_PASSWORD', '--v4-signing-enabled', 'false',
                        '--out', str(target), str(aligned)], check=True)
    verified = subprocess.check_output([str(build_tools / 'apksigner'), 'verify', '--verbose', '--print-certs',
                                        str(target)], text=True)
    actual = re.search(r'Signer #1 certificate SHA-256 digest: ([0-9a-f]+)', verified)
    require(actual is not None and actual.group(1) == expected, 'Signed certificate mismatch')
    subprocess.run([str(build_tools / 'zipalign'), '-c', '-p', '4', str(target)], check=True)
    signed_badging = subprocess.check_output([str(build_tools / 'aapt'), 'dump', 'badging', str(target)], text=True)
    validate_badging(signed_badging, variant, version)
    digest = sha256(target)
    (output / 'SHA256SUMS.txt').write_text(f'{digest}  {target.name}\n')
    receipt = {'sourceSha': source_sha, 'packageName': package_name, 'versionCode': version_code(version),
               'versionName': version, 'certificateSha256': expected, 'sha256': digest,
               'bytes': target.stat().st_size,
               ('physicalTvTested' if variant == 'android-tv' else 'physicalPhoneTested'): False}
    (output / 'build-info.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print(f'Verified {target.name}: {digest}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ('source', 'output', 'source-sha', 'release-tag', 'build-tools', 'certificate-file'):
        parser.add_argument('--' + flag, required=True)
    parser.add_argument('--variant', choices=PACKAGES, required=True)
    parser.add_argument('--desktop-package', required=True)
    args = parser.parse_args()
    version = json.loads(Path(args.desktop_package).read_text())['version']
    sign_client(args.source, args.output, args.variant, version, args.source_sha, args.release_tag,
                args.build_tools, args.certificate_file)


if __name__ == '__main__':
    main()
