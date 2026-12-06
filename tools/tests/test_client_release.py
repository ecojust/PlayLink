"""A unified release must contain only verified desktop and signed Android artifacts."""
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import client_release


class ClientReleaseTest(unittest.TestCase):
    VERSION = '0.11.0'
    SOURCE = 'a' * 40
    CERTIFICATE = 'b' * 64

    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.desktop = self.root / 'desktop-artifacts'
        self.android = self.root / 'android-artifacts'
        self.tv = self.root / 'android-tv-artifacts'
        self.tv.mkdir()
        self.output = self.root / 'release'
        self.desktop.mkdir()
        self.android.mkdir()
        self.certificate = self.root / 'certificate.sha256'
        self.certificate.write_text(self.CERTIFICATE + '\n')
        for platform, names in client_release.desktop_names(self.VERSION).items():
            lines = []
            for name in sorted(names):
                binary = self.desktop / name
                binary.write_bytes(('verified bytes: ' + name).encode())
                lines.append(f'{client_release.sha256(binary)}  {name}\n')
            (self.desktop / f'SHA256SUMS-{platform}.txt').write_text(''.join(lines))
        self.apk = self.android / f'playlink-android-{self.VERSION}.apk'
        self.apk.write_bytes(b'fixture signed APK: metadata is injected for unit tests')
        self.identity = {'packageName': client_release.ANDROID_PACKAGE,
                         'versionName': self.VERSION, 'versionCode': 11000,
                         'certificateSha256': self.CERTIFICATE, 'bytes': self.apk.stat().st_size,
                         'sha256': client_release.sha256(self.apk)}
        self.receipt = dict(self.identity, sourceSha=self.SOURCE, physicalPhoneTested=False)
        self.save_receipt()
        (self.android / 'SHA256SUMS.txt').write_text(f'{self.identity["sha256"]}  {self.apk.name}\n')
        self.tv_apk = self.tv / f'playlink-android-tv-{self.VERSION}.apk'
        self.tv_apk.write_bytes(b'fixture signed TV APK: metadata is injected for unit tests')
        self.tv_identity = dict(self.identity, packageName=client_release.ANDROID_TV_PACKAGE,
                                bytes=self.tv_apk.stat().st_size, sha256=client_release.sha256(self.tv_apk))
        self.tv_receipt = dict(self.tv_identity, sourceSha=self.SOURCE, physicalTvTested=False)
        (self.tv / 'build-info.json').write_text(json.dumps(self.tv_receipt) + '\n')
        (self.tv / 'SHA256SUMS.txt').write_text(f'{self.tv_identity["sha256"]}  {self.tv_apk.name}\n')

    def save_receipt(self):
        (self.android / 'build-info.json').write_text(json.dumps(self.receipt, indent=2) + '\n')

    def prepare(self, **kwargs):
        options = dict(desktop_dir=self.desktop, android_dir=self.android, android_tv_dir=self.tv, output=self.output,
                       version=self.VERSION, source_sha=self.SOURCE, build_tools=self.root / 'build-tools',
                       certificate_file=self.certificate,
                       apk_reader=lambda path, tools: dict(self.tv_identity if path == self.tv_apk else self.identity))
        options.update(kwargs)
        return client_release.prepare_release(**options)

    def rejected(self, message):
        with self.assertRaisesRegex(ValueError, message):
            self.prepare()
        self.assertFalse(self.output.exists(), 'Invalid artifacts must not create a release directory')

    def test_assembles_both_clients_and_complete_combined_checksums(self):
        receipt_bytes = (self.android / 'build-info.json').read_bytes()
        verified = self.prepare()
        expected = set().union(*client_release.desktop_names(self.VERSION).values()) | {
            f'PlayLink-{self.VERSION}-android.apk', 'android-build-info.json',
            f'PlayLink-{self.VERSION}-android-tv.apk', 'android-tv-build-info.json'}
        self.assertEqual(set(verified), expected)
        self.assertEqual({path.name for path in self.output.iterdir()}, expected | {'SHA256SUMS.txt'})
        self.assertEqual((self.output / 'android-build-info.json').read_bytes(), receipt_bytes)
        self.assertEqual((self.output / f'PlayLink-{self.VERSION}-android.apk').read_bytes(), self.apk.read_bytes())
        sums = client_release.read_manifest(self.output / 'SHA256SUMS.txt')
        self.assertEqual(sums, verified)
        for name, digest in sums.items():
            self.assertEqual(client_release.sha256(self.output / name), digest)

    def test_accepts_platform_artifact_subdirectories_and_existing_empty_output(self):
        for platform, names in client_release.desktop_names(self.VERSION).items():
            directory = self.desktop / ('playlink-' + platform)
            directory.mkdir()
            for name in names | {f'SHA256SUMS-{platform}.txt'}:
                shutil.move(self.desktop / name, directory / name)
        self.output.mkdir()
        self.assertEqual(len(self.prepare()), 9)

    def test_rejects_wrong_source_commit(self):
        self.receipt['sourceSha'] = 'c' * 40
        self.save_receipt()
        self.rejected('source SHA mismatch')

    def test_rejects_actual_apk_version_even_when_receipt_claims_requested_version(self):
        self.identity['versionName'] = '0.10.8'
        self.rejected('APK versionName mismatch')

    def test_rejects_actual_apk_version_code(self):
        self.identity['versionCode'] = 1
        self.rejected('APK versionCode mismatch')

    def test_rejects_receipt_version_code(self):
        self.receipt['versionCode'] = 1
        self.save_receipt()
        self.rejected('receipt versionCode mismatch')

    def test_rejects_wrong_apk_certificate(self):
        self.identity['certificateSha256'] = 'd' * 64
        self.rejected('APK certificateSha256 mismatch')

    def test_rejects_wrong_receipt_certificate(self):
        self.receipt['certificateSha256'] = 'd' * 64
        self.save_receipt()
        self.rejected('receipt certificateSha256 mismatch')

    def test_rejects_wrong_package(self):
        self.identity['packageName'] = 'com.example.other'
        self.rejected('APK packageName mismatch')

    def test_rejects_missing_apk(self):
        self.apk.unlink()
        self.rejected('missing Android artifacts')

    def test_rejects_missing_tv_apk(self):
        self.tv_apk.unlink()
        self.rejected('missing Android artifacts')

    def test_rejects_phone_apk_substituted_as_tv(self):
        self.tv_identity['packageName'] = client_release.ANDROID_PACKAGE
        self.rejected('APK packageName mismatch')

    def test_rejects_wrong_tv_identity_or_receipt(self):
        for target in (self.tv_identity, self.tv_receipt):
            for field, wrong in [('versionName', '0.10.0'), ('versionCode', 1),
                                 ('certificateSha256', '0' * 64), ('sha256', '0' * 64), ('bytes', 1)]:
                with self.subTest(target='identity' if target is self.tv_identity else 'receipt', field=field):
                    original = target[field]
                    target[field] = wrong
                    (self.tv / 'build-info.json').write_text(json.dumps(self.tv_receipt))
                    self.rejected(field + ' mismatch')
                    target[field] = original
                    (self.tv / 'build-info.json').write_text(json.dumps(self.tv_receipt))

    def test_rejects_tv_built_from_another_commit(self):
        self.tv_receipt['sourceSha'] = 'c' * 40
        (self.tv / 'build-info.json').write_text(json.dumps(self.tv_receipt))
        self.rejected('source SHA mismatch')

    def test_rejects_corrupted_tv_apk(self):
        self.tv_apk.write_bytes(b'corrupted')
        self.rejected('Checksum mismatch')

    def test_rejects_corrupted_desktop_binary(self):
        next(self.desktop.glob('*.exe')).write_bytes(b'corrupted')
        self.rejected('Checksum mismatch')

    def test_rejects_corrupted_apk(self):
        self.apk.write_bytes(b'corrupted')
        self.rejected('Checksum mismatch')

    def test_rejects_wrong_receipt_hash_or_size(self):
        for field, wrong in [('sha256', '0' * 64), ('bytes', 1)]:
            with self.subTest(field=field):
                original = self.receipt[field]
                self.receipt[field] = wrong
                self.save_receipt()
                self.rejected('receipt ' + field + ' mismatch')
                self.receipt[field] = original

    def test_rejects_extra_desktop_or_android_assets(self):
        for directory in (self.desktop, self.android, self.tv):
            with self.subTest(directory=directory.name):
                extra = directory / 'unverified.apk'
                extra.write_bytes(b'not verified')
                self.rejected('Unexpected or missing')
                extra.unlink()

    def test_rejects_duplicate_artifact_basenames(self):
        directory = self.desktop / 'linux-x64'
        directory.mkdir()
        binary = next(self.desktop.glob('*.deb'))
        shutil.copyfile(binary, directory / binary.name)
        self.rejected('Duplicate artifact filename')

    def test_rejects_duplicate_checksum_entries(self):
        manifest = self.desktop / 'SHA256SUMS-linux-x64.txt'
        manifest.write_text(manifest.read_text() * 2)
        self.rejected('Duplicate checksum entry')

    def test_rejects_cross_platform_manifest_claims(self):
        linux = self.desktop / 'SHA256SUMS-linux-x64.txt'
        linux.write_text((self.desktop / 'SHA256SUMS-macos-x64.txt').read_text())
        self.rejected('Unexpected or missing checksums')

    def test_rejects_checksum_pathnames(self):
        manifest = self.android / 'SHA256SUMS.txt'
        for name in ('../' + self.apk.name, '/tmp/' + self.apk.name, 'subdir/' + self.apk.name,
                     'subdir\\' + self.apk.name):
            with self.subTest(name=name):
                manifest.write_text(f'{self.identity["sha256"]}  {name}\n')
                self.rejected('Invalid checksum line')

    def test_rejects_symlink_artifacts(self):
        real = self.root / 'actual.apk'
        self.apk.rename(real)
        self.apk.symlink_to(real)
        self.rejected('Symlink artifact')

    def test_rejects_empty_binary(self):
        self.apk.write_bytes(b'')
        self.rejected('empty regular artifact')

    def test_rejects_duplicate_receipt_fields(self):
        receipt_path = self.android / 'build-info.json'
        receipt_path.write_text('{"sourceSha":"' + self.SOURCE + '",' + receipt_path.read_text()[1:])
        self.rejected('Duplicate receipt field')

    def test_refuses_to_mix_with_existing_release_contents(self):
        self.output.mkdir()
        existing = self.output / 'previous.apk'
        existing.write_bytes(b'preserve existing output')
        with self.assertRaisesRegex(ValueError, 'absent or empty'):
            self.prepare()
        self.assertEqual(existing.read_bytes(), b'preserve existing output')
        self.assertEqual(len(list(self.output.iterdir())), 1)

    def test_version_code_derivation_and_invalid_versions(self):
        self.assertEqual(client_release.version_code('0.11.0'), 11000)
        self.assertEqual(client_release.version_code('2.3.4'), 2003004)
        for version in ('0.0.0', '01.2.3', '1.2', '1.2.3-beta', '1.0.1000', '1.1000.0', '2101.0.0'):
            with self.subTest(version=version), self.assertRaises(ValueError):
                client_release.version_code(version)


if __name__ == '__main__':
    unittest.main()
