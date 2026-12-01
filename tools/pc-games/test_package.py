import hashlib
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

import package
from test_player_assets import localized_fixture


class PortablePackageTests(unittest.TestCase):
    def test_catalog_rejects_hidden_duplicate_or_invalid_rows(self):
        game = {'id': 'hidden', 'bytes': 1, 'sha256': '0' * 64}
        cases = [
            ([game], 'Desktop release and featured catalog differ'),
            ([game, game], 'Duplicate desktop game ID'),
            ([dict(game, bytes=0)], 'Incomplete download identity for hidden'),
            ([dict(game, sha256='invalid')], 'Incomplete download identity for hidden'),
        ]
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            pc = root / 'tools' / 'pc-games'
            pc.mkdir(parents=True)
            (pc.parent / 'readme-app-games.json').write_text('[]')
            for rows, message in cases:
                with self.subTest(rows=rows):
                    (pc / 'catalog.json').write_text(json.dumps(rows))
                    with self.assertRaisesRegex(ValueError, message):
                        package.build(root / 'out', root)

    def test_stale_port_download_is_rejected_even_when_game_id_matches(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            pc = root / 'tools' / 'pc-games'
            pc.mkdir(parents=True)
            (pc / 'catalog.json').write_text(json.dumps([{
                'id': 'example', 'url': 'https://example.com/old.apk',
                'bytes': 1, 'sha256': '0' * 64,
            }]))
            (pc.parent / 'readme-app-games.json').write_text(json.dumps([{
                'games': [{'page': 'reference/joystick-games/example/', 'apk': 'https://example.com/new.apk'}]
            }]))
            with self.assertRaisesRegex(ValueError, 'Desktop and TV download URLs differ for example'):
                package.build(root / 'out', root)

    def test_windows_and_unix_text_checkouts_produce_the_same_archive(self):
        source = Path(__file__).resolve().parents[2]
        names = ('launcher.py', 'host.py', 'player_assets.py', 'pc-bridge.js', 'requirements.txt', 'catalog.json')
        paths = [Path('tools/pc-games') / name for name in names]
        paths.extend((Path('tools/readme-app-games.json'), Path('LICENSE'), Path('playlink-joystick/playlink-gamepad.js')))
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            for path in paths:
                destination = root / path
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes((source / path).read_bytes().replace(b'\r\n', b'\n'))
            catalog_file = root / 'tools/pc-games/catalog.json'
            games = json.loads(catalog_file.read_bytes())
            for game in games:
                path = root / game['url'].removeprefix(package.REPOSITORY_RAW)
                path.parent.mkdir(parents=True, exist_ok=True)
                with zipfile.ZipFile(path, 'w') as apk:
                    apk.writestr('assets/tv.html', '<head></head>Play')
                game.update(sha256=hashlib.sha256(path.read_bytes()).hexdigest(), bytes=path.stat().st_size)
                localized_fixture(root, game)
            catalog_file.write_text(json.dumps(games))
            revision = 'a' * 40
            unix = package.build(root / 'unix', root, revision).read_bytes()
            for path in paths:
                file = root / path
                file.write_bytes(file.read_bytes().replace(b'\n', b'\r\n'))
            windows = package.build(root / 'windows', root, revision)
            self.assertEqual(unix, windows.read_bytes())
            with zipfile.ZipFile(windows) as bundle:
                self.assertEqual(set(bundle.namelist()), {*names, 'LICENSE', 'playlink-gamepad.js',
                                                         *(f"players/{game['id']}.zip" for game in games)})
                self.assertTrue(all(entry.create_system == 3 for entry in bundle.infolist()))
                catalog = windows.parent / 'portable-inputs' / 'catalog.json'
                self.assertEqual(bundle.read('catalog.json'), catalog.read_bytes())
                games = json.loads(bundle.read('catalog.json'))
                for game in games:
                    prefix = f'https://github.com/ecojust/PlayLink/raw/{revision}/reference/joystick-games/{game["id"]}/'
                    self.assertTrue(game['url'].startswith(prefix), game['url'])


if __name__ == '__main__':
    unittest.main()
