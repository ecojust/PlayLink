"""Regression coverage for the Android offline-download catalog."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location('sync_catalog', ROOT / 'android/tools/sync-catalog.py')
sync_catalog = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(sync_catalog)


def asset(path, size=12, digest='a' * 64):
    return {'path': path, 'bytes': size, 'sha256': digest}


def game(game_id, files=None):
    return {'id': game_id, 'zh': '测试游戏', 'en': game_id, 'author': 'Original author',
            'category': 'arcade', 'kind': 'project', 'upstream': 'https://example.com/source',
            'files': files if files is not None else [asset(f'web/{game_id}/tv.html')]}


def catalog(games):
    return {'version': 1, 'gameLanguage': 'zh-CN',
            'groups': [{'id': 'arcade', 'zh': '街机', 'en': 'Arcade'}],
            'shared': [asset('web/pc-bridge.js'), asset('web/playlink-gamepad.js', 35, 'b' * 64)],
            'games': games}


class PhoneCatalogTest(unittest.TestCase):
    def test_retains_full_game_assets_shared_dependencies_and_metadata(self):
        source = catalog([game('offline-game', [asset('web/offline-game/tv.html'),
            asset('web/offline-game/game.js', 200, 'c' * 64),
            asset('web/offline-game/assets/music.ogg', 900, 'd' * 64)])])
        source['games'][0]['controls'] = {'touch': True}
        source['games'][0]['versionCode'] = 7
        result = sync_catalog.phone_catalog(source, [])
        self.assertEqual(result['games'], source['games'])
        self.assertEqual(result['shared'], source['shared'])
        self.assertEqual(result['groups'], source['groups'])
        self.assertEqual(result['retiredIds'], [])

    def test_filters_retired_games_and_games_without_nonempty_tv_entry(self):
        source = catalog([game('available'), game('retired'),
            game('missing', [asset('web/missing/index.html')]),
            game('empty', [asset('web/empty/tv.html', 0)]),
            game('wrong-path', [asset('web/available/tv.html')])])
        result = sync_catalog.phone_catalog(source, ['retired', 'old-retired'])
        self.assertEqual([item['id'] for item in result['games']], ['available'])
        self.assertEqual(result['retiredIds'], ['retired', 'old-retired'])

    def test_does_not_mutate_shared_catalog_or_alias_output(self):
        source = catalog([game('available')])
        original = copy.deepcopy(source)
        result = sync_catalog.phone_catalog(source, [])
        result['games'][0]['files'].clear()
        result['shared'].clear()
        self.assertEqual(source, original)

    def test_rejects_unsupported_catalog_version(self):
        source = catalog([])
        source['version'] = 2
        with self.assertRaisesRegex(ValueError, 'Unsupported'):
            sync_catalog.phone_catalog(source, [])

    def test_bundled_catalog_matches_complete_shared_catalog(self):
        source = json.loads((ROOT / 'game-library/web/catalog.json').read_text())
        retired = json.loads((ROOT / 'desktop/src/retired-web-games.json').read_text())
        bundled = json.loads((ROOT / 'android/app/src/main/assets/catalog.json').read_text())
        self.assertEqual(bundled, sync_catalog.phone_catalog(source, retired))
        originals = {item['id']: item for item in source['games']}
        self.assertGreater(len(bundled['shared']), 0)
        self.assertGreater(sum(len(item['files']) for item in bundled['games']), len(bundled['games']))
        for item in bundled['games']:
            self.assertNotIn(item['id'], retired)
            self.assertEqual(item, originals[item['id']])


if __name__ == '__main__':
    unittest.main()
