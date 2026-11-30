import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from web_titles import restore_web_titles


class WebTitleTests(unittest.TestCase):
    def test_staging_preserves_brand_in_translations_and_is_repeatable(self):
        source = '''<html><head><title>泥地之冠</title></head><body>
<script>PureTVChinese.install({
  strings: {
    "DIRT CROWN": "泥地之冠",
    "Dirt Crown": "泥地之冠",
    "Play Dirt Crown": "游玩泥地之冠",
    "The mud trophy": "泥地之冠"
  }
});</script><p>Copyright 泥地之冠</p></body></html>'''
        game = {'id': 'dirt-crown', 'zh': 'Dirt Crown', 'en': 'Dirt Crown'}
        with TemporaryDirectory() as temp:
            directory = Path(temp)
            page = directory / 'tv.html'
            android = directory / 'android-entry.html'
            manifest = directory / 'game-config.json'
            for path in (page, android):
                path.write_text(source, encoding='utf-8')
            manifest.write_text('{"name":"泥地之冠","nameEn":"Dirt Crown","id":"dirt-crown"}')
            restore_web_titles(directory, game)
            output = page.read_text()
            self.assertIn('<title>Dirt Crown</title>', output)
            self.assertNotIn('"Play Dirt Crown": "游玩泥地之冠"', output)
            self.assertIn('"The mud trophy": "泥地之冠"', output)
            self.assertIn('<p>Copyright 泥地之冠</p>', output)
            self.assertEqual(android.read_text(), output)
            self.assertEqual(json.loads(manifest.read_text())['name'], 'Dirt Crown')
            first = {f: f.read_bytes() for f in directory.iterdir()}
            restore_web_titles(directory, game)
            self.assertEqual(first, {f: f.read_bytes() for f in directory.iterdir()})

    def test_titles_are_encoded_for_html_and_javascript(self):
        game = {'id': 'example', 'zh': "Pilot's \"A & B\"", 'en': "Pilot's \"A & B\""}
        with TemporaryDirectory() as temp:
            page = Path(temp) / 'tv.html'
            page.write_text('''<title>飞行员</title>
<script>PureTVChinese.install({strings: {
  "Pilot's \\"A & B\\"": "飞行员"
}});</script>''')
            restore_web_titles(page.parent, game)
            html = page.read_text()
            self.assertIn('<title>Pilot\'s "A &amp; B"</title>', html)
            self.assertIn(json.dumps(game['zh']) + ': ' + json.dumps(game['zh']), html)
