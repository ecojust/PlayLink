// Geographic input and the driveable circuit use east/south coordinates in metres.
import {
  roadRows, routeSections, landmarkRows, buildingRows, buildingPartRows, parkRows, riverOutline, pudongBank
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
export const buildings = buildingRows.map(([id, name, height, pairs, kind]) =>
  ({ id, name, height, kind, points: unpack(pairs) }));
const buildingsById = new Map(buildings.map(b => [b.id, b]));
for (const [id, parentId, baseHeight, height, pairs] of buildingPartRows) {
  const parent = buildingsById.get(parentId);
  parent.hasParts = true;
  buildings.push({id, parentId, baseHeight, height, name: parent.name, kind: parent.kind, points: unpack(pairs)});
}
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

// OSM ways are split at crossings and changes of lane count. Discard redundant
// points along a single approach before fitting the turn inside the junction.
let removed;
do {
  removed = false;
  for (let i = vertices.length - 1; i >= 0; i--) {
    const a = vertices[(i + vertices.length - 1) % vertices.length];
    const b = vertices[i], c = vertices[(i + 1) % vertices.length];
    if (a.road.name !== b.road.name) continue;
    const ux = b.x-a.x, uz = b.z-a.z, vx = c.x-b.x, vz = c.z-b.z;
    const chord = dist(a, c);
    if (ux*vx + uz*vz > 0 && Math.abs(ux*vz - uz*vx) < .28*chord &&
        Math.abs(Math.atan2(ux*vz-uz*vx, ux*vx+uz*vz)) < .09) {
      vertices.splice(i, 1);
      removed = true;
    }
  }
} while (removed);

const plans = vertices.map((p, i) => {
  const prev = vertices[(i + vertices.length - 1) % vertices.length];
  const next = vertices[(i + 1) % vertices.length];
  const incoming = dist(prev, p), outgoing = dist(p, next);
  const ix = (p.x-prev.x)/incoming, iz = (p.z-prev.z)/incoming;
  const ox = (next.x-p.x)/outgoing, oz = (next.z-p.z)/outgoing;
  const angle = Math.atan2(ix*oz-iz*ox, ix*ox+iz*oz);
  if (Math.abs(angle) < .0001) return { p, incoming, outgoing, trim: 0, angle: 0 };
  const halfAngle = Math.abs(angle) / 2;
  const halfWidth = Math.min(prev.road.width, p.road.width) / 2;
  // Reserve the right lane and a metre of body half-width through the turn.
  const insideLimit = (halfWidth - .18 - 3.05*Math.cos(halfAngle)) / (1-Math.cos(halfAngle));
  const radius = Math.min(23, insideLimit);
  return { p, prev, next, incoming, outgoing, angle, ix, iz, radius,
           trim: radius*Math.tan(halfAngle) };
});

const corners = plans.map((plan, i) => {
  const { p, prev, next, incoming, outgoing, angle, ix, iz } = plan;
  if (!angle) return { entry: p, exit: p, road: p.road, angle: 0 };
  // A shallow bend needs little of the shared approach. Split the available
  // tangent length in proportion to each turn's requested turning radius.
  const before = plans[(i + plans.length - 1) % plans.length];
  const after = plans[(i + 1) % plans.length];
  const scale = Math.min(1, .98*incoming/(before.trim+plan.trim),
                         .98*outgoing/(plan.trim+after.trim));
  const trim = scale*plan.trim, radius = scale*plan.radius;
  const entry = mix(p, prev, trim / incoming), exit = mix(p, next, trim / outgoing);
  const sign = Math.sign(angle);
  return { entry, exit, angle, radius, ix, iz, road: p.road,
           cx: entry.x - sign*iz*radius, cz: entry.z + sign*ix*radius };
});

const sections = [];
let length = 0;
for (let i = 0; i < corners.length; i++) {
  const c = corners[i], next = corners[(i + 1) % corners.length];
  if (c.angle) {
    const arc = Math.abs(c.angle)*c.radius;
    sections.push({ start: length, end: length+arc, corner: c, road: c.road });
    length += arc;
  }
  const line = dist(c.exit, next.entry);
  if (line > .00001) {
    sections.push({ start: length, end: length+line, a: c.exit, b: next.entry, road: c.road });
    length += line;
  }
}
export const routeLength = length;
export const spawnDistance = 1608; // On Century Avenue, facing the Oriental Pearl tower.

export function sampleRoute(distance) {
  const s = ((distance % routeLength) + routeLength) % routeLength;
  let lo = 0, hi = sections.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sections[mid].end <= s) lo = mid + 1;
    else hi = mid;
  }
  const part = sections[lo], t = (s - part.start)/(part.end-part.start);
  let x, z, dx, dz;
  if (part.corner) {
    const c = part.corner, a = c.angle*t, cos = Math.cos(a), sin = Math.sin(a);
    dx = c.ix*cos - c.iz*sin;
    dz = c.ix*sin + c.iz*cos;
    const direction = Math.sign(c.angle);
    x = c.cx + direction*dz*c.radius;
    z = c.cz - direction*dx*c.radius;
  } else {
    x = part.a.x + t*(part.b.x - part.a.x);
    z = part.a.z + t*(part.b.z - part.a.z);
    dx = (part.b.x-part.a.x)/(part.end-part.start);
    dz = (part.b.z-part.a.z)/(part.end-part.start);
  }
  return { x, z, dx, dz, heading: Math.atan2(dx, dz), roadName: part.road.name, roadId: part.road.id };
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
