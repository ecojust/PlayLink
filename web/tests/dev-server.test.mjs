import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer, gameProxyURL } from '../dev-server.mjs';

async function withServer(fetchGame, check) {
  const server = createServer({ fetchGame });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await check(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); }
}

test('proxy targets only the fixed published games prefix', () => {
  assert.equal(gameProxyURL('/games/neon-rush/tv.html?test=1').href, 'https://ecojust.github.io/PlayLink/games/neon-rush/tv.html?test=1');
  assert.equal(gameProxyURL('https://other.test/games/neon-rush/tv.html').hostname, 'ecojust.github.io');
  assert.equal(gameProxyURL('/app.js'), null);
  assert.throws(() => gameProxyURL('/games/%2f..%2foutside'), /Invalid/);
  assert.throws(() => gameProxyURL('/games/a%5cb'), /Invalid/);
  assert.throws(() => gameProxyURL('/games/%252f..%252foutside'), /Invalid/);
});

test('game assets stream same-origin without forwarding browser credentials', async () => {
  let request;
  await withServer(async (url, options) => {
    request = { url, options };
    return new Response('<title>Game</title>', { headers: { 'content-type': 'text/html', 'content-encoding': 'gzip', 'content-length': '123' } });
  }, async base => {
    const response = await fetch(base + '/games/neon-rush/tv.html?x=1', { headers: { Cookie: 'private=yes', Authorization: 'secret' } });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '<title>Game</title>');
    assert.equal(response.headers.get('content-encoding'), null);
    assert.equal(request.url.href, 'https://ecojust.github.io/PlayLink/games/neon-rush/tv.html?x=1');
    assert.deepEqual(request.options.headers, {});
    assert.equal(request.options.redirect, 'manual');
    assert.equal((await fetch(base + '/games/neon-rush/tv.html', { method: 'POST' })).status, 405);
  });
});

test('public directory redirects stay local and external redirects are rejected', async () => {
  await withServer(async url => new Response(null, { status: 301, headers: {
    location: url.pathname.includes('outside') ? 'https://other.test/' : 'https://ecojust.github.io/PlayLink/games/neon-rush/',
  } }), async base => {
    const response = await fetch(base + '/games/neon-rush', { redirect: 'manual' });
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), '/games/neon-rush/');
    assert.equal((await fetch(base + '/games/outside', { redirect: 'manual' })).status, 502);
  });
});


test('upstream connection failures return a gateway error, not a missing local file', async () => {
  await withServer(async () => { throw new TypeError('fetch failed'); }, async base => {
    assert.equal((await fetch(base + '/games/neon-rush/tv.html')).status, 502);
  });
});
