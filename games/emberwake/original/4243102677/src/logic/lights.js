// Gameplay lights (§4.2): the heart fire, lit braziers, the temple, the smithy's forge, the player's torch or gear glow.
// The same sources keep the darkness away and are handed to the renderer.
import { BUILDINGS, CONSUMABLES } from '../config/content.js';

const COLOR = { fire: 0xffa040, brazier: 0xff9a3c, temple: 0xbfd6ff, smithy: 0xff8a3c, torch: 0xffb060, gear: 0xcfe8ff };

// Light around the player: a lit torch plus any light bonus from gear.
export const playerLight = (p) => (p.torchLit ? CONSUMABLES.torch.lightRadius : 0) + p.stats.light;

// Light radius a building gives right now: its lightRadius, a brazier's only while lit (0 for most buildings).
function buildingLight(b) {
  if (b.type === 'brazier' && !b.lit) return 0;
  return BUILDINGS[b.type].lightRadius ?? 0;
}

export function lights(sim) {
  const { fire, buildings, player } = sim.world;
  const out = [{ x: fire.x, z: fire.z, radius: fire.radius, color: COLOR.fire, kind: 'fire' }];
  for (const b of buildings.values()) {
    const radius = buildingLight(b);
    if (radius > 0) out.push({ x: b.x, z: b.z, radius, color: COLOR[b.type], kind: b.type });
  }
  const radius = player.alive ? playerLight(player) : 0;
  if (radius > 0) {
    const kind = player.torchLit ? 'torch' : 'gear';
    out.push({ x: player.x, z: player.z, radius, color: COLOR[kind], kind });
  }
  return out;
}

// True when (x, z) lies inside any world light (the fire, braziers, the temple, the smithy, lava's glow). Allocation-free.
export function inWorldLight(sim, x, z) {
  const { fire, buildings } = sim.world;
  if (sim.grid.litAt(x, z)) return true;
  if ((x - fire.x) ** 2 + (z - fire.z) ** 2 <= fire.radius ** 2) return true;
  for (const b of buildings.values()) {
    const r = buildingLight(b);
    if (r > 0 && (x - b.x) ** 2 + (z - b.z) ** 2 <= r * r) return true;
  }
  return false;
}
