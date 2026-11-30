// Spike trap 尖刺陷阱 (§5.3, 1 × 1, walkable): a low timber frame round a dark pit bristling with
// fire-hardened stakes, every other one tipped with a knapped flint point lashed on with twine.
// Two draw calls: the frame and the stake bed, which play('trigger') jolts up out of the pit.
// Heavy damage (worn out by triggers) swaps in a bed of snapped and fallen stakes.
import { createRng } from '../../core/rng.js';
import { jitter, place } from '../kit.js';
import { BuildingModel, OneShot, ease } from './building.js';
import { Builder, cached, chamferBox, footShade, log, ring, smoothSeams, tip } from './builder.js';
import { bark, endgrain, timber } from './fittings.js';
import { LAYER } from './surface.js';

const BARK = 0x6a4e37;
const STAKE = 0x8a6947; // debarked, fire-hardened
const CUT = 0xb3966d;
const FLINT = { color: 0x5b6068, layer: LAYER.stone, rough: 0.2, metal: 0.2 };
const TWINE = { color: 0x94804f, layer: LAYER.rope, rough: 0.95 };
const BURIED = 0.24; // stake feet sit this far below ground, so the jolt never shows them
const JOLT = 0.16; // metres the stakes thrust up on a trigger

function buildFrame() {
  const rng = createRng(310);
  const b = new Builder();
  // Packed dark earth in the pit.
  b.add(chamferBox(1.62, 0.05, 1.62, 0.02, { density: 0.7 }), { color: 0x2b221b, layer: LAYER.stone, rough: 1 });
  // Four squared beams, crossing log-cabin style at the corners.
  const beam = (rng) => ({ ...timber(rng, BARK), paint: footShade });
  for (const s of [-1, 1]) {
    const alongX = chamferBox(1.98, 0.13, 0.17, 0.03, { density: 0.9, offset: [rng.next(), 0], along: 'x' });
    b.add(place(alongX, [0, 0.06, s * 0.82], [0, 0, rng.range(-0.02, 0.02)]), beam(rng));
    const alongZ = chamferBox(0.17, 0.13, 1.98, 0.03, { density: 0.9, offset: [0, rng.next()], along: 'z' });
    b.add(place(alongZ, [s * 0.82, 0.15, 0], [rng.range(-0.02, 0.02), 0, 0]), beam(rng));
  }
  // Sharpened corner posts, lashed where the beams cross.
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const post = smoothSeams(jitter(log(0.075, 0.34, { top: 0.068, segments: 7, rows: 2, open: true }), 0.008, rng.int(1, 999), 5));
    b.add(place(post, [x * 0.82, 0, z * 0.82]), { ...bark(rng, BARK), paint: footShade });
    b.add(place(tip(0.068, 0.12, { segments: 6, dx: rng.range(-0.02, 0.02) }), [x * 0.82, 0.34, z * 0.82]), timber(rng, CUT));
    for (const y of [0.25, 0.285]) b.add(place(ring(0.08, 0.015, { tubular: 10, radial: 4 }), [x * 0.82, y, z * 0.82]), TWINE);
  }
  return b.build({ ground: false });
}

// 5 × 5 stakes bristling outward from the middle, every other one flint-tipped; `broken` snaps some
// and knocks a few flat.
function buildStakes(broken) {
  const rng = createRng(broken ? 347 : 330);
  const b = new Builder();
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const x = (i - 2) * 0.25 + rng.range(-0.03, 0.03);
      const z = (j - 2) * 0.25 + rng.range(-0.03, 0.03);
      const radius = rng.range(0.045, 0.055);
      const flint = (i + j) % 2 === 0;
      const lean = [x * 0.75 + rng.range(-0.08, 0.08), z * 0.75 + rng.range(-0.08, 0.08)];
      const fate = broken ? rng.next() : 1;
      if (fate < 0.2) {
        // Knocked flat on the pit floor.
        const length = rng.range(0.34, 0.44);
        const lying = log(radius, length, { top: radius * 0.8, segments: 6, rows: 1 }).translate(0, -length / 2, 0);
        b.add(place(lying.rotateX(Math.PI / 2 - 0.05).rotateY(rng.range(0, 6.3)), [x * 0.8, 0.03 + radius, z * 0.8]), timber(rng, STAKE), endgrain(rng, CUT));
        continue;
      }
      const snapped = fate < 0.55;
      const height = BURIED + (snapped ? rng.range(0.08, 0.16) : rng.range(0.26, 0.38));
      const parts = [[log(radius, height, { top: radius * 0.9, segments: 6, rows: 1, open: true }), timber(rng, STAKE)]];
      if (snapped) {
        parts.push([place(tip(radius * 0.6, rng.range(0.05, 0.09), { segments: 4, dx: radius * 0.4 }), [radius * 0.2, height, 0]), timber(rng, CUT)]);
      } else if (flint) {
        // A knapped flint head bound on with twine.
        parts.push([place(tip(radius * 1.05, rng.range(0.15, 0.19), { segments: 4 }), [0, height, 0], [0, rng.range(0, 1.5), 0]), FLINT]);
        parts.push([place(ring(radius * 0.98, 0.014, { tubular: 8, radial: 3 }), [0, height - 0.02, 0]), TWINE]);
      } else {
        parts.push([place(tip(radius * 0.92, rng.range(0.14, 0.18), { segments: 5, dx: rng.range(-0.01, 0.01) }), [0, height, 0]), timber(rng, CUT)]);
      }
      for (const [g, style] of parts) b.add(place(g, [x, -BURIED, z], [lean[1], 0, -lean[0]]), style);
    }
  }
  return b.build();
}

const frameGeometry = cached(buildFrame);
const stakeGeometry = cached(buildStakes);

class SpikesModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: 0.5, radius: 1, footprint: 1 });
    this.addMesh(frameGeometry());
    this.broken = false;
    this.stakes = this.addMesh(stakeGeometry(false));
    this.prebuildWreckage();
    this.trigger = new OneShot();
  }

  // The worn-out trap shows snapped and fallen stakes (no rubble ring: it would litter the frame).
  onDamage(d) {
    const broken = d >= 0.66;
    if (broken === this.broken) return;
    this.broken = broken;
    this.stakes.geometry = stakeGeometry(broken);
  }

  // trigger: the stakes thrust up in a blink and sink back.
  play(name, opts = {}) {
    if (name !== 'trigger') return super.play(name, opts);
    this.trigger.start(opts.duration ?? 0.5, opts.onDone);
  }

  update(dt) {
    super.update(dt);
    if (!this.trigger.active) return;
    const k = this.trigger.step(dt);
    const up = k < 0.1 ? ease.outCubic(k / 0.1) : 1 - ease.inOut((k - 0.1) / 0.9);
    this.stakes.position.y = JOLT * up;
  }
}

export const createSpikes = (opts) => new SpikesModel(opts);
