import contextlib
import hashlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

from test_player_assets import localized_fixture

import prepare_standalone
import standalone


class StandaloneInputsTests(unittest.TestCase):
    def test_rejects_urls_outside_the_game_and_invalid_filenames(self):
        base = prepare_standalone.REPOSITORY_RAW
        urls = ['https://example.com/tetris-0.5.9.apk',
                base + 'reference/joystick-games/jewel/tetris-0.5.9.apk',
                base + 'reference/joystick-games/tetris/../tetris-0.5.9.apk',
                base + 'reference/joystick-games/tetris/tetris-0.5.9.apk?other']
        for url in urls:
            with self.subTest(url=url), self.assertRaises(ValueError):
                prepare_standalone.prepare({'id': 'tetris', 'url': url}, Path('.'))

    def test_catalog_prepares_game_without_a_readme_card(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            catalog = root / 'tools/pc-games/catalog.json'
            catalog.parent.mkdir(parents=True)
            (root / 'LICENSE').write_text('host license')
            cases = [('reference/joystick-games/tetris', 'reference/joystick-games/tetris'),
                     ('joystick-games/tetris', 'joystick-games/tetris'),
                     ('joystick-games/tetris', 'resource/apps/tetris')]
            for directory, project in cases:
                with self.subTest(directory=directory, project=project):
                    resource = project.removeprefix('resource/')
                    (root / 'tools/resource-order.json').write_text(json.dumps({'game': [resource]}))
                    (root / project).mkdir(parents=True, exist_ok=True)
                    (root / project / 'resource.json').write_text('{"author":"test author"}')
                    apk = root / directory / 'tetris-0.5.9.apk'
                    apk.parent.mkdir(parents=True, exist_ok=True)
                    with ZipFile(apk, 'w') as archive:
                        archive.writestr('AndroidManifest.xml', 'manifest')
                        archive.writestr('classes.dex', b'dex')
                        archive.writestr('assets/tv.html', '<head></head>')
                    game = dict(id='tetris', en='Tetris', zh='俄罗斯方块',
                                url=prepare_standalone.REPOSITORY_RAW + apk.relative_to(root).as_posix(),
                                bytes=apk.stat().st_size, sha256=hashlib.sha256(apk.read_bytes()).hexdigest())
                    localized_fixture(root, game)
                    catalog.write_text(json.dumps([game]))
                    out = root / 'out'
                    args = ['prepare_standalone.py', '--output', str(out), '--game', 'tetris']
                    with patch.object(prepare_standalone, 'ROOT', root), patch('sys.argv', args):
                        prepare_standalone.main()
                    self.assertEqual((out / 'tetris/game.apk').read_bytes(), apk.read_bytes())
                    with ZipFile(out / 'tetris/player.zh.zip') as player:
                        self.assertIn('开始游戏', player.read('assets/tv.html').decode())
                    source = json.loads((out / 'tetris/licenses/source.json').read_text())
                    self.assertEqual(source['source_apk'], game['url'])
                    self.assertTrue(source['game_directory'].endswith('/' + project))
                    self.assertEqual(source['author'], 'test author')


class StandaloneTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        entry = patch.object(standalone, '__file__', str(self.root / 'standalone.py'))
        entry.start()
        self.addCleanup(entry.stop)
        host = patch.object(standalone.host, '__file__', str(self.root / 'host.py'))
        host.start()
        self.addCleanup(host.stop)
        self.game = dict(id='tetris', version='0.5.7', en='Tetris', zh='俄罗斯方块')
        (self.root / 'game.json').write_text(json.dumps(self.game), encoding='utf-8')

    def test_starts_only_bundled_game(self):
        with patch.object(standalone.host, 'main', return_value=0) as host:
            self.assertEqual(standalone.main(['--language', 'en', '--no-browser', '--http-port', '0']), 0)
        host.assert_called_once_with(['--apk', str(self.root / 'game.apk'), '--game', 'tetris',
                                      '--language', 'en', '--controller-port', '63485',
                                      '--no-browser', '--http-port', '0'])

    def test_interactive_windows_console_names_game_and_shows_exit_action(self):
        with (
            patch.object(standalone.sys, 'platform', 'win32'),
            patch('ctypes.windll', create=True) as win32,
            patch.object(standalone.host, 'main', return_value=0),
            patch.object(standalone.sys, 'stdout') as console,
        ):
            console.isatty.return_value = True
            self.assertEqual(standalone.main([]), 0)
            self.assertTrue(any('Ctrl+C' in line.args[0] for line in console.write.call_args_list))
        win32.kernel32.SetConsoleTitleW.assert_called_once_with(self.game['zh'])

    def test_macos_app_reads_resources_outside_frozen_helper(self):
        resources = self.root / 'Contents' / 'Resources'
        resources.mkdir(parents=True)
        (self.root / 'game.json').rename(resources / 'game.json')
        helper = resources.parent / 'Helpers' / 'player'
        with (
            patch.object(standalone.sys, 'executable', str(helper)),
            patch.object(standalone.sys, 'platform', 'darwin'),
            patch.object(standalone.sys, 'frozen', True, create=True),
            patch.object(standalone.host, 'main', return_value=0) as host,
        ):
            self.assertEqual(standalone.main(['--language', 'en']), 0)
        self.assertEqual(host.call_args.args[0][:4], ['--apk', str(resources / 'game.apk'), '--game', 'tetris'])

    def test_smoke_checks_game_and_bridge_offline(self):
        with ZipFile(self.root / 'game.apk', 'w') as apk:
            apk.writestr('assets/tv.html', '<html><head></head></html>')
        self.game['sha256'] = hashlib.sha256((self.root / 'game.apk').read_bytes()).hexdigest()
        (self.root / 'game.json').write_text(json.dumps(self.game), encoding='utf-8')
        with contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(standalone.main(['--smoke-test']), 1)
        (self.root / 'pc-bridge.js').write_bytes(b'// controller')
        (self.root / 'playlink-gamepad.js').write_bytes(b'// SDK')
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertEqual(standalone.main(['--smoke-test']), 0)
        self.assertEqual(json.loads(output.getvalue()), dict(id='tetris', version='0.5.7'))
        self.game['sha256'] = '0' * 64
        (self.root / 'game.json').write_text(json.dumps(self.game), encoding='utf-8')
        with contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(standalone.main(['--smoke-test']), 1)
