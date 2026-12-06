"""Build metadata identifies package bytes, never client/download/checkout time."""
from copy import deepcopy
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest

from game_build_info import (BUILD_INFO, asset_receipt, assets_sha256, read_info,
                             stage_build_info, stamp_catalog, valid_time,
                             verify_catalog_inputs, write_build_info, write_json)


FIRST = '2026-12-06T14:00:00Z'
SECOND = '2026-12-07T15:30:01Z'


class BuildInfoTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.library = self.root / 'game-library'
        self.web = self.library / 'web'
        self.game = self.web / 'alpha'
        self.game.mkdir(parents=True)
        (self.game / 'tv.html').write_text('<html>game</html>')
        (self.game / 'game.js').write_text('let score = 0;')
        (self.web / 'web-host.js').write_text('/* shared shell */')

    def receipts(self):
        files = [asset_receipt(self.game, path) for path in self.game.iterdir() if path.is_file()]
        return files, [asset_receipt(self.web, self.web / 'web-host.js')]

    def catalog(self):
        return {'version': 1,
                'shared': [asset_receipt(self.library, self.web / 'web-host.js')],
                'games': [{'id': 'alpha', 'files': sorted(
                    [asset_receipt(self.library, path) for path in self.game.iterdir() if path.is_file()],
                    key=lambda item: item['path'])}]}

    def test_matching_package_retains_time_after_copy_and_catalog_roundtrip(self):
        files, shared = self.receipts()
        info = write_build_info(self.game, 'alpha', files, shared, built_at=FIRST)
        reordered = list(reversed(files)) + [asset_receipt(self.game, self.game / BUILD_INFO)]
        self.assertEqual(write_build_info(self.game, 'alpha', reordered, shared, built_at=SECOND), info)
        output = self.root / 'pages'
        shutil.copytree(self.web, output)
        self.assertEqual(stage_build_info(output, ['alpha'], built_at=SECOND)['alpha'], info)
        catalog = stamp_catalog(self.library, self.catalog(), built_at=SECOND)
        self.assertEqual(catalog['games'][0]['builtAt'], FIRST)
        before = (self.game / BUILD_INFO).read_bytes()
        self.assertEqual(stamp_catalog(self.library, deepcopy(catalog), check=True), catalog)
        self.assertEqual((self.game / BUILD_INFO).read_bytes(), before)
        metadata = next(a for a in catalog['games'][0]['files'] if a['path'].endswith('/' + BUILD_INFO))
        self.assertEqual(metadata, asset_receipt(self.library, self.game / BUILD_INFO))

    def test_game_and_shared_changes_rebuild_but_metadata_does_not_hash_itself(self):
        first = write_build_info(self.game, 'alpha', *self.receipts(), built_at=FIRST)
        (self.game / 'game.js').write_text('let score = 1;')
        with self.assertRaisesRegex(ValueError, 'stale'):
            write_build_info(self.game, 'alpha', *self.receipts(), check=True)
        second = write_build_info(self.game, 'alpha', *self.receipts(), built_at=SECOND)
        self.assertEqual(second['builtAt'], SECOND)
        self.assertNotEqual(first['assetsSha256'], second['assetsSha256'])
        (self.web / 'web-host.js').write_text('/* newer shell */')
        third = write_build_info(self.game, 'alpha', *self.receipts(), built_at=SECOND)
        self.assertNotEqual(second['assetsSha256'], third['assetsSha256'])

    def test_pages_variant_is_stamped_after_entry_and_cover_changes(self):
        source = stage_build_info(self.web, ['alpha'], built_at=FIRST)['alpha']
        output = self.root / 'pages'
        shutil.copytree(self.web, output)
        (output / 'alpha/tv.html').write_text('<html>standalone entry</html>')
        (output / 'alpha/index.html').write_text('<html>standalone entry</html>')
        (output / 'alpha/thumb.png').write_bytes(b'final cover')
        actual = stage_build_info(output, ['alpha'], built_at=SECOND)['alpha']
        self.assertEqual(actual['builtAt'], SECOND)
        self.assertNotEqual(actual['assetsSha256'], source['assetsSha256'])
        self.assertEqual(read_info(self.game / BUILD_INFO), source)
        self.assertEqual(stage_build_info(output, ['alpha'], built_at=FIRST)['alpha'], actual)

    def test_nested_build_metadata_is_a_real_asset_and_declared_originals_are_hashed(self):
        first = stage_build_info(self.web, ['alpha'], built_at=FIRST)['alpha']
        nested = self.game / 'vendor' / BUILD_INFO
        nested.parent.mkdir()
        nested.write_text('{"upstream":true}')
        second = stage_build_info(self.web, ['alpha'], built_at=SECOND)['alpha']
        self.assertNotEqual(first['assetsSha256'], second['assetsSha256'])
        original = {'path': 'original/main.js', 'bytes': 9, 'sha256': 'a' * 64}
        third = stage_build_info(self.web, ['alpha'], built_at=SECOND,
                                 declared_files={'alpha': [original]})['alpha']
        self.assertNotEqual(second['assetsSha256'], third['assetsSha256'])

    def test_invalid_metadata_and_paths_do_not_become_trusted_timestamps(self):
        for value in [None, '', '2026-02-30T14:00:00Z', '2026-12-06T14:00:00+08:00',
                      '2026-12-06', '0000-01-01T00:00:00Z']:
            self.assertFalse(valid_time(value))
        self.assertTrue(valid_time(FIRST))
        files, shared = self.receipts()
        for name in [None, '../outside', 'folder/../file', '/absolute', 'folder\\file']:
            with self.assertRaises(ValueError):
                assets_sha256('alpha', [{**files[0], 'path': name}], shared)
        with self.assertRaises(ValueError):
            assets_sha256('../alpha', files, shared)
        write_json(self.game / BUILD_INFO, {'schemaVersion': True, 'gameId': 'alpha',
                                          'builtAt': FIRST, 'assetsSha256': 'a' * 64})
        self.assertIsNone(read_info(self.game / BUILD_INFO))
        self.assertEqual(write_build_info(self.game, 'alpha', files, shared, built_at=SECOND)['builtAt'], SECOND)

    def test_sparse_assembly_verifies_published_git_bytes_and_never_invents_new_receipts(self):
        catalog = self.catalog()
        path = self.web / 'catalog.json'
        write_json(path, catalog)
        def git(*args):
            return subprocess.check_output(['git', '-C', str(self.root), *args], stderr=subprocess.DEVNULL)
        git('init', '-q')
        git('add', 'game-library')
        git('-c', 'user.name=Build metadata test', '-c', 'user.email=test@example.invalid',
            'commit', '-qm', 'Published receipt baseline')
        relative = 'game-library/web/alpha/game.js'
        git('update-index', '--skip-worktree', relative)
        (self.game / 'game.js').unlink()
        stats = verify_catalog_inputs(self.library, catalog, path)
        self.assertEqual(stats, {'materialized': 2, 'gitBlobs': 1, 'inheritedReceipts': 0})
        forged = deepcopy(catalog)
        next(a for a in forged['games'][0]['files'] if a['path'].endswith('game.js'))['sha256'] = 'a' * 64
        with self.assertRaisesRegex(ValueError, 'unchanged published receipt'):
            verify_catalog_inputs(self.library, forged, path)
        git('update-index', '--no-skip-worktree', relative)
        with self.assertRaisesRegex(ValueError, 'not a sparse omission'):
            verify_catalog_inputs(self.library, catalog, path)

    def test_stale_materialized_payload_is_rejected_before_metadata_is_written(self):
        catalog = self.catalog()
        (self.game / 'game.js').write_text('changed without receipt update')
        with self.assertRaisesRegex(ValueError, 'refresh catalog'):
            verify_catalog_inputs(self.library, catalog, self.web / 'catalog.json')
        self.assertFalse((self.game / BUILD_INFO).exists())


if __name__ == '__main__':
    unittest.main()
