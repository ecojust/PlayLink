// Run with Node.js: node reference/docs/guide/lujiazui-drive/check-map.mjs
import assert from 'node:assert/strict';
import {
  buildings, isWater, landmarks, nearestRoute, roads, routeLength, sampleRoute, spawnDistance, toWorld,
} from '../../../../game-library/web/lujiazui-drive/city-map.js';

const segments = roads.flatMap(road => road.points.slice(1).map((b, i) => {
  const a = road.points[i], dx = b.x-a.x, dz = b.z-a.z, half = road.width / 2;
  return { a, dx, dz, half, squaredLength: dx*dx+dz*dz,
           minX: Math.min(a.x,b.x)-half, maxX: Math.max(a.x,b.x)+half,
           minZ: Math.min(a.z,b.z)-half, maxZ: Math.max(a.z,b.z)+half };
}));
const buildingsWithBounds = [...buildings, ...landmarks].map(b => {
  const xs = b.points.map(p => p.x), zs = b.points.map(p => p.z);
  return { ...b, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
});

function roadMargin(x, z) {
  let best = -Infinity;
  for (const s of segments) {
    if (x<s.minX || x>s.maxX || z<s.minZ || z>s.maxZ || !s.squaredLength) continue;
    const projection = ((x-s.a.x)*s.dx + (z-s.a.z)*s.dz) / s.squaredLength;
    const t = Math.min(1, Math.max(0, projection));
    best = Math.max(best, s.half - Math.hypot(x-s.a.x-t*s.dx, z-s.a.z-t*s.dz));
  }
  return best;
}

function buildingAt(x, z) {
  for (const b of buildingsWithBounds) {
    if (x<b.minX || x>b.maxX || z<b.minZ || z>b.maxZ) continue;
    let inside = false;
    for (let i=0, j=b.points.length-1; i<b.points.length; j=i++) {
      const a=b.points[i], e=b.points[j];
      if ((a.z>z)!==(e.z>z) && x<a.x+(e.x-a.x)*(z-a.z)/(e.z-a.z)) inside = !inside;
    }
    if (inside) return b.id;
  }
  return null;
}

assert.deepEqual(toWorld(121.502,31.236), {x:0, z:0});
assert.ok(isWater(-1170,-490), 'known point in the Huangpu should be wet');
for (const site of landmarks) assert.ok(!isWater(site.x,site.z), site.name);
assert.ok(routeLength>3500 && routeLength<3800);
const start = sampleRoute(spawnDistance), earlier = sampleRoute(spawnDistance-routeLength);
assert.ok(Math.hypot(start.x-earlier.x,start.z-earlier.z)<1e-7);
const roadsPassed = new Set();
let count=0, minimumMargin=Infinity, tightestTurn=0;
for (let s=0; s<routeLength; s+=.5) {
  const p=sampleRoute(s), q=sampleRoute(s+.5);
  roadsPassed.add(p.roadName);
  assert.ok(Math.abs(Math.hypot(p.dx,p.dz)-1)<1e-7, 'local tangent');
  const angle = Math.atan2(p.dx*q.dz-p.dz*q.dx, p.dx*q.dx+p.dz*q.dz);
  tightestTurn = Math.max(tightestTurn,Math.abs(angle)/.5);
  if (s%10===0) {
    const error=Math.abs(nearestRoute(p.x,p.z).distance-s);
    assert.ok(Math.min(error,routeLength-error)<.12, 'cyclic distance from projection');
  }
  // Road centre, two body edges, and the centre of the right-hand driving lane.
  for (const lateral of [0,1.05,2.05,3.05]) {
    const x=p.x-p.dz*lateral, z=p.z+p.dx*lateral;
    minimumMargin=Math.min(minimumMargin,roadMargin(x,z));
    assert.ok(minimumMargin >= 0, `body outside pavement at ${s} m on ${p.roadName}`);
    assert.ok(!isWater(x,z), `water at ${s} m`);
    assert.equal(buildingAt(x,z), null, `building in driving lane at ${s} m`);
    count++;
  }
}
assert.ok(tightestTurn < .23, 'turn tighter than the modeled street corners');
assert.equal(roadsPassed.size,10);
console.log(JSON.stringify({routeLengthM:routeLength,sampledPositions:count,
  minimumPavementMarginM:minimumMargin,minimumSampledRadiusM:1/tightestTurn,streets:[...roadsPassed]},null,2));
