// Distances are in world units, angles use +Z as forward, and all timers are in seconds.
export const NIGHT_GOAL = 5;
export const DAY_LENGTH = 95;
export const WORLD_RADIUS = 25;

export const ROLES = {
  warden: { label: '守林人', skill: '裂地斩', description: '体力充沛，一斧击退周围兽群。' },
  ranger: { label: '游侠', skill: '连珠箭', description: '步履轻捷，箭矢追击远处的敌人。' },
  sage: { label: '薪火师', skill: '回春焰', description: '唤起火光，修复篝火并恢复生命。' },
};
export const RECIPES = {
  tower: { label: '箭塔', cost: { wood: 5, stone: 3 }, description: '自动射击靠近的敌人。' },
  shrine: { label: '圣堂', cost: { wood: 4, stone: 5 }, description: '脉动的圣光治疗附近的守林者与篝火。' },
  wall: { label: '木栅', cost: { wood: 3 }, description: '吸引经过的怪物，为箭塔争取时间。' },
  salve: { label: '草药膏', cost: { berries: 2 }, description: '制作一份药膏，使用后恢复 35 生命。' },
  torch: { label: '松脂火把', cost: { wood: 2, berries: 1 }, description: '制作一支火把，点燃后增强攻击 30 秒。' },
};
const MATERIALS = { wood: '木材', stone: '石料', berries: '浆果' };
const HARVEST = { tree: ['wood', '伐木', 2], rock: ['stone', '采石', 2], bush: ['berries', '摘取浆果', 2] };
const BUILD_HP = { wall: 95, tower: 65, shrine: 60 };
const DIFFICULTY = { easy: 0.7, normal: 1, hard: 1.35 };
const ENEMY = {
  wolf: { hp: 14, speed: 2, damage: 4, xp: 3 },
  brute: { hp: 36, speed: 1.2, damage: 8, xp: 6 },
  wraith: { hp: 19, speed: 2.65, damage: 5, xp: 4 },
  nightlord: { hp: 136, speed: 1.65, damage: 12, xp: 30 },
};
const NIGHT_WARNINGS = [
  '林缘传来狼嚎，守住火堆。',
  '沉重的脚步穿过雾林，石皮巨兽正在逼近。',
  '幽影钻出林雾，留意疾行的夜魂。',
  '四周的林鸟同时惊飞，兽群倾巢而出。',
  '枝冠掩住月光，林魇之王踏上了营地小径。',
];
// Two clearings around the starting camp stay available when resources regrow.
const CAMP_CLEARINGS = [{ x: 1.9, z: 3.3 }, { x: -4.3, z: 0 }];
const reach = 3.25;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
function announce(s, message, ok = true) {
  s.notice = message;
  s.noticeId++;
  return { ok, message };
}
function addNode(s, kind, x, z) {
  s.nodes.push({ id: 'node-' + s.serial++, kind, x, z, amount: kind === 'tree' ? 4 : 3 });
}
function scatterNodes(s, count) {
  for (let tries = 0, placed = 0; tries < count * 10 && placed < count; tries++) {
    const a = random(s) * Math.PI * 2;
    const r = Math.sqrt(24 * 24 * random(s));
    const spot = { x: Math.sin(a) * r, z: Math.cos(a) * r };
    if (r < 5 || CAMP_CLEARINGS.some(p => distance(p, spot) < 2.2)) continue;
    if (s.nodes.concat(s.structures).some(o => distance(o, spot) < 2.3)) continue;
    const roll = random(s);
    addNode(s, roll < .57 ? 'tree' : roll < .83 ? 'rock' : 'bush', spot.x, spot.z);
    placed++;
  }
}

export function createRun(seed = Date.now(), options = {}) {
  const role = Object.hasOwn(ROLES, options.role) ? options.role : 'warden';
  const difficulty = Object.hasOwn(DIFFICULTY, options.difficulty) ? options.difficulty : 'normal';
  const hp = role === 'warden' ? 120 : 95;
  const s = {
    rng: seed >>> 0, serial: 1, difficulty, role, phase: 'day', day: 1, timeLeft: DAY_LENGTH,
    player: { id: 'player', x: 0, z: 2.7, angle: 0, moving: false, swing: 0, hp, maxHp: hp,
      role, xp: 0, xpNext: 12, level: 1, cooldown: 0, skillCooldown: 0, torchTime: 0, guarding: false },
    fire: { id: 'fire', kind: 'fire', x: 0, z: 0, hp: 100, maxHp: 100 },
    inventory: { wood: 2, stone: 1, berries: 1, salve: 0, torch: 0 },
    nodes: [], structures: [], enemies: [], shots: [], kills: 0, targetId: null,
    notice: '', noticeId: 0, waveRemaining: 0, spawnClock: 0, waveElapsed: 0,
  };
  addNode(s, 'tree', -2.2, 3.4);
  addNode(s, 'rock', 3.8, 1.5);
  addNode(s, 'bush', 1.4, 5.6);
  scatterNodes(s, 78);
  s.targetId = nearest(s)?.id ?? null;
  return s;
}

function bestWithin(origin, list, range) {
  let best = null;
  for (const o of list) {
    const d = distance(origin, o);
    if (d <= range) {
      range = d;
      best = o;
    }
  }
  return best;
}
function describe(o) {
  const label = o.kind in HARVEST ? HARVEST[o.kind][1] : o.kind === 'fire' ? '添柴' : '攻击';
  return { id: o.id, kind: o.kind, x: o.x, z: o.z, label };
}
function interactable(s) {
  const p = s.player;
  const enemy = bestWithin(p, s.enemies, attackRange(s));
  if (enemy) return enemy;
  const node = bestWithin(p, s.nodes, reach);
  if (distance(p, s.fire) <= reach && (!node || (s.fire.hp <= 80 && s.inventory.wood >= 1 && distance(p, s.fire) < distance(p, node)))) return s.fire;
  return node;
}
export function nearest(s) {
  const o = interactable(s);
  return o ? describe(o) : null;
}
function gainXp(s, amount) {
  const p = s.player;
  p.xp += amount;
  if (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext += 5;
    p.maxHp += 6;
    p.hp = Math.min(p.maxHp, p.hp + 18);
    announce(s, '守林经验提升 · 等级 ' + p.level);
  }
}
function attackRange(s) {
  return s.role === 'ranger' ? 6.5 : reach;
}
function trace(s, from, to) {
  s.shots.push({ x: from.x, z: from.z, tx: to.x, tz: to.z, life: .19 });
}
function strike(s, enemy, amount) {
  enemy.hp -= amount;
  if (enemy.hp > 0) {
    if (enemy.kind === 'nightlord' && !enemy.enraged && enemy.hp <= enemy.maxHp * .5) {
      enemy.enraged = true;
      announce(s, '林魇之王怒吼 · 赤焰沿枝冠燃起');
    }
    return;
  }
  s.enemies.splice(s.enemies.indexOf(enemy), 1);
  s.kills++;
  gainXp(s, ENEMY[enemy.kind].xp);
  if (enemy.kind === 'nightlord') {
    s.fire.hp = Math.min(s.fire.maxHp, s.fire.hp + 30);
    announce(s, '枝冠化作余烬 · 林魇之王倒下，篝火重燃');
  }
}
function interact(s, id) {
  const p = s.player;
  if (p.cooldown > 0) return { ok: false, message: '' };
  const target = id ? s.enemies.find(o => o.id === id) ?? s.nodes.find(o => o.id === id) ?? (id === 'fire' ? s.fire : null) : interactable(s);
  if (!target) return { ok: false, message: '' };
  const enemy = Object.hasOwn(ENEMY, target.kind);
  if (distance(p, target) > (enemy ? attackRange(s) : reach)) return { ok: false, message: '再靠近一些' };
  p.angle = Math.atan2(target.x - p.x, target.z - p.z);
  p.cooldown = .5;
  if (target === s.fire) {
    if (s.fire.hp >= s.fire.maxHp - 1) return announce(s, '篝火正旺', false);
    if (s.inventory.wood < 1) return announce(s, '添柴需要 1 木材', false);
    s.inventory.wood--;
    s.fire.hp = Math.min(s.fire.maxHp, s.fire.hp + 18);
    p.swing = .35;
    return announce(s, '投入木材 · 薪火复燃');
  }
  p.swing = .35;
  if (enemy) {
    if (s.role === 'ranger') trace(s, p, target);
    strike(s, target, 9 + p.level * 2 + (p.torchTime > 0 ? 7 : 0));
    return { ok: true, message: '' };
  }
  const [item, , yieldCount] = HARVEST[target.kind];
  target.amount--;
  if (target.amount === 0) s.nodes.splice(s.nodes.indexOf(target), 1);
  s.inventory[item] += yieldCount;
  announce(s, MATERIALS[item] + ' +' + yieldCount);
  gainXp(s, 1);
  return { ok: true, message: s.notice };
}

function buildingSpot(s) {
  const p = s.player;
  for (const offset of [0, .65, -.65, 1.3, -1.3, 2.1, -2.1, Math.PI]) {
    const a = p.angle + offset;
    const spot = { x: p.x + Math.sin(a) * 2.7, z: p.z + Math.cos(a) * 2.7 };
    const r = Math.hypot(spot.x, spot.z);
    if (r > WORLD_RADIUS - 1 || r < 2.7) continue;
    if (s.structures.some(b => distance(b, spot) < 2.7) || s.nodes.some(n => distance(n, spot) < 1.65)) continue;
    return spot;
  }
  return CAMP_CLEARINGS.find(spot =>
    distance(p, spot) <= 4.5 && s.structures.every(b => distance(b, spot) >= 2.7)
  ) ?? null;
}
function craft(s, kind) {
  const recipe = RECIPES[kind];
  const isBuilding = Object.hasOwn(BUILD_HP, kind);
  for (const [item, quantity] of Object.entries(recipe.cost)) {
    if (s.inventory[item] < quantity) return announce(s, MATERIALS[item] + '不足 · 需要 ' + quantity, false);
  }
  const spot = isBuilding ? buildingSpot(s) : null;
  if (isBuilding && !spot) return announce(s, '附近没有空地', false);
  for (const [item, quantity] of Object.entries(recipe.cost)) s.inventory[item] -= quantity;
  if (isBuilding) {
    const hp = BUILD_HP[kind];
    s.structures.push({ id: 'build-' + s.serial++, kind, ...spot, hp, maxHp: hp, cooldown: .4 });
  } else {
    s.inventory[kind]++;
  }
  announce(s, recipe.label + (isBuilding ? '已建成' : '已制成'));
  gainXp(s, isBuilding ? 4 : 2);
  return { ok: true, message: s.notice };
}
function use(s, name) {
  const item = { eat: 'berries', heal: 'salve', equipTorch: 'torch' }[name];
  if (s.inventory[item] < 1) return announce(s, '背包中没有' + (MATERIALS[item] || RECIPES[item].label), false);
  const p = s.player;
  if (item !== 'torch' && p.hp >= p.maxHp) return announce(s, '生命已满', false);
  if (item === 'torch' && p.torchTime > 0) return announce(s, '火把仍在燃烧', false);
  s.inventory[item]--;
  if (item === 'torch') {
    p.torchTime = 30;
    return announce(s, '火把点燃 · 攻击增强');
  }
  p.hp = Math.min(p.maxHp, p.hp + (item === 'salve' ? 35 : 12));
  return announce(s, '恢复生命');
}
function activateSkill(s) {
  const p = s.player;
  if (p.skillCooldown > 0) return announce(s, '技能恢复中', false);
  if (s.role === 'sage') {
    p.hp = Math.min(p.maxHp, p.hp + 25);
    s.fire.hp = Math.min(s.fire.maxHp, s.fire.hp + 22);
    trace(s, p, s.fire);
  } else {
    const range = s.role === 'ranger' ? 15 : 5.5;
    const targets = s.enemies.filter(e => distance(p, e) <= range).sort((a, b) => distance(p, a) - distance(p, b));
    if (!targets.length) return announce(s, '射程内没有敌人', false);
    for (const e of targets.slice(0, s.role === 'ranger' ? 4 : targets.length)) {
      if (s.role === 'ranger') trace(s, p, e);
      else {
        const angle = Math.atan2(e.x - p.x, e.z - p.z);
        e.x += Math.sin(angle) * 2;
        e.z += Math.cos(angle) * 2;
      }
      strike(s, e, 20 + p.level * 3);
    }
  }
  p.swing = .35;
  p.skillCooldown = 12;
  return announce(s, ROLES[s.role].skill);
}
function startNight(s) {
  if (s.phase !== 'day') return { ok: false, message: '' };
  s.phase = 'night';
  s.waveRemaining = Math.ceil((4 + s.day * 2) * DIFFICULTY[s.difficulty]);
  s.spawnClock = .1;
  s.waveElapsed = 0;
  s.timeLeft = s.waveRemaining * spawnInterval(s);
  return announce(s, '第 ' + s.day + ' 夜 · ' + NIGHT_WARNINGS[s.day - 1]);
}
export function action(s, name, target) {
  if (s.phase !== 'day' && s.phase !== 'night') return { ok: false, message: '' };
  if (Object.hasOwn(RECIPES, name)) return craft(s, name);
  switch (name) {
    case 'interact': return interact(s, typeof target === 'object' && target ? target.id : target);
    case 'night': return startNight(s);
    case 'skill': return activateSkill(s);
    case 'eat': case 'heal': case 'equipTorch': return use(s, name);
    default: return { ok: false, message: '' };
  }
}

function spawnInterval(s) {
  return 2.65 - s.day * .15;
}
function spawn(s) {
  const angle = random(s) * Math.PI * 2;
  const roll = random(s);
  let kind = s.day >= 2 && roll < .2 ? 'brute' : s.day >= 3 && roll > .75 ? 'wraith' : 'wolf';
  if (s.day === NIGHT_GOAL && s.waveRemaining === 3) {
    kind = 'nightlord';
    announce(s, '枝冠现身 · 林魇之王来了');
  }
  const hp = Math.ceil((ENEMY[kind].hp + (s.day - 1) * 2) * DIFFICULTY[s.difficulty]);
  s.enemies.push({ id: 'foe-' + s.serial++, kind, x: Math.sin(angle) * 23, z: Math.cos(angle) * 23,
    angle: angle + Math.PI, hp, maxHp: hp, cooldown: .35, enraged: false });
}
function advanceEnemy(s, e, dt) {
  const spec = ENEMY[e.kind];
  const p = s.player;
  const nearbyWall = bestWithin(e, s.structures, 3.1);
  const target = distance(e, p) < 3.6 ? p : nearbyWall || s.fire;
  const d = distance(e, target);
  const radius = target === s.fire ? 1.9 : 1.4;
  e.angle = Math.atan2(target.x - e.x, target.z - e.z);
  e.cooldown = Math.max(0, e.cooldown - dt);
  if (d > radius) {
    const travel = Math.min(d - radius, dt * spec.speed * (e.enraged ? 1.5 : 1));
    e.x += Math.sin(e.angle) * travel;
    e.z += Math.cos(e.angle) * travel;
  } else if (e.cooldown <= 0) {
    const damage = spec.damage * DIFFICULTY[s.difficulty];
    target.hp = Math.max(0, target.hp - (target === p && p.guarding ? damage * .35 : damage));
    e.cooldown = e.enraged ? 1 : 1.6;
    if (target.hp <= 0 && target !== p && target !== s.fire) s.structures.splice(s.structures.indexOf(target), 1);
  }
}
function advanceStructure(s, b, dt) {
  b.cooldown = Math.max(0, b.cooldown - dt);
  if (b.cooldown > 0) return;
  if (b.kind === 'tower') {
    const target = bestWithin(b, s.enemies, 10.5);
    if (!target) return;
    trace(s, b, target);
    strike(s, target, 7);
    b.cooldown = 1;
  } else if (b.kind === 'shrine') {
    for (const o of [s.player, s.fire]) {
      if (distance(o, b) <= 8) o.hp = Math.min(o.maxHp, o.hp + 2);
    }
    b.cooldown = 2.5;
  }
}
function endPhase(s) {
  if (s.player.hp <= 0 || s.fire.hp <= 0) {
    s.phase = 'lost';
    announce(s, s.player.hp <= 0 ? '守林者倒下了' : '最后一簇薪火熄灭了');
  } else if (s.phase === 'day' && s.timeLeft <= 0) {
    startNight(s);
  } else if (s.phase === 'night' && s.waveRemaining === 0 && s.enemies.length === 0) {
    if (s.day === NIGHT_GOAL) {
      s.phase = 'won';
      announce(s, '长夜已尽 · 林地重获黎明');
    } else {
      s.day++;
      s.phase = 'day';
      s.timeLeft = DAY_LENGTH;
      gainXp(s, 5);
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 12);
      scatterNodes(s, Math.min(18, 82 - s.nodes.length));
      announce(s, '黎明将至 · 第 ' + s.day + ' 日');
    }
  }
  if (s.phase === 'lost' || s.phase === 'won') {
    s.player.moving = false;
    s.player.swing = 0;
    s.targetId = null;
  }
}

function tick(s, dt, input) {
  const p = s.player;
  p.guarding = !!input.guard;
  const speed = (s.role === 'ranger' ? 6.5 : 5.6) * (p.guarding ? .5 : 1);
  const dx = Number.isFinite(input.x) ? input.x : 0;
  const dz = Number.isFinite(input.z) ? input.z : 0;
  const magnitude = Math.hypot(dx, dz);
  p.moving = magnitude > .05;
  if (p.moving) {
    p.angle = Math.atan2(dx, dz);
    p.x += dx / Math.max(1, magnitude) * speed * dt;
    p.z += dz / Math.max(1, magnitude) * speed * dt;
    const r = Math.hypot(p.x, p.z);
    if (r > WORLD_RADIUS) {
      p.x *= WORLD_RADIUS / r;
      p.z *= WORLD_RADIUS / r;
    }
  }
  for (const key of ['cooldown', 'swing', 'skillCooldown', 'torchTime']) p[key] = Math.max(0, p[key] - dt);
  if (input.act) interact(s, input.targetId);
  for (const b of s.structures) advanceStructure(s, b, dt);
  for (const shot of s.shots) shot.life -= dt;
  s.shots = s.shots.filter(shot => shot.life > 0);
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  if (s.phase === 'night') {
    s.waveElapsed += dt;
    s.fire.hp = Math.max(0, s.fire.hp - dt * .16);
    s.spawnClock -= dt;
    if (s.waveRemaining > 0 && s.spawnClock <= 0) {
      spawn(s);
      s.waveRemaining--;
      s.spawnClock += spawnInterval(s);
    }
    for (const e of s.enemies) advanceEnemy(s, e, dt);
  }
  s.targetId = interactable(s)?.id ?? null;
  endPhase(s);
}

export function step(s, seconds, input = {}) {
  // Bound background-tab catch-up and substep to keep collisions and cooldowns frame-rate independent.
  let remaining = Number.isFinite(seconds) ? Math.min(seconds, .25) : 0;
  while (remaining > 1e-8 && (s.phase === 'day' || s.phase === 'night')) {
    const dt = Math.min(remaining, 1 / 30);
    tick(s, dt, input);
    remaining -= dt;
  }
  return s;
}
