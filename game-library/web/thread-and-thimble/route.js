// Bounds and landing surfaces are shared by the 3D props and movement.
export const home = { x: -10.8, z: 1.15 };
export const supplies = [
  { id: 'button', x: -4.4, z: -0.45, top: 1.6, zh: '纽扣', en: 'Button' },
  { id: 'thread', x: 1.35, z: 0.05, top: 2.7, zh: '线团', en: 'Thread' },
  { id: 'patch', x: 9.75, z: -0.9, top: 3.95, zh: '补丁', en: 'Patch' },
];

export const platforms = [
  { x: -6.15, z: 0.75, w: 1.55, d: 1.6, top: 0.75, kind: 'button' },
  { x: -4.4, z: -0.45, w: 1.95, d: 1.95, top: 1.6, kind: 'tin' },
  { x: -2.65, z: 0.55, w: 1.5, d: 1.55, top: 0.85, kind: 'step' },
  { x: -0.95, z: 0.55, w: 1.5, d: 1.65, top: 1.75, kind: 'spool' },
  { x: 1.35, z: 0.05, w: 2, d: 1.85, top: 2.7, kind: 'spool' },
  { x: 3.5, z: -0.22, w: 2.5, d: 1.05, top: 2.75, kind: 'ribbon' },
  { x: 5.6, z: -0.55, w: 2.1, d: 1.65, top: 2.8, kind: 'cushion' },
  { x: 7.6, z: -0.7, w: 1.6, d: 1.6, top: 3.35, kind: 'cushion' },
  { x: 9.75, z: -0.9, w: 2.35, d: 1.9, top: 3.95, kind: 'cushion' },
];

function inside(p, x, z, margin = 0) {
  const centerZ = p.kind === 'ribbon' ? p.z - (x - p.x) * 0.23 : p.z;
  return Math.abs(x - p.x) < p.w / 2 + margin && Math.abs(z - centerZ) < p.d / 2 + margin;
}

const house = { x: -10.5, z: -1.18, w: 2.75, d: 1.75 };

export function newRun(surface) {
  return { ...home, y: surface(home.x, home.z), vy: 0, grounded: true, found: new Set(), facing: 1 };
}

export function advance(player, input, dt, surface) {
  const speed = 4.3 / Math.max(1, Math.hypot(input.x, input.z));
  const nextX = Math.max(-12, Math.min(12, player.x + input.x * speed * dt));
  const nextZ = Math.max(-2.55, Math.min(2.8, player.z + input.z * speed * dt));
  const active = platforms.filter(p => p.kind !== 'ribbon' || player.found.has('thread'));
  if (input.jump && player.grounded) {
    player.vy = 6.15;
    player.grounded = false;
  }
  // High sides are solid. The feet must clear the top before entering.
  const blocked = (x, z) => inside(house, x, z) || active.some(p => inside(p, x, z) && p.top > player.y + 0.14);
  if (!blocked(nextX, player.z)) player.x = nextX;
  if (!blocked(player.x, nextZ)) player.z = nextZ;
  if (input.x !== 0) player.facing = Math.sign(input.x);
  player.vy -= 13 * dt;
  const previousY = player.y;
  player.y += player.vy * dt;
  const floor = active.reduce((h, p) =>
    inside(p, player.x, player.z, 0.02) && p.top <= previousY + 0.14 ? Math.max(h, p.top) : h,
  surface(player.x, player.z));
  player.grounded = player.vy <= 0 && player.y <= floor;
  if (player.grounded) {
    player.y = floor;
    player.vy = 0;
  }
}

export function nearby(player) {
  return supplies.find(p => !player.found.has(p.id) && Math.hypot(p.x - player.x, p.z - player.z) < 0.94 &&
    Math.abs(p.top - player.y) < 0.32 && player.grounded);
}

export const atHome = p => Math.hypot(p.x - home.x, p.z - home.z) < 1.1 && p.y < 0.65;
