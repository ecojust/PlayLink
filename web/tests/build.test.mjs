import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build, homepageCatalog } from '../build.mjs';

const catalog = { groups: [{ id: 'racing', zh: '竞速', en: 'Racing' }], games: [
  { id: 'neon-rush', zh: '霓虹飞车', en: 'Neon Rush TV', author: 'ecojust', category: 'racing', files: [{ path: 'large-package' }] },
] };

test('publication links resolve from /PlayLink/web/ to the existing game library', () => {
  const result = homepageCatalog(catalog);
  assert.equal(new URL(result.games[0].url, 'https://ecojust.github.io/PlayLink/web/').href, 'https://ecojust.github.io/PlayLink/games/neon-rush/tv.html');
  assert.equal(result.games[0].cover, '../games/neon-rush/thumb.png');
  assert.equal(result.games[0].author, 'ecojust');
  assert.equal(result.games[0].files, undefined);
});

test('absolute game bases preserve the same IDs and original metadata', () => {
  const result = homepageCatalog(catalog, 'https://ecojust.github.io/PlayLink/games');
  assert.equal(result.games[0].url, 'https://ecojust.github.io/PlayLink/games/neon-rush/tv.html');
  assert.equal(result.games[0].zh, '霓虹飞车');
  assert.deepEqual(result.groups, catalog.groups);
});

test('invalid IDs, duplicates, authors and categories fail instead of publishing broken links', () => {
  assert.throws(() => homepageCatalog({ ...catalog, games: [{ ...catalog.games[0], id: '../escape' }] }), /Invalid/);
  assert.throws(() => homepageCatalog({ ...catalog, games: [catalog.games[0], catalog.games[0]] }), /duplicate/);
  assert.throws(() => homepageCatalog({ ...catalog, games: [{ ...catalog.games[0], author: '' }] }), /author/);
  assert.throws(() => homepageCatalog({ ...catalog, games: [{ ...catalog.games[0], category: 'missing' }] }), /category/);
  assert.throws(() => homepageCatalog(catalog, 'javascript:alert(1)'), /HTTP/);
});

test('build copies static UI and produces a compact catalog without bundling build tools', async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'playlink-web-'));
  try {
    await writeFile(path.join(temporary, 'catalog-source.json'), JSON.stringify(catalog));
    await writeFile(path.join(temporary, 'index.html'), '<title>PlayLink</title>');
    await writeFile(path.join(temporary, 'app.js'), 'export const ready = true;');
    await writeFile(path.join(temporary, 'build.mjs'), 'secret build code');
    const output = path.join(temporary, 'dist');
    const result = await build({ source: temporary, output, catalog: path.join(temporary, 'catalog-source.json') });
    assert.equal(result.count, 1);
    assert.equal(await readFile(path.join(output, 'index.html'), 'utf8'), '<title>PlayLink</title>');
    assert.equal(JSON.parse(await readFile(path.join(output, 'catalog.json'), 'utf8')).games.length, 1);
    await assert.rejects(readFile(path.join(output, 'build.mjs')), /ENOENT/);
  } finally { await rm(temporary, { recursive: true, force: true }); }
});
