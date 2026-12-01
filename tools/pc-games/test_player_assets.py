import contextlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from player_assets import PLAYER_FILE, file_sha256, open_player_assets, write_player_assets


def localized_fixture(root, game):
    source = root / 'game-library/web' / game['id']
    receipt = source / 'playlink-licenses/source.json'
    receipt.parent.mkdir(parents=True, exist_ok=True)
    receipt.write_text(json.dumps({'game': game['id'], 'apk_sha256': game['sha256']}))
    (source / 'tv.html').write_text('<html lang="zh-CN"><head><script src="../playlink-gamepad.js"></script>'
                                   '<script>const playLinkPCConfig={};</script><script src="../web-host.js"></script>'
                                   '<script src="../pc-bridge.js"></script></head><body>开始游戏</body></html>', encoding='utf-8')
    return source


class PlayerAssetsTests(unittest.TestCase):
    def test_companion_contains_only_changed_game_code_for_its_signed_base(self):
        with TemporaryDirectory() as tmp, contextlib.ExitStack() as stack:
            root = Path(tmp)
            apk = root / 'game.apk'
            with ZipFile(apk, 'w') as archive:
                archive.writestr('assets/tv.html', '<head></head>Play')
                archive.writestr('assets/engine.js', 'engine')
            game = {'id': 'demo', 'sha256': file_sha256(apk)}
            source = localized_fixture(root, game)
            for name, content in [('engine.js', 'engine'), ('img.png', 'large asset'), ('android-entry.html', 'Android')]:
                (source / name).write_text(content)
            (source / 'menu.js').write_text('暂停', encoding='utf-8')
            original = stack.enter_context(ZipFile(apk))
            player = root / PLAYER_FILE
            write_player_assets(player, source, game, original)
            verified = open_player_assets(stack, original, 'demo', file_sha256(player))
            self.assertEqual(set(verified.namelist()), {'source.json', 'assets/tv.html', 'assets/menu.js'})
            self.assertIn('开始游戏', verified.read('assets/tv.html').decode())
            self.assertNotIn('pc-bridge.js', verified.read('assets/tv.html').decode())
            with self.assertRaises(ValueError):
                open_player_assets(stack, original, 'different-game')
            with self.assertRaises(ValueError):
                open_player_assets(stack, original, 'demo', 'incorrect digest')
