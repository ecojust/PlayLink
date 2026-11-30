import { createRoadSigns } from './city-signs.js';

// Geometry and physics use the map's local metres (+X east, +Z south).
// The stock car, AI and dashboard use longitudinal d and rightward lateral.
const CELL = 48;
const key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);

function segment(a, b, start = 0, end = 0) {
  const vx = b.x - a.x, vz = b.z - a.z;
  const length = Math.hypot(vx, vz);
  if (length < 0.001) return null;
  return { a, b, start, end, length, tx: vx / length, tz: vz / length };
}

function along(s, x, z) {
  return Math.max(0, Math.min(s.length, (x - s.a.x) * s.tx + (z - s.a.z) * s.tz));
}

function distance2(s, x, z) {
  const d = along(s, x, z);
  const px = x - s.a.x - d * s.tx, pz = z - s.a.z - d * s.tz;
  return px * px + pz * pz;
}

class Grid {
  constructor() { this.cells = new Map(); }
  insert(item, x0, z0, x1, z1) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const k = i + ',' + j;
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(item);
      }
    }
  }
  get(x, z) { return this.cells.get(key(x, z)) || []; }
}

// Keep opposing traffic on the streets that have a legal return lane. An
// oncoming car reaching a one-way junction brakes at the stop line and stays
// in the world until the player passes it and it is out of sight.
class TrafficRules {
  constructor(map) {
    this.map = map;
    this.roads = new Map(map.roads.map(road => [road.id, road]));
    this.starts = [];
    const count = Math.ceil(map.routeLength / 3);
    for (let i = 1; i <= count; i++) {
      let left = (i - 1) * map.routeLength / count, right = i * map.routeLength / count;
      if (!this.oneWay(left) || this.oneWay(right)) continue;
      for (let j = 0; j < 14; j++) {
        const mid = (left + right) / 2;
        if (this.oneWay(mid)) left = mid;
        else right = mid;
      }
      this.starts.push(right % map.routeLength);
    }
    this.starts.sort((a, b) => a - b);
  }
  oneWay(d) { return this.roads.get(this.map.sampleRoute(d).roadId).oneway; }
  oncomingRoom(d) {
    if (this.oneWay(d)) return 0;
    if (!this.starts.length) return Infinity;
    const length = this.map.routeLength, station = ((d % length) + length) % length;
    let last = this.starts[this.starts.length - 1] - length;
    for (const start of this.starts) {
      if (start > station) break;
      last = start;
    }
    return station - last;
  }
  canSpawn(d, direction) { return direction > 0 || this.oncomingRoom(d) >= 85; }
  stopDistance(car) {
    // Reserve the intersection arc and space for a turning coach before
    // parking a queue on the approach to a no-entry street.
    return this.oncomingRoom(car.d) - car.length / 2 - 22;
  }
  limitAcceleration(car, command, dt) {
    if (car.direction > 0) return command;
    const room = this.stopDistance(car);
    const limit = Math.sqrt(2 * 2.4 * Math.max(0, room));
    // The second term guarantees the front bumper cannot cross the stop line
    // within this time step, including a sudden impact from another vehicle.
    return Math.min(command, (limit - car.speed) / .35,
      (Math.max(0, room) / dt - car.speed) / dt);
  }
  waitingAtJunction(car) {
    return car.direction < 0 && Math.abs(car.speed) < .5 &&
      this.stopDistance(car) < 2;
  }
}

class Circuit {
  constructor(three, map) {
    this.three = three;
    this.map = map;
    this.near = new Map();
    this.segments = [];
    this.distanceHint = 0;
    const count = Math.ceil(map.routeLength / 3);
    for (let i = 0; i < count; i++) {
      const d = map.routeLength * i / count, next = map.routeLength * (i + 1) / count;
      const s = segment(map.sampleRoute(d), map.sampleRoute(next), d, next);
      if (s) this.segments.push(s);
    }
  }
  axes(d, out = {}) {
    const p = this.map.sampleRoute(d);
    out.tx = p.dx; out.tz = p.dz;
    out.rx = -p.dz; out.rz = p.dx; out.stretch = 1;
    return out;
  }
  forwardSpeed(d, velocity) {
    const p = this.map.sampleRoute(d);
    return velocity.x * p.dx + velocity.z * p.dz;
  }
  point(d, lateral = 0, out = new this.three.Vector3()) {
    const p = this.map.sampleRoute(d);
    return out.set(p.x - lateral * p.dz, this.surfaceHeight(), p.z + lateral * p.dx);
  }
  yaw(d) {
    const p = this.map.sampleRoute(d);
    return Math.atan2(-p.dx, -p.dz);
  }
  curvature(d) {
    const a = this.map.sampleRoute(d - 3), b = this.map.sampleRoute(d + 3);
    return Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz) / 6;
  }
  // The highway engine uses sqrt(1+dx²) to convert d to arc length. In the
  // city, d already measures arc length, so the stretch is always one.
  dx() { return 0; }
  dy() { return 0; }
  y(d) { return this.surfaceHeight(d); }
  surfaceHeight() { return 0.028; }
  arcLength(d) { return d; }
  nearest(x, z, out = {}) {
    const id = key(x, z);
    let candidates = this.near.get(id);
    if (!candidates) {
      const cx = (Math.floor(x / CELL) + 0.5) * CELL;
      const cz = (Math.floor(z / CELL) + 0.5) * CELL;
      const distances = this.segments.map(s => distance2(s, cx, cz));
      let closest = Infinity;
      for (const value of distances) closest = Math.min(value, closest);
      // Triangle inequality bounds all possible nearest segments in this tile.
      const limit = (Math.sqrt(closest) + Math.SQRT2 * CELL) ** 2;
      candidates = this.segments.filter((s, i) => distances[i] <= limit);
      this.near.set(id, candidates);
    }
    let nearest = null, best = Infinity;
    for (const s of candidates) {
      const dist = distance2(s, x, z);
      if (dist < best) { best = dist; nearest = s; }
    }
    const d = nearest.start + (nearest.end - nearest.start) * along(nearest, x, z) / nearest.length;
    // Unwrap the circuit against the player's lap. Closing the loop should
    // keep the original traffic planner's longitudinal distances continuous.
    out.d = d + this.map.routeLength * Math.round((this.distanceHint - d) / this.map.routeLength);
    out.d0 = out.d;
    out.lateral = -(x - nearest.a.x) * nearest.tz + (z - nearest.a.z) * nearest.tx;
    out.perp = Math.sqrt(best);
    return out;
  }
  nearestD(x, z) { return this.nearest(x, z).d; }
  frame(d, out = {}) {
    const axes = this.axes(d);
    out.position = this.point(d, 0, out.position);
    out.forward = (out.forward || new this.three.Vector3()).set(axes.tx, 0, axes.tz);
    out.right = (out.right || new this.three.Vector3()).set(axes.rx, 0, axes.rz);
    out.up = (out.up || new this.three.Vector3()).set(0, 1, 0);
    return Object.assign(out, { d, yaw: this.yaw(d), curvature: this.curvature(d), grade: 0, bank: 0 });
  }
}

function contains(points, x, z) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * (b.x - a.x) / (b.z - a.z)) inside = !inside;
  }
  return inside;
}

class UrbanGround {
  constructor(map, circuit) {
    this.map = map;
    this.road = circuit;
    this.waterLevel = -0.5;
    this.streets = new Grid();
    this.buildings = new Grid();
    for (const road of map.roads) {
      for (let i = 1; i < road.points.length; i++) {
        const s = segment(road.points[i - 1], road.points[i]);
        if (!s) continue;
        const margin = road.width / 2 + 2;
        s.width = road.width;
        this.streets.insert(s, Math.min(s.a.x, s.b.x) - margin, Math.min(s.a.z, s.b.z) - margin,
          Math.max(s.a.x, s.b.x) + margin, Math.max(s.a.z, s.b.z) + margin);
      }
    }
    this.addFootprints(map.buildings || []);
  }
  addFootprints(buildings) {
    for (const building of buildings) {
      const pts = building.points;
      if (!pts || pts.length < 3) continue;
      const xs = pts.map(p => p.x), zs = pts.map(p => p.z);
      this.buildings.insert({ points: pts, base: building.baseHeight ?? 0, height: building.height ?? 20 },
        Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    }
  }
  info(x, z, out) { return this.road.nearest(x, z, out); }
  guardrail() { return false; }
  forestDensity() { return 0; }
  blocked(x, z) {
    const b = this.map.bounds;
    if (b && (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return true;
    return this.buildingAt(x, 0, z);
  }
  buildingAt(x, y, z) {
    return this.buildings.get(x, z).some(b => y >= b.base && y <= b.height && contains(b.points, x, z));
  }
  obstructsView(a, b, margin) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const seen = new Set();
    const minX = Math.floor(Math.min(a.x, b.x) / CELL), maxX = Math.floor(Math.max(a.x, b.x) / CELL);
    const minZ = Math.floor(Math.min(a.z, b.z) / CELL), maxZ = Math.floor(Math.max(a.z, b.z) / CELL);
    for (let ix = minX; ix <= maxX; ix++) for (let iz = minZ; iz <= maxZ; iz++) {
      for (const building of this.buildings.cells.get(ix + ',' + iz) || []) {
        const floor = building.base - margin, roof = building.height + margin;
        if (seen.has(building) || Math.min(a.y, b.y) > roof || Math.max(a.y, b.y) < floor) continue;
        seen.add(building);
        // Clip to the occupied storeys first. A camera ray can pass beneath an
        // elevated skybridge or enter through the roof without crossing a wall.
        let enter = 0, leave = 1;
        if (dy !== 0) {
          const atFloor = (floor - a.y) / dy, atRoof = (roof - a.y) / dy;
          enter = Math.max(0, Math.min(atFloor, atRoof));
          leave = Math.min(1, Math.max(atFloor, atRoof));
        }
        const points = building.points;
        if (contains(points, a.x + enter * dx, a.z + enter * dz) ||
            contains(points, a.x + leave * dx, a.z + leave * dz)) return true;
        // Intersect the exact footprint edges. A grazing ray can spend less
        // than two metres inside a tower between cinematic terrain samples.
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const p = points[j], q = points[i], ex = q.x - p.x, ez = q.z - p.z;
          const cross = dx * ez - dz * ex;
          if (Math.abs(cross) < 1e-8) continue;
          const px = p.x - a.x, pz = p.z - a.z;
          const t = (px * ez - pz * ex) / cross, u = (px * dz - pz * dx) / cross;
          if (t >= enter && t <= leave && u >= 0 && u <= 1) return true;
        }
      }
    }
    return false;
  }
  blockedBody(body, dims) {
    const tx = -Math.sin(body.yaw), tz = -Math.cos(body.yaw);
    for (const forward of [-0.48, 0, 0.48]) for (const right of [-0.48, 0.48]) {
      const x = body.x + tx * forward * dims.length - tz * right * dims.width;
      const z = body.z + tz * forward * dims.length + tx * right * dims.width;
      if (this.blocked(x, z)) return true;
    }
    return false;
  }
  ground(x, z, out = {}) {
    let pavement = false, sidewalk = false;
    for (const s of this.streets.get(x, z)) {
      const d = distance2(s, x, z);
      if (d <= (s.width / 2) ** 2) { pavement = true; break; }
      if (d <= (s.width / 2 + 1.8) ** 2) sidewalk = true;
    }
    const water = !pavement && !sidewalk && this.map.isWater(x, z);
    out.surface = pavement ? 'asphalt' : sidewalk ? 'gravel' : water ? 'water' : 'grass';
    out.height = pavement ? 0.028 : water ? -2.2 : sidewalk ? 0.12 : 0;
    return out;
  }
  height(x, z) { return this.ground(x, z).height; }
}

// Use common intersection nodes to leave space for crossing traffic and paint.
function junctionNodes(roads) {
  const neighbors = new Map();
  const id = p => Math.round(p.x * 2) + '/' + Math.round(p.z * 2);
  for (const road of roads) {
    for (let i = 0; i < road.points.length; i++) {
      const here = id(road.points[i]);
      if (!neighbors.has(here)) neighbors.set(here, new Set());
      if (i) neighbors.get(here).add(id(road.points[i - 1]));
      if (i + 1 < road.points.length) neighbors.get(here).add(id(road.points[i + 1]));
    }
  }
  return p => neighbors.get(id(p))?.size >= 3;
}

function createStreets(T, ctx, map) {
  const group = new T.Group();
  group.name = '陆家嘴 · 街道与路口';
  const materials = [];
  function layer(name, color, vertices, wet = false) {
    if (!vertices.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.84, metalness: 0.01, side: T.DoubleSide });
    if (wet) materials.push(mat);
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  function quad(array, a, b, c, d, y) {
    for (const p of [a, b, c, a, c, d]) array.push(p.x, y, p.z);
  }
  function offset(p, right, amount) { return { x: p.x + right.x * amount, z: p.z + right.z * amount }; }
  function stripe(array, s, start, end, side, width, y) {
    if (end <= start) return;
    const r = { x: -s.tz, z: s.tx };
    const a = { x: s.a.x + s.tx * start, z: s.a.z + s.tz * start };
    const b = { x: s.a.x + s.tx * end, z: s.a.z + s.tz * end };
    quad(array, offset(a,r,-width/2+side), offset(b,r,-width/2+side),
      offset(b,r,width/2+side), offset(a,r,width/2+side), y);
  }
  return {
    group,
    init() {
      const asphalt = [], verge = [], white = [], yellow = [];
      const junction = junctionNodes(map.roads);
      for (const road of map.roads) {
        const pts = road.points.filter((p, i, seq) => !i || Math.hypot(p.x - seq[i-1].x, p.z - seq[i-1].z) > 0.001);
        if (pts.length < 2) continue;
        const spans = pts.slice(1).map((b, i) => segment(pts[i], b));
        const right = pts.map((p, i) => {
          const a = spans[Math.max(0,i-1)], b = spans[Math.min(i,spans.length-1)];
          const x = -a.tz - b.tz, z = a.tx + b.tx;
          const denom = Math.max(0.55, x * -b.tz + z * b.tx);
          return { x: x / denom, z: z / denom };
        });
        const lanes = Math.max(1, Math.min(8, Number(road.lanes) || Math.round(road.width / 3.5)));
        let phase = 0;
        for (let i = 0; i < spans.length; i++) {
          const s = spans[i], half = road.width / 2;
          for (const [arr, w, y] of [[verge, half + 1.6, 0.013], [asphalt, half, 0.028]]) {
            quad(arr, offset(s.a,right[i],-w), offset(s.b,right[i+1],-w),
              offset(s.b,right[i+1],w), offset(s.a,right[i],w), y);
          }
          const ja = junction(s.a), jb = junction(s.b);
          const lo = ja ? half + 3 : 0, hi = s.length - (jb ? half + 3 : 0);
          if (road.width >= 6) {
            for (const side of [-1, 1]) stripe(white,s,lo,hi,side*(half-.34),.12,.055);
            for (let j=1; j<lanes; j++) {
              const lateral = road.width * (j/lanes-.5);
              if (!road.oneway && lanes > 1 && j === Math.floor(lanes/2)) {
                stripe(yellow,s,lo,hi,lateral-.12,.13,.057);
                stripe(yellow,s,lo,hi,lateral+.12,.13,.057);
              } else {
                for (let k=Math.floor((phase+lo)/11)*11-phase; k<hi; k+=11) {
                  stripe(white,s,Math.max(lo,k),Math.min(hi,k+4),lateral,.15,.057);
                }
              }
            }
          }
          if (road.width >= 8 && s.length > 24) {
            for (const cross of [ja ? half+1.2 : -1, jb ? s.length-half-1.2 : -1]) {
              if (cross<0) continue;
              for (let q=-half+.85; q<half-.5; q+=1.05) stripe(white,s,cross-1.15,cross+1.15,q,.48,.06);
            }
          }
          phase += s.length;
        }
      }
      layer('人行道缘', 0x909398, verge);
      layer('道路沥青', 0x4a4d52, asphalt, true);
      layer('车道线与人行横道', 0xe3e4da, white);
      layer('双黄线', 0xe5b24e, yellow);
      group.add(createRoadSigns(T, map));
      ctx.scene.add(group);
    },
    update() { for (const m of materials) m.roughness = .84 - .53 * ctx.state.wetness; },
    onRebase() { group.position.set(-ctx.origin.x, 0, -ctx.origin.z); }
  };
}

export function createCityWorld(THREE, ctx, map, createVisuals) {
  const road = new Circuit(THREE, map);
  const landscape = new UrbanGround(map, road);
  const visuals = createVisuals(THREE, ctx, map);
  const streets = createStreets(THREE, ctx, map);
  return { road, landscape, visuals, streets, map, trafficRules: new TrafficRules(map) };
}
