// Run in a fresh Node process to profile one local game package.
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { performance } = require('node:perf_hooks');

const visibilityOnly = process.argv.includes('--visibility');
const packageArg = process.argv.slice(2).find(arg => arg !== '--visibility');
const directory = resolve(packageArg || resolve(__dirname, '../../../../game-library/web/lujiazui-drive'));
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

// Count submitted city meshes after distance and bounding-sphere frustum culling.
// A level camera makes the same route sample comparable across engine versions.
function routeVisibility(scene, map, visuals) {
  const eyeHeight = 2.4, step = 75;
  const vertical = Math.PI / 6;
  const horizontal = Math.atan(Math.tan(vertical) * 16 / 9);
  const spheres = new WeakMap();
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!object.geometry) return;
    const g = object.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    spheres.set(object, g.boundingSphere.clone().applyMatrix4(object.matrixWorld));
  });
  const profiles = {};
  for (const name of ['low', 'medium', 'high', 'ultra']) {
    visuals.setQuality({ name });
    const triangleCounts = [];
    let totalDraws = 0;
    for (let d = 0; d < map.routeLength; d += step) {
      const p = map.sampleRoute(d);
      visuals.update({ time: d / 20, cameraAbs: { x: p.x, y: eyeHeight, z: p.z } });
      let triangles = 0;
      scene.traverseVisible(object => {
        const sphere = spheres.get(object);
        if (!sphere) return;
        const x = sphere.center.x - p.x, z = sphere.center.z - p.z;
        const y = sphere.center.y - eyeHeight, r = sphere.radius;
        const ahead = x * p.dx + z * p.dz, across = z * p.dx - x * p.dz;
        if (ahead + r < .1 || ahead - r > 40000) return;
        if (Math.abs(across) * Math.cos(horizontal) - ahead * Math.sin(horizontal) > r) return;
        if (Math.abs(y) * Math.cos(vertical) - ahead * Math.sin(vertical) > r) return;
        totalDraws++;
        const g = object.geometry;
        triangles += (g.index?.count ?? g.attributes.position.count) / 3;
      });
      triangleCounts.push(triangles);
    }
    const samples = triangleCounts.length;
    const sorted = triangleCounts.sort((a, b) => a - b);
    profiles[name] = {
      samples, meanDraws: Math.round(totalDraws / samples),
      meanTriangles: Math.round(sorted.reduce((sum, value) => sum + value, 0) / samples),
      p95Triangles: sorted[Math.ceil(samples * .95) - 1]
    };
  }
  return { stepMetres: step, cameraHeightMetres: eyeHeight, verticalFovDegrees: 60, profiles };
}

async function run() {
  if (!visibilityOnly && !global.gc) throw new Error('Run Node with --expose-gc');
  const three = loadThree();
  const map = await import(pathToFileURL(resolve(directory, 'city-map.js')));
  const { createCityVisuals } = await import(pathToFileURL(resolve(directory, 'city-visuals.js')));
  const scene = new three.Group();
  const visuals = createCityVisuals(three, { scene, origin: { x: 0, z: 0 }, state: { night: 0 } }, map);
  if (visibilityOnly) {
    visuals.init();
    console.log(JSON.stringify(routeVisibility(scene, map, visuals)));
    return;
  }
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
