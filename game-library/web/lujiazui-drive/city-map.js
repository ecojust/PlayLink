// Geographic input and the driveable circuit use east/south coordinates in metres.
import {
  roadRows, routeSections, landmarkRows, buildingRows, parkRows, riverOutline, pudongBank
} from './city-map-data.js';

export const origin = { longitude: 121.5020, latitude: 31.2360 };
const metresPerDegree = 111195;
const longitudeScale = metresPerDegree * Math.cos(origin.latitude * Math.PI / 180);

export function toWorld(longitude, latitude) {
  return { x: (longitude - origin.longitude) * longitudeScale,
           z: (origin.latitude - latitude) * metresPerDegree };
}

function unpack(pairs) {
  const points = [];
  for (let i = 0; i < pairs.length; i += 2) points.push({ x: pairs[i], z: pairs[i + 1] });
  return points;
}

export const roads = roadRows.map(([id, name, lanes, oneway, width, pairs]) =>
  ({ id, name, lanes, oneway: Boolean(oneway), width, points: unpack(pairs) }));
export const landmarks = landmarkRows.map(([id, name, osmId, height, x, z, pairs]) =>
  ({ id, name, osmId, height, x, z, points: unpack(pairs) }));
export const buildings = buildingRows.map(([id, name, height, pairs]) =>
  ({ id, name, height, points: unpack(pairs) }));
export const parks = parkRows.map(([id, name, pairs]) => ({ id, name, points: unpack(pairs) }));
export const river = unpack(riverOutline);
export const shoreline = unpack(pudongBank);
export const bounds = { minX: -1160, maxX: 830, minZ: -1080, maxZ: 560 };

export function isWater(x, z) {
  let wet = false;
  for (let i = 0, j = river.length - 1; i < river.length; j = i++) {
    const a = river[i], b = river[j];
    if ((a.z > z) !== (b.z > z) && x < a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)) wet = !wet;
  }
  return wet;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
const roadsById = new Map(roads.map(road => [road.id, road]));
const vertices = [];
for (const [id, start, end] of routeSections) {
  const road = roadsById.get(id);
  const step = Math.sign(end - start);
  for (let i = start; i !== end; i += step) vertices.push({ ...road.points[i], road });
}

// Trim each corner on both incident streets. Entry and exit tangents match
// the centreline exactly. Width-limited trims keep the apex on the asphalt.
const corners = vertices.map((p, i) => {
  const prev = vertices[(i + vertices.length - 1) % vertices.length];
  const next = vertices[(i + 1) % vertices.length];
  const incoming = dist(prev, p), outgoing = dist(p, next);
  const trim = Math.min(14, Math.min(prev.road.width, p.road.width) * 1.05,
                        incoming * .44, outgoing * .44);
  return { entry: mix(p, prev, trim / incoming), apex: p, exit: mix(p, next, trim / outgoing) };
});

function quadratic(a, b, c, t) {
  const u = 1 - t;
  return { x: u*u*a.x + 2*u*t*b.x + t*t*c.x, z: u*u*a.z + 2*u*t*b.z + t*t*c.z };
}

const sections = [];
let length = 0;
function addSection(a, b, control, road) {
  const steps = control ? 16 : 1;
  const arc = [0];
  let previous = a;
  for (let i = 1; i <= steps; i++) {
    const p = control ? quadratic(a, control, b, i / steps) : b;
    arc.push(arc[i - 1] + dist(previous, p));
    previous = p;
  }
  const len = arc[steps];
  if (len < .001) return;
  sections.push({ a, b, control, road, arc, start: length, end: length + len });
  length += len;
}

for (let i = 0; i < corners.length; i++) {
  const c = corners[i], next = corners[(i + 1) % corners.length];
  addSection(c.entry, c.exit, c.apex, c.apex.road);
  addSection(c.exit, next.entry, null, c.apex.road);
}
export const routeLength = length;
export const spawnDistance = 1585; // On Century Avenue, facing the Oriental Pearl tower.

export function sampleRoute(distance) {
  const s = ((distance % routeLength) + routeLength) % routeLength;
  let lo = 0, hi = sections.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sections[mid].end <= s) lo = mid + 1;
    else hi = mid;
  }
  const { a, b, control, arc, start, road } = sections[lo];
  const local = s - start;
  let i = 1;
  while (i < arc.length - 1 && arc[i] < local) i++;
  const t = (i - 1 + (local - arc[i - 1]) / (arc[i] - arc[i - 1])) / (arc.length - 1);
  const p = control ? quadratic(a, control, b, t) : mix(a, b, t);
  const dx = control ? (1-t)*(control.x-a.x) + t*(b.x-control.x) : b.x-a.x;
  const dz = control ? (1-t)*(control.z-a.z) + t*(b.z-control.z) : b.z-a.z;
  const scale = Math.hypot(dx, dz);
  return { ...p, dx: dx / scale, dz: dz / scale, heading: Math.atan2(dx, dz),
           roadName: road.name, roadId: road.id };
}

const count = Math.ceil(routeLength / 3);
const stride = routeLength / count;
export const route = Array.from({ length: count }, (_, i) => sampleRoute(i * stride));

// Reference projection for the pause map and route inspection. The game physics
// maintains a tile-indexed projection for nearby cars using the same centreline.
export function nearestRoute(x, z) {
  let best = Infinity, distance = 0;
  for (let i = 0; i < count; i++) {
    const a = route[i], b = route[(i + 1) % count];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz)));
    const squared = (x-a.x-dx*t)**2 + (z-a.z-dz*t)**2;
    if (squared < best) {
      best = squared;
      distance = (i + t) * stride;
    }
  }
  const p = sampleRoute(distance);
  return { ...p, distance: distance % routeLength, separation: Math.sqrt(best),
           lateral: -(x - p.x) * p.dz + (z - p.z) * p.dx };
}
