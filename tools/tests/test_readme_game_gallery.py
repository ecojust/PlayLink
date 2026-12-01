"""Homepage cards follow the web catalog, including games without an APK."""
from html import unescape
from pathlib import Path
import re
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from readme_game_gallery import game_index


def web_game(slug, category, zh, en):
    files = [{'path': f'web/{slug}/{name}', 'bytes': 1, 'sha256': 'a' * 64}
             for name in ('tv.html', 'thumb.png')]
    return {'id': slug, 'category': category, 'zh': zh, 'en': en, 'files': files}


class WebGameGalleryTests(unittest.TestCase):
    def test_catalog_drives_localized_category_order_counts_and_cards(self):
        groups = [{'id': 'trail', 'zh': '山道', 'en': 'Trails'},
                  {'id': 'orbit', 'zh': '太空', 'en': 'Space'}]
        comet = web_game('comet', 'orbit', '长尾星', 'Long-tailed Comet')
        ridge = web_game('ridge', 'trail', '峰与谷', 'Peaks & Valleys')
        birch = web_game('birch', 'trail', '白桦林', 'Birch Woods')
        comet['playUrl'] = 'https://ecojust.github.io/PlayLink/games/comet/tv.html'
        catalog = {'version': 1, 'groups': groups, 'shared': [], 'games': [comet, ridge, birch]}
        for locale, count, headings, query in [
                ('zh', '3 款游戏', ['山道（2）', '太空（1）'], ''),
                ('en', '3 games', ['Trails (2)', 'Space (1)'], '?lang=en')]:
            with self.subTest(locale=locale):
                markup = game_index(catalog, locale)
                self.assertIn(count, markup)
                self.assertEqual(re.findall(r'^### (.+)$', markup, re.M), headings)
                for group, heading in zip(groups, headings):
                    self.assertIn(f'[{heading}](#controller-{group["id"]})', markup)
                cells = [cell.strip() for cell in re.findall(r'<td\b[^>]*>(.*?)</td>', markup, re.S)
                         if cell.strip()]
                self.assertEqual(len(cells), 3)
                for cell, game in zip(cells, [ridge, birch, comet]):
                    slug = game['id']
                    self.assertEqual(re.findall(r'<a\b[^>]*href="([^"]+)"', cell),
                                     [game.get('playUrl', f'https://apps.b14f.com/game-library/web/{slug}/tv.html') + query])
                    self.assertEqual(re.findall(r'<img\b[^>]*src="([^"]+)"', cell),
                                     [f'game-library/web/{slug}/thumb.png'])
                    self.assertRegex(cell, r'(?s)^<a\b[^>]*>.*?<img\b.*?</a>$')
                    self.assertEqual(unescape(re.sub(r'<[^>]+>', '', cell)).strip(), game[locale])

    def test_game_must_belong_to_a_declared_category(self):
        catalog = {'groups': [], 'games': [web_game('comet', 'orbit', '长尾星', 'Comet')]}
        with self.assertRaises(ValueError):
            game_index(catalog, 'zh')


if __name__ == '__main__':
    unittest.main()
