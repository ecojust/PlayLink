import { copyFile, mkdir, readFile, readdir, cp, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const defaultCatalog = path.resolve(here, '../game-library/web/catalog.json');

/** Keep the homepage catalog small; the canonical catalog also contains package receipts. */
export function homepageCatalog(source, gameBase = '../games/') {
  if (!Array.isArray(source.games) || !Array.isArray(source.groups)) {
    throw new Error('The game catalog must contain groups and games.');
  }
  if (!gameBase.endsWith('/')) gameBase += '/';
  if (/^[a-z]+:/i.test(gameBase) && !/^https?:\/\//i.test(gameBase)) {
    throw new Error('The game base must be a relative path or an HTTP(S) URL.');
  }
  const seen = new Set();
  return {
    version: 1,
    groups: source.groups.map(({ id, zh, en }) => ({ id, zh, en })),
    games: source.games.map(({ id, zh, en, author, category, builtAt }) => {
      if (!/^[a-z0-9-]+$/.test(id) || seen.has(id)) throw new Error(`Invalid or duplicate game ID: ${id}`);
      if (!source.groups.some(group => group.id === category)) throw new Error(`Unknown category for ${id}`);
      if (![zh, en, author].every(value => typeof value === 'string' && value.length)) {
        throw new Error(`Missing title or author for ${id}`);
      }
      seen.add(id);
      return { id, zh, en, author, category, builtAt,
        url: `${gameBase}${id}/tv.html`, cover: `${gameBase}${id}/thumb.png` };
    }),
  };
}

export async function build({ output = path.join(here, 'dist'), gameBase = '../games/', catalog = defaultCatalog, source = here } = {}) {
  const result = homepageCatalog(JSON.parse(await readFile(catalog, 'utf8')), gameBase);
  await mkdir(output, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && /\.(html|js|css|svg)$/.test(entry.name));
  if (!files.some(entry => entry.name === 'index.html')) throw new Error('Missing homepage index.html.');
  for (const { name } of files) await copyFile(path.join(source, name), path.join(output, name));
  if (entries.some(entry => entry.isDirectory() && entry.name === 'assets')) {
    await cp(path.join(source, 'assets'), path.join(output, 'assets'), { recursive: true });
  }
  await writeFile(path.join(output, 'catalog.json'), JSON.stringify(result, null, 2) + '\n');
  await writeFile(path.join(output, '.nojekyll'), '');
  return { output, count: result.games.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = {};
  for (const argument of process.argv.slice(2)) {
    const equal = argument.indexOf('=');
    const name = argument.slice(0, equal), value = argument.slice(equal + 1);
    if (equal < 0 || !value || !['--output', '--game-base', '--catalog'].includes(name)) {
      throw new Error(`Unknown argument: ${argument}. Use --output=PATH, --game-base=URL or --catalog=PATH.`);
    }
    options[{ '--output': 'output', '--game-base': 'gameBase', '--catalog': 'catalog' }[name]] = value;
  }
  const result = await build(options);
  console.log(`Built PlayLink homepage with ${result.count} games → ${result.output}`);
}
