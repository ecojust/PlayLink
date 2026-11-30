"""Check the game titles and links published on GitHub Pages."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import web_index


class WebIndexTests(unittest.TestCase):
    def test_original_titles_appear_once_and_official_localizations_are_preserved(self):
        games = [
            {"id": "rain", "zh": "Solder & Rain", "en": "Solder & Rain"},
            {"id": "race", "zh": "竞速", "en": "Race"},
            {"id": "emberwake", "zh": "Emberwake", "en": "Emberwake"},
        ]
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "catalog.json").write_text(json.dumps({"games": games}), encoding="utf-8")
            with patch.object(web_index, "WEB", root):
                web_index.write_index(root / "site")
            html = (root / "site/index.html").read_text(encoding="utf-8")

        self.assertEqual(html.count("Solder &amp; Rain"), 1)
        self.assertIn('<strong>竞速</strong><span lang="en">Race</span>', html)
        self.assertIn('href="games/rain/tv.html"', html)
        self.assertIn('href="games/emberwake/tv.html"', html)
        self.assertIn('href="https://dylanslife.com/games/emberwake/"', html)
        self.assertNotIn('adapter.user.js', html)
        self.assertIn('href="https://soccar-one.vercel.app/"', html)


if __name__ == "__main__":
    unittest.main()
