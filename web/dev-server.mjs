import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

/** Fixed public upstream, never an arbitrary URL or a caller-supplied hostname. */
export function gameProxyURL(value) {
  const incoming = new URL(value, 'http://localhost');
  const pathname = decodeURIComponent(incoming.pathname);
  if (!pathname.startsWith('/games/')) return null;
  if (/[\\\u0000-\u001f]/.test(pathname) || /%(?:2e|2f|5c)/i.test(pathname) || pathname.split('/').some(part => part === '..' || part === '.')) {
    throw new Error('Invalid game path');
  }
  const upstream = new URL('https://ecojust.github.io');
  upstream.pathname = '/PlayLink' + pathname;
  upstream.search = incoming.search;
  return upstream;
}

export function createServer({ directory = root, fetchGame = fetch } = {}) {
  return http.createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return; }
    let proxying = false;
    try {
      const upstream = gameProxyURL(request.url);
      proxying = Boolean(upstream);
      if (upstream) {
        const abort = new AbortController();
        response.on('close', () => { if (!response.writableEnded) abort.abort(); });
        const headers = {};
        if (/^bytes=\d*-\d*$/.test(request.headers.range || '')) headers.Range = request.headers.range;
        const remote = await fetchGame(upstream, {
          method: request.method, headers, redirect: 'manual',
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30000)]),
        });
        // Stay within the known game library if the public server redirects a directory.
        if (remote.status >= 300 && remote.status < 400 && remote.headers.has('location')) {
          const location = new URL(remote.headers.get('location'), upstream);
          if (location.origin !== upstream.origin || !location.pathname.startsWith('/PlayLink/games/')) {
            response.writeHead(502); response.end('Unexpected game redirect'); return;
          }
          response.writeHead(remote.status, { Location: location.pathname.slice('/PlayLink'.length) + location.search + location.hash });
          response.end(); return;
        }
        const forwarded = { 'Cache-Control': 'no-cache' };
        for (const name of ['content-type', 'content-range', 'accept-ranges', 'last-modified', 'etag']) {
          if (remote.headers.has(name)) forwarded[name] = remote.headers.get(name);
        }
        response.writeHead(remote.status, forwarded);
        if (request.method === 'HEAD' || !remote.body) response.end();
        else await pipeline(Readable.fromWeb(remote.body), response);
        return;
      }
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const file = path.resolve(directory, `.${pathname.endsWith('/') ? pathname + 'index.html' : pathname}`);
      if (!file.startsWith(path.resolve(directory) + path.sep) || !(await stat(file)).isFile()) throw new Error('Not found');
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      response.end(request.method === 'HEAD' ? undefined : await readFile(file));
    } catch (error) {
      if (response.headersSent) { response.destroy(); return; }
      response.writeHead(error.name === 'TimeoutError' ? 504 : proxying ? 502 : 404);
      response.end('Resource unavailable');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Recent Node versions can apply the user's network proxy to native fetch.
  // Older supported versions keep their existing direct-network behavior.
  http.setGlobalProxyFromEnv?.();
  await build({ gameBase: '/games/' });
  const port = Number(process.env.PORT || 5173);
  createServer().listen(port, '0.0.0.0', () => console.log(`PlayLink Web: http://localhost:${port}/ (same-origin proxy for the published game library)`));
}
