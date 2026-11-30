"""Web projects stage and enter the catalog without a prebuilt APK."""
import importlib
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
        self.assertEqual((alpine['zh'], alpine['en'], alpine['category']), ('山道', 'Alpine', 'racing'))
        self.assertEqual(alpine['upstream'], self.config['upstream'])
        self.assertNotIn('apk', alpine)
        output = self.root / 'staging'
        web_projects.stage_web_projects(output, web_projects.web_projects(self.web))
        self.assertEqual([p.name for p in output.iterdir()], ['alpine'])
        self.assertEqual({receipt['path'] for receipt in alpine['files']},
                         {'web/alpine/' + p.name for p in self.manifest.parent.iterdir()})
        for source in self.manifest.parent.iterdir():
            self.assertEqual((output / 'alpine' / source.name).read_bytes(), source.read_bytes())

    def test_project_must_belong_to_an_existing_category(self):
        self.write_json(self.manifest, {**self.config, 'category': 'missing'})
        with self.assertRaisesRegex(ValueError, 'category'):
            catalog.build(self.library)

    def test_emberwake_indexes_versioned_originals_without_vendoring_the_game(self):
        folder = self.web / 'emberwake'
        self.manifest.parent.rename(folder)
        self.write_json(folder / 'game-config.json', {**self.config, 'id': 'emberwake'})
        script = {'path': '4243102677/src/main.js', 'bytes': 7, 'sha256': 'f' * 64}
        self.write_json(catalog.TOOLS / 'emberwake-original.json', [
            {**script, 'path': 'index.html'}, script])
        _, game = catalog.build(self.library)['games']
        originals = [item for item in game['files'] if '/original/' in item['path']]
        self.assertEqual(originals, [{**script, 'path': 'web/emberwake/original/' + script['path']}])
        self.assertFalse((folder / 'original').exists())


if __name__ == '__main__':
    unittest.main()
