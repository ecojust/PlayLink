import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from stage_web_games import stage_localized_player


class LocalizedPlayerTests(unittest.TestCase):
    def test_localized_assets_match_the_signed_base_and_target_platform(self):
        with TemporaryDirectory() as tmp:
            source = Path(tmp) / 'web'
            receipt = source / 'playlink-licenses' / 'source.json'
            receipt.parent.mkdir(parents=True)
            receipt.write_text(json.dumps({'apk_sha256': 'matching'}))
            (source / 'tv.html').write_text('<title>泥地之冠</title>', encoding='utf-8')
            (source / 'android-entry.html').write_text('电视入口', encoding='utf-8')
            (source / 'controls.js').write_text('const start = "开始比赛";', encoding='utf-8')
            target = Path(tmp) / 'staging'
            target.mkdir()
            (target / 'tv.html').write_text('<title>Dirt Crown</title>')
            (target / 'assets-index.json').write_text('["tv.html"]')

            with self.assertRaisesRegex(ValueError, 'different signed APK'):
                stage_localized_player(source, target, 'other')
            with self.assertRaisesRegex(ValueError, 'Missing Chinese game entry'):
                stage_localized_player(source / 'missing', target, 'matching')
            self.assertIn('Dirt Crown', (target / 'tv.html').read_text(encoding='utf-8'))
            stage_localized_player(source, target, 'matching')
            self.assertIn('泥地之冠', (target / 'tv.html').read_text(encoding='utf-8'))
            self.assertFalse((target / 'android-entry.html').exists())
            self.assertEqual(json.loads((target / 'assets-index.json').read_text()), ['tv.html', 'controls.js'])
            (target / 'android-entry.html').write_text('old')
            stage_localized_player(source, target, 'matching')
            self.assertEqual((target / 'android-entry.html').read_text(encoding='utf-8'), '电视入口')
