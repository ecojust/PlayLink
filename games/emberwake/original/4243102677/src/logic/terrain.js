// Terrain (§4.4, §5.2): the shape of the land, shared by the sim and the view. createTerrain(rng) draws a
// landscape from rng.terrain. heightAt(x, z) is analytic (value noise, sector blends, fissure grooves, a
// crater), smooth and cheap, so the sim's cell classes, the ground mesh, the scatter's height texture and
// every grounded model sample the very same surface; nothing is baked at a second resolution.
//
// Layout. The camp meadow (≤ TERRAIN.camp m from the fire) is flat at height 0. Past it lies a ring of five
// landscapes, one per 72° sector from a seeded start angle, their borders wobbled by noise and blended over
// TERRAIN.sectorBlend either side:
//   forest 林丘  rolling hills up to 3 m
//   marsh 镜湖   low ground with lakes: a deep centre (solid) inside a shallow rim (slows)
//   frost 霜岭   high rolling ridges (the view lays snow by height and by up-facing slope)
//   crag 岩脊    highlands, 6–8 m plateaus whose steep edges are cliffs (solid) and whose gentle edges are
//                ramps up
//   ember 焰谷   ash flats cut by lava fissures (passable, burning, costly to path, lit)
// Plateaus, lakes and fissures fade out before TERRAIN.features[1], so the portal ring past it is open
// ground in every sector. One meteor crater, a walkable bowl, lies TERRAIN.crater.distance out in a sector
// other than the marsh. Past the world's edge the land rises into hills for the view.
//
// Classes, one per build cell: GROUND, SHALLOW, DEEP, CLIFF, LAVA. Deep water beside dry land is shallow (a
// lake keeps its rim). A cell a body could stand on but that has no way to the fire (a mesa ringed by cliffs,
// an islet) is made solid, so every open cell connects to the fire. corner[i * (N + 1) + j] is the land's height at
// cell corner (i, j), which building reads to keep off slopes; lit[c] marks cells within TERRAIN.lavaLight of lava.
import { WORLD, TERRAIN } from '../config/balance.js';
import { smoothstep, distToSegment } from '../core/math.js';

export const GROUND = 0, SHALLOW = 1, DEEP = 2, CLIFF = 3, LAVA = 4;
export const isSolidClass = (cls) => cls === DEEP || cls === CLIFF;

// Biome ids, the index of each weight biomeAt writes.
export const MEADOW = 0, FOREST = 1, CRAG = 2, MARSH = 3, FROST = 4, EMBER = 5;
export const BIOMES = ['meadow', 'forest', 'crag', 'marsh', 'frost', 'ember'];
// The ring's sectors in order from the start angle.
const RING = [FOREST, MARSH, FROST, CRAG, EMBER];
const SECTOR = (Math.PI * 2) / RING.length;

const TILE = WORLD.tile;
const N = WORLD.size / TILE;
const HALF = WORLD.size / 2;
const LATTICE = 64; // noise lattices wrap every LATTICE cells, so heightAt is defined everywhere

const LAKE_DEPTH = 2.2; // m a lake's bed sinks below the marsh at its centre
const MERE = { distance: [48, 54], radius: 10 }; // the marsh's one sure lake: m from the fire, m across its bowl
const PLATEAU = 4.6; // m a crag plateau rises above the highland around it
const GROOVE = 0.6; // m a fissure's groove sinks
const GROOVE_HALF = 3; // m either side of a fissure's line the groove reaches
const FISSURE_STEP = 2.5; // m between a fissure's points
const EDGE_RISE = [100, 160]; // m (the larger of |x|, |z|) over which the land past the world's edge rises
const RIM = 0.9; // m the crater's rim stands
const CRATER_DRY = 0.4; // m the crater's floor stays above the lakes' surface, at least

// Smooth value noise in [0, 1] over a `cell`-meter lattice, quintic-faded so its slope is smooth too.
function valueNoise(rng, cell) {
  const lattice = new Float32Array(LATTICE * LATTICE);
  for (let k = 0; k < lattice.length; k++) lattice[k] = rng.next();
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, z) => {
    const u = x / cell, v = z / cell;
    const i = Math.floor(u), j = Math.floor(v);
    const fu = fade(u - i), fv = fade(v - j);
    const i0 = i & (LATTICE - 1), i1 = (i + 1) & (LATTICE - 1);
    const j0 = (j & (LATTICE - 1)) * LATTICE, j1 = ((j + 1) & (LATTICE - 1)) * LATTICE;
    const a = lattice[j0 + i0], b = lattice[j0 + i1], c = lattice[j1 + i0], d = lattice[j1 + i1];
    return (a + (b - a) * fu) * (1 - fv) + (c + (d - c) * fu) * fv;
  };
}

// Distance from (x, z) to the polyline `pts` (flat x, z pairs).
function polylineDist(pts, x, z) {
  let best = Infinity;
  for (let k = 0; k + 3 < pts.length; k += 2) best = Math.min(best, distToSegment(x, z, pts[k], pts[k + 1], pts[k + 2], pts[k + 3]));
  return best;
}

export function createTerrain(rng) {
  const start = rng.range(0, Math.PI * 2);
  const hills = valueNoise(rng, 26), detail = valueNoise(rng, 9), ridges = valueNoise(rng, 20);
  const mesas = valueNoise(rng, 24), ramps = valueNoise(rng, 17), lakes = valueNoise(rng, 20);
  const wobble = valueNoise(rng, 40), heights = valueNoise(rng, 30);
  const [f0, f1] = TERRAIN.features;
  const blend = TERRAIN.sectorBlend;
  const sectorCentre = (k) => start + (k + 0.5) * SECTOR;

  // Fissures: lines running out through the ember rift, each a gentle wave about its own bearing.
  const fissures = [];
  const ember = sectorCentre(RING.indexOf(EMBER));
  for (let f = 0; f < TERRAIN.fissures; f++) {
    const bearing = ember + (f - (TERRAIN.fissures - 1) / 2) * 0.26 + rng.range(-0.04, 0.04);
    const amp = rng.range(0.03, 0.06), freq = rng.range(0.1, 0.18), phase = rng.range(0, Math.PI * 2);
    const r0 = TERRAIN.fissureSpan[0] + rng.range(0, 4), r1 = TERRAIN.fissureSpan[1] - rng.range(0, 4);
    const pts = [];
    for (let d = r0; d <= r1; d += FISSURE_STEP) {
      const a = bearing + amp * Math.sin(d * freq + phase);
      pts.push(Math.sin(a) * d, Math.cos(a) * d);
    }
    fissures.push(Float32Array.from(pts));
  }
  const fissureDist = (x, z) => {
    let best = Infinity;
    for (const pts of fissures) best = Math.min(best, polylineDist(pts, x, z));
    return best;
  };

  // The crater, in a sector other than the marsh.
  const craterSector = rng.pick(RING.map((b, k) => k).filter((k) => RING[k] !== MARSH));
  const craterA = sectorCentre(craterSector) + rng.range(-0.2, 0.2);
  const craterD = rng.range(TERRAIN.crater.distance[0], TERRAIN.crater.distance[1]);
  const crater = { x: Math.sin(craterA) * craterD, z: Math.cos(craterA) * craterD, radius: TERRAIN.crater.radius, floor: 0 };

  // The mere: a lake every marsh holds, whatever its noise draws.
  const mereA = sectorCentre(RING.indexOf(MARSH)) + rng.range(-0.15, 0.15);
  const mereD = rng.range(MERE.distance[0], MERE.distance[1]);
  const mere = { x: Math.sin(mereA) * mereD, z: Math.cos(mereA) * mereD };
  const lakeAt = (x, z) => Math.max(smoothstep(0.52, 0.85, lakes(x, z)), smoothstep(MERE.radius, MERE.radius * 0.35, Math.hypot(x - mere.x, z - mere.z)));

  // Writes each ring sector's weight into w (by ring index); two neighbours blend near a border.
  function sectorWeights(x, z, w) {
    w.fill(0);
    let s = (Math.atan2(x, z) - start + (wobble(x, z) - 0.5) * 2 * TERRAIN.wobble) / SECTOR;
    s -= Math.floor(s / RING.length) * RING.length;
    const k = Math.floor(s) % RING.length, frac = s - Math.floor(s);
    const toLow = frac * SECTOR, toHigh = (1 - frac) * SECTOR;
    if (toLow < blend) {
      w[k] = smoothstep(-blend, blend, toLow);
      w[(k + RING.length - 1) % RING.length] = 1 - w[k];
    } else if (toHigh < blend) {
      w[k] = smoothstep(-blend, blend, toHigh);
      w[(k + 1) % RING.length] = 1 - w[k];
    } else w[k] = 1;
  }

  // Height of one landscape at (x, z); `ring` scales its broad shape, `feat` its plateaus, lakes and ridges.
  function shape(biome, x, z, ring, feat) {
    const n = hills(x, z), fine = detail(x, z) - 0.5;
    switch (biome) {
      case FOREST: return ring * (0.2 + 2.3 * n + 0.5 * fine);
      case MARSH: return ring * (-0.15 + 0.5 * (n - 0.5)) - feat * LAKE_DEPTH * lakeAt(x, z);
      case FROST: return ring * (2.2 + 3 * n + 0.4 * fine) + feat * 2.2 * (1 - Math.abs(2 * ridges(x, z) - 1));
      case CRAG: {
        const edge = 0.03 + 0.25 * smoothstep(0.55, 0.8, ramps(x, z)); // narrow edges are cliffs, wide ones ramps
        return ring * (1.6 + 1.4 * n + 0.6 * fine) + feat * PLATEAU * smoothstep(0.5 - edge, 0.5 + edge, mesas(x, z));
      }
      case EMBER: return ring * (0.4 + n + 0.3 * fine);
    }
    throw new Error(`terrain: unknown biome ${biome}`);
  }

  const w = new Float64Array(RING.length);

  // The land before the crater is struck into it.
  function landAt(x, z) {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    let h = edge > EDGE_RISE[0] ? smoothstep(EDGE_RISE[0], EDGE_RISE[1], edge) * (10 + 14 * heights(x, z)) : 0;
    const r = Math.hypot(x, z);
    if (r <= TERRAIN.camp) return h;
    const ring = smoothstep(TERRAIN.camp, TERRAIN.ring, r);
    const feat = ring * ring * (1 - smoothstep(f0, f1, r)); // features come in after the rise
    sectorWeights(x, z, w);
    for (let k = 0; k < RING.length; k++) if (w[k] > 0) h += w[k] * shape(RING[k], x, z, ring, feat);
    if (feat > 0) h -= feat * GROOVE * smoothstep(GROOVE_HALF, 0, fissureDist(x, z));
    return h;
  }
  // The bowl eases the land down to a flat floor, which stays above the lakes' surface.
  crater.floor = Math.max(landAt(crater.x, crater.z) - TERRAIN.crater.depth, TERRAIN.water + CRATER_DRY);

  function heightAt(x, z) {
    const h = landAt(x, z);
    const t = Math.hypot(x - crater.x, z - crater.z) / crater.radius;
    if (t >= 2) return h;
    const bowl = t < 1 ? (1 - t * t) ** 2 : 0;
    return h + (crater.floor - h) * bowl + RIM * Math.exp(-(((t - 1.05) / 0.28) ** 2));
  }

  // Fills out[0..5] with the biome weights at (x, z) (MEADOW … EMBER); they sum to 1.
  function biomeAt(x, z, out) {
    const ring = smoothstep(TERRAIN.camp, TERRAIN.ring, Math.hypot(x, z));
    sectorWeights(x, z, w);
    out[MEADOW] = 1 - ring;
    for (let k = 0; k < RING.length; k++) out[RING[k]] = ring * w[k];
    return out;
  }

  const terrain = { start, heightAt, biomeAt, fissures, crater };
  classify(terrain, fissureDist);
  return terrain;
}

// Sets terrain.cls and lit, one entry per build cell, and terrain.corner, the height at each cell corner.
function classify(terrain, fissureDist) {
  const { heightAt, biomeAt } = terrain;
  const [, f1] = TERRAIN.features;
  const corner = new Float64Array((N + 1) * (N + 1));
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) corner[i * (N + 1) + j] = heightAt(-HALF + TILE * i, -HALF + TILE * j);
  const cls = new Uint8Array(N * N);
  const weights = new Float64Array(BIOMES.length);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const c = i * N + j;
      const x = -HALF + TILE * (i + 0.5), z = -HALF + TILE * (j + 0.5);
      const h00 = corner[i * (N + 1) + j], h01 = corner[i * (N + 1) + j + 1];
      const h10 = corner[(i + 1) * (N + 1) + j], h11 = corner[(i + 1) * (N + 1) + j + 1];
      // The steepest of the four triangles between its corners: a ridge or saddle across the cell is steep
      // though its corners average out level.
      const slope = Math.hypot(Math.max(Math.abs(h10 - h00), Math.abs(h11 - h01)), Math.max(Math.abs(h01 - h00), Math.abs(h11 - h10))) / TILE;
      const depth = TERRAIN.water - heightAt(x, z);
      const r = Math.hypot(x, z);
      if (depth > TERRAIN.deep) cls[c] = DEEP;
      else if (depth > 0) cls[c] = SHALLOW;
      else if (r < f1 && fissureDist(x, z) <= TERRAIN.lavaHalf) cls[c] = LAVA;
      else if (slope > TERRAIN.cliffSlope && biomeAt(x, z, weights)[CRAG] > 0.4) cls[c] = CLIFF;
    }
  }
  shoreRim(cls);
  sealPockets(cls);
  terrain.cls = cls;
  terrain.corner = corner;
  terrain.lit = litNearLava(cls);
}

// A lake keeps a shallow rim where its bank drops steeply: deep water beside dry land turns shallow.
function shoreRim(cls) {
  const dry = (i, j) => i >= 0 && j >= 0 && i < N && j < N && (cls[i * N + j] === GROUND || cls[i * N + j] === LAVA);
  const rim = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (cls[i * N + j] === DEEP && (dry(i + 1, j) || dry(i - 1, j) || dry(i, j + 1) || dry(i, j - 1))) rim.push(i * N + j);
    }
  }
  for (const c of rim) cls[c] = SHALLOW;
}

// Makes solid every open cell with no way to the fire: 8-way steps over open cells, a diagonal one only
// when both cells beside it are open (as the flow field walks).
function sealPockets(cls) {
  const reached = new Uint8Array(N * N);
  const queue = new Int32Array(N * N);
  const origin = (N / 2) * N + N / 2; // the cell at the fire
  let head = 0, tail = 0;
  queue[tail++] = origin;
  reached[origin] = 1;
  const open = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !isSolidClass(cls[i * N + j]);
  while (head < tail) {
    const u = queue[head++];
    const ui = (u / N) | 0, uj = u - ui * N;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const vi = ui + di, vj = uj + dj;
        if ((di === 0 && dj === 0) || !open(vi, vj)) continue;
        if (di !== 0 && dj !== 0 && !(open(vi, uj) && open(ui, vj))) continue;
        const v = vi * N + vj;
        if (reached[v]) continue;
        reached[v] = 1;
        queue[tail++] = v;
      }
    }
  }
  for (let c = 0; c < N * N; c++) {
    if (reached[c] || isSolidClass(cls[c])) continue;
    cls[c] = cls[c] === SHALLOW ? DEEP : CLIFF;
  }
}

function litNearLava(cls) {
  const lit = new Uint8Array(N * N);
  const reach = Math.ceil(TERRAIN.lavaLight / TILE);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (cls[i * N + j] !== LAVA) continue;
      for (let di = -reach; di <= reach; di++) {
        for (let dj = -reach; dj <= reach; dj++) {
          const vi = i + di, vj = j + dj;
          if (vi < 0 || vj < 0 || vi >= N || vj >= N || Math.hypot(di, dj) * TILE > TERRAIN.lavaLight) continue;
          lit[vi * N + vj] = 1;
        }
      }
    }
  }
  return lit;
}

