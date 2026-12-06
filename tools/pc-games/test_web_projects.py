"""Web projects stage and enter the catalog without a prebuilt APK."""
import importlib
import hashlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import web_projects


catalog = importlib.import_module('update-library-catalog')


class WebProjectTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.library = self.root / 'game-library'
        self.web = self.library / 'web'
        tools = self.root / 'tools' / 'pc-games'
        tools.mkdir(parents=True)
        self.write_json(tools / 'online-only.json', [])
        self.credits = {
            'legacy': {'title': '原作', 'titleEn': 'Legacy', 'author': 'Original studio', 'source': 'https://example.org/legacy'},
            'alpine': {'title': 'Alpine', 'author': 'Mountain Games', 'source': 'https://example.org/alpine'},
        }
        self.write_json(tools / 'game-credits.json', self.credits)
        self.write_json(tools / 'catalog.json', [{'id': 'legacy', 'zh': '旧作', 'en': 'Legacy'}])
        self.write_json(tools.parent / 'readme-app-games.json', [
            {'id': 'racing', 'zh': '竞速', 'en': 'Racing', 'games': [{'resource': 'legacy'}]}])
        for slug in ['legacy', 'alpine']:
            folder = self.web / slug
            folder.mkdir(parents=True)
            for name in ('tv.html', 'android-entry.html', 'thumb.png'):
                (folder / name).write_bytes(name.encode())
        self.config = {'id': 'alpine', 'category': 'racing', 'name': '山道', 'nameEn': 'Alpine',
                       'upstream': 'https://example.org/repo'}
        self.manifest = self.web / 'alpine' / 'game-config.json'
        self.write_json(self.manifest, self.config)
        self.enterContext(patch.object(catalog, 'TOOLS', tools))
        self.enterContext(patch.object(web_projects, 'WEB', self.web))

    @staticmethod
    def write_json(path, data):
        path.write_text(json.dumps(data), encoding='utf-8')

    def test_catalog_and_staging_keep_apk_and_web_projects_distinct(self):
        legacy, alpine = catalog.build(self.library)['games']
        self.assertEqual([legacy['id'], alpine['id']], ['legacy', 'alpine'])
        self.assertEqual(alpine['kind'], 'project')
        self.assertEqual((legacy['zh'], legacy['en'], legacy['author']), ('原作', 'Legacy', 'Original studio'))
        self.assertEqual((alpine['zh'], alpine['en'], alpine['author']), ('Alpine', 'Alpine', 'Mountain Games'))
        self.assertEqual(alpine['category'], 'racing')
        self.assertEqual(alpine['upstream'], self.config['upstream'])
        self.assertNotIn('apk', alpine)
        output = self.root / 'staging'
        web_projects.stage_web_projects(output, web_projects.web_projects(self.web))
        self.assertEqual([p.name for p in output.iterdir()], ['alpine'])
        self.assertEqual({receipt['path'] for receipt in alpine['files']},
                         {'web/alpine/' + p.name for p in self.manifest.parent.iterdir()})
        for source in self.manifest.parent.iterdir():
            self.assertEqual((output / 'alpine' / source.name).read_bytes(), source.read_bytes())

    def test_retired_games_cannot_be_republished_from_stale_inputs(self):
        retired = 'frontline-warfare-deathmatch'
        with self.assertRaisesRegex(ValueError, retired):
            web_projects.web_projects(self.web, catalog_ids=[retired])

        stale = self.web / retired
        stale.mkdir()
        self.write_json(stale / 'game-config.json', {**self.config, 'id': retired})
        with self.assertRaisesRegex(ValueError, retired):
            catalog.build(self.library)

    def test_catalog_check_reconstructs_matching_build_metadata_without_writing(self):
        expected = catalog.build(self.library)
        records = {game['id']: (self.web / game['id'] / 'build-info.json').read_bytes()
                   for game in expected['games']}
        self.assertEqual(catalog.build(self.library, check=True), expected)
        self.assertEqual({ident: (self.web / ident / 'build-info.json').read_bytes() for ident in records}, records)
        (self.web / 'alpine/tv.html').write_text('a different actual entry')
        with self.assertRaisesRegex(ValueError, 'stale'):
            catalog.build(self.library, check=True)

    def test_every_card_requires_an_original_credit(self):
        self.write_json(catalog.TOOLS / 'game-credits.json', {'legacy': self.credits['legacy']})
        with self.assertRaisesRegex(ValueError, 'author or source: alpine'):
            catalog.build(self.library)

    def test_project_must_belong_to_an_existing_category(self):
        self.write_json(self.manifest, {**self.config, 'category': 'missing'})
        with self.assertRaisesRegex(ValueError, 'category'):
            catalog.build(self.library)

    def test_emberwake_indexes_versioned_originals_without_vendoring_the_game(self):
        folder = self.web / 'emberwake'
        self.manifest.parent.rename(folder)
        self.write_json(folder / 'game-config.json', {**self.config, 'id': 'emberwake'})
        self.write_json(catalog.TOOLS / 'game-credits.json',
                        {**self.credits, 'emberwake': self.credits['alpine']})
        script = {'path': '4243102677/src/main.js', 'bytes': 7, 'sha256': 'f' * 64}
        self.write_json(catalog.TOOLS / 'emberwake-original.json', [
            {**script, 'path': 'index.html'}, script])
        _, game = catalog.build(self.library)['games']
        originals = [item for item in game['files'] if '/original/' in item['path']]
        self.assertEqual(originals, [{**script, 'path': 'web/emberwake/original/' + script['path']}])
        self.assertFalse((folder / 'original').exists())

    def test_public_race_streams_from_publisher_while_local_entry_uses_offline_assets(self):
        folder = self.web / 'tachyon-sprint'
        folder.mkdir()
        html = '<html data-release="local"><script src="./load.js"></script></html>'
        (folder / 'tv.html').write_text(html)
        (folder / 'android-entry.html').write_text(html)
        (folder / 'load.js').write_text('/* adapter */')
        (folder / 'original').mkdir()
        (folder / 'original/index.html').write_text('publisher entry')
        output = self.root / 'pages'
        web_projects.stage_web_projects(output, [{'id': folder.name}], public_pages=True)
        staged = output / folder.name
        self.assertEqual((staged / 'tv.html').read_text(), html.replace('"local"', '"upstream"'))
        self.assertEqual((staged / 'index.html').read_bytes(), (staged / 'tv.html').read_bytes())
        self.assertFalse((staged / 'original').exists())
        self.assertEqual((folder / 'tv.html').read_text(), html)

    def test_public_emberwake_staging_verifies_files_before_publishing_both_entries(self):
        folder = self.web / 'emberwake'
        self.manifest.parent.rename(folder)
        sdk = '<script src="../playlink-gamepad.js"></script>'
        entry = '<html><head>' + sdk + '\n<script defer src="adapter.user.js"></script></head></html>'
        android = '  <script type="module" src="./host/room.js"></script>\n' + entry
        (folder / 'android-entry.html').write_text(android)
        (folder / 'adapter.user.js').write_text('adapter')
        (folder / 'tv.html').write_text('desktop entry')
        body = b'original module'
        script = {'path': '4243102677/src/main.js', 'bytes': len(body),
                  'sha256': hashlib.sha256(body).hexdigest()}
        output = self.root / 'public'
        projects = [{'id': 'emberwake'}]
        with patch.object(web_projects, 'original_assets', return_value=[script]), \
                patch.object(web_projects, 'urlopen') as fetch:
            fetch.return_value = io.BytesIO(b'x' * len(body))
            with self.assertRaisesRegex(ValueError, 'SHA-256'):
                web_projects.stage_web_projects(output, projects, public_pages=True)
            self.assertFalse((output / 'emberwake').exists())
            fetch.return_value = io.BytesIO(body)
            web_projects.stage_web_projects(output, projects, public_pages=True)
        self.assertEqual(fetch.call_args.args[0].full_url, 'https://dylanslife.com/games/emberwake/' + script['path'])
        self.assertEqual((output / 'emberwake/original' / script['path']).read_bytes(), body)
        for name in ('index.html', 'tv.html'):
            staged = (output / 'emberwake' / name).read_text()
            self.assertEqual(staged.count(sdk), 1)
            self.assertLess(staged.index(sdk), staged.index('src="../web-host.js"'))
            self.assertLess(staged.index('src="../web-host.js"'), staged.index('src="adapter.user.js"'))
            self.assertIn('const playLinkPCConfig = {alias: null, gameKit: false};', staged)
            self.assertNotIn('host/room.js', staged)
            self.assertNotIn('pc-bridge.js', staged)
        self.assertFalse((output / 'emberwake/android-entry.html').exists())
        self.assertEqual((folder / 'android-entry.html').read_text(), android)
        self.assertEqual((folder / 'tv.html').read_text(), 'desktop entry')
        self.assertFalse((folder / 'original').exists())


if __name__ == '__main__':
    unittest.main()
