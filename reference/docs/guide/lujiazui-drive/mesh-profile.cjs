// Run in a fresh Node process to profile one local game package.
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { performance } = require('node:perf_hooks');

const directory = resolve(process.argv[2] || resolve(__dirname, '../../../../game-library/web/lujiazui-drive'));
const mib = bytes => +(bytes / 1048576).toFixed(1);

function loadThree() {
  const gameUrl = pathToFileURL(resolve(directory, 'horizon-drive.js'));
  const source = readFileSync(gameUrl, 'utf8');
  const bootstrap = 'fE().catch(showStartupError);';
  const bindings = source.match(/cityEdition\.createCityWorld\((\{[^}]+\}), t,/);
  if (!bindings || !source.includes(bootstrap)) throw new Error('Cannot locate the bundled Three.js entry');

  // The generators draw an atlas on a canvas. Only the typed geometry and
  // CPU setup are measured, so the canvas accepts drawing calls without rasterizing.
  const pen = new Proxy({}, { get: (target, name) => target[name] ?? (() => {}) });
  globalThis.window = globalThis;
  globalThis.parent = globalThis;
  globalThis.location = new URL('http://localhost/lujiazui-drive/tv.html');
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = {
    createElement: () => ({ relList: { supports: () => true }, getContext: () => pen }),
    getElementById: () => ({ dataset: {} })
  };
  const code = source.replaceAll('import.meta', '({url:' + JSON.stringify(gameUrl.href) + '})')
    .replace(bootstrap, 'return ' + bindings[1] + ';');
  return new Function(code)();
}

function geometrySummary(scene) {
  const hash = createHash('sha256');
  let meshes = 0, triangles = 0, geometryBytes = 0;
  scene.traverse(object => {
    const geometry = object.geometry;
    if (!geometry) return;
    meshes++;
    triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    hash.update(object.name).update(Object.keys(geometry.attributes).join(','));
    for (const attr of [...Object.values(geometry.attributes), geometry.index].filter(Boolean)) {
      hash.update([attr.itemSize, attr.count, attr.normalized, attr.array.constructor.name].join('/'));
      hash.update(Buffer.from(attr.array.buffer, attr.array.byteOffset, attr.array.byteLength));
      geometryBytes += attr.array.byteLength;
    }
    hash.update(JSON.stringify(geometry.boundingSphere));
  });
  return { meshes, triangles, geometryBytes, geometrySha256: hash.digest('hex') };
}

async function run() {
  if (!global.gc) throw new Error('Run Node with --expose-gc');
  const three = loadThree();
  const map = await import(pathToFileURL(resolve(directory, 'city-map.js')));
  const { createCityVisuals } = await import(pathToFileURL(resolve(directory, 'city-visuals.js')));
  const scene = new three.Group();
  const visuals = createCityVisuals(three, { scene, origin: { x: 0, z: 0 }, state: { night: 0 } }, map);
  global.gc();
  const before = process.memoryUsage();
  const cpu = process.cpuUsage();
  const start = performance.now();
  visuals.init();
  const wallMs = Math.round(performance.now() - start);
  const elapsed = process.cpuUsage(cpu);
  const after = process.memoryUsage();
  console.log(JSON.stringify({
    node: process.version, wallMs, cpuMs: Math.round((elapsed.user + elapsed.system) / 1000),
    rssGrowthMiB: mib(after.rss - before.rss), heapUsedMiB: mib(after.heapUsed),
    ...geometrySummary(scene)
  }));
}

run().catch(error => { console.error(error); process.exitCode = 1; });
