// Court coordinates are metres. Team 0 wears blue, team 1 wears red.
export const RIM_X = 12.425;
const RIM_Y = 3.05;
const ROLES = ['控球后卫', '得分后卫', '小前锋', '大前锋', '中锋'];
const NAMES = [
  ['林川', '江澈', '周航', '许峥', '沈岳'],
  ['陆扬', '秦野', '方锐', '韩岩', '程峰']
];
const NUMBERS = [
  [3, 11, 7, 21, 34],
  [1, 8, 13, 25, 32]
];
const LANES = [0, -5.7, 5.7, -3.1, 2.6];
const ARC = [5.0, 8.3, 8.3, 9.8, 11.2];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hoop = (s, t) => ({ x: s.attack[t] * RIM_X, z: 0 });
export const attackDirection = (s, t) => s.attack[t];
const teamPlayers = (s, t) => s.players.slice(5 * t, 5 * t + 5);

function random(s) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
function event(s, type, text, team, points = 0) {
  const e = { id: ++s.sequence, type, text, team, points };
  s.events.push(e);
  if (s.events.length > 64) s.events.shift();
  s.feedback = text;
}
function emptyStats() {
  return {
    fgm: 0,
    fga: 0,
    threes: 0,
    threeAttempts: 0,
    rebounds: 0,
    assists: 0,
    steals: 0,
    blocks: 0,
    turnovers: 0,
    passes: 0,
    dunks: 0
  };
}
function makePlayer(id) {
  const team = Math.floor(id / 5),
    slot = id % 5;
  return {
    id,
    team,
    slot,
    number: NUMBERS[team][slot],
    name: NAMES[team][slot],
    role: ROLES[slot],
    x: 0,
    z: 0,
    y: 0,
    vx: 0,
    vz: 0,
    facing: 0,
    action: 'idle',
    actionTime: 0,
    jumpTime: 0,
    jumpLength: 0,
    stamina: 1,
    cooldown: 0,
    boost: 0,
    burstX: 0,
    burstZ: 0,
    guardTime: 0
  };
}
function arm(p, action, time, jump = 0) {
  p.action = action;
  p.actionTime = time;
  if (jump) {
    p.jumpTime = time;
    p.jumpLength = time;
    p.jumpHeight = jump;
  }
}
function hold(s, p) {
  Object.assign(s.ball, { mode: 'held', owner: p.id, flight: null });
  s.possession = p.team;
  s.charge = 0;
  s.charging = -1;
  s.gatherSprint = false;
  s.holdTime = 0;
  s.catchShoot = false;
  if (!s.demo && (p.team === 0 || s.twoPlayer)) s.controlled[p.team] = p.id;
}
function inbound(s, team, text, opening = false) {
  s.phase = 'inbound';
  s.phaseTime = opening ? 1.15 : 0.85;
  s.possession = team;
  s.shotClock = 24;
  s.assist = null;
  s.possessionTime = 0;
  const d = s.attack[team];
  for (const p of s.players) {
    const offense = p.team === team;
    const spot = offense ? [-10, -4.1, -2.6, -0.4, 1.4] : [-5.0, -0.7, 1.8, 4.0, 5.9];
    p.x = spot[p.slot] * d;
    p.z = LANES[p.slot] * (offense ? 0.82 : 0.72);
    p.y = 0;
    p.vx = 0;
    p.vz = 0;
    p.boost = 0;
    p.jumpTime = 0;
    p.actionTime = 0;
    p.cooldown = 0.35;
    p.action = 'idle';
    p.facing = Math.atan2(offense ? d : -d, 0);
  }
  hold(s, s.players[team * 5]);
  s.aiTime = 0.24;
  if (text) event(s, 'inbound', text, team);
  heldPosition(s);
}
function heldPosition(s) {
  const p = s.players[s.ball.owner];
  if (!p) return;
  const reach = s.charging === p.id ? 0.2 : 0.38;
  const bounce = s.phase === 'live' && s.charging !== p.id;
  s.ball.x = p.x + Math.sin(p.facing) * reach + Math.cos(p.facing) * 0.18;
  s.ball.z = p.z + Math.cos(p.facing) * reach - Math.sin(p.facing) * 0.18;
  s.ball.y =
    p.y + (s.charging === p.id ? 1.84 : bounce ? 0.28 + 0.86 * Math.abs(Math.sin(s.elapsed * 7.8)) : 1.05);
}
export function createMatch({
  quarterSeconds = 120,
  overtimeSeconds = 60,
  twoPlayer = false,
  seed = 1,
  demo = false
} = {}) {
  const duration = (v, def) => (Number.isFinite(v) ? clamp(v, 1, 720) : def);
  quarterSeconds = duration(quarterSeconds, 120);
  overtimeSeconds = duration(overtimeSeconds, 60);
  const s = {
    quarterSeconds,
    overtimeSeconds,
    twoPlayer: !!twoPlayer,
    demo: !!demo,
    rng: Number(seed) >>> 0,
    players: Array.from({ length: 10 }, (_, id) => makePlayer(id)),
    ball: { x: 0, y: 1, z: 0, owner: -1, mode: 'held', flight: null },
    possession: 0,
    controlled: demo ? [-1, -1] : [0, twoPlayer ? 5 : -1],
    attack: [1, -1],
    quarter: 1,
    clock: quarterSeconds,
    shotClock: 24,
    score: [0, 0],
    stats: [emptyStats(), emptyStats()],
    phase: 'inbound',
    phaseTime: 0,
    elapsed: 0,
    sequence: 0,
    events: [],
    feedback: '',
    lastInput: [{}, {}],
    suppressed: [{}, {}],
    charge: 0,
    charging: -1,
    aiTime: 0,
    assist: null,
    holdTime: 0,
    possessionTime: 0
  };
  inbound(s, 0, '首节开始，蓝鲸开球', true);
  return s;
}
export function shotMeter(s) {
  const p = s.players[s.charging];
  const ideal = p ? 0.62 + 0.08 * (1 - p.stamina) : 0.62;
  return { active: !!p, value: clamp(s.charge / 1.05, 0, 1), ideal };
}
function nearest(s, p, team) {
  return teamPlayers(s, team).reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b));
}
function interceptDistance(p, a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
}
export function choosePass(s, team, input = {}) {
  const from = s.players[s.ball.owner];
  if (!from || from.team !== team) return -1;
  const aimed = Math.hypot(input.x || 0, input.z || 0) > 0.35;
  let best = -Infinity,
    id = -1;
  for (const to of teamPlayers(s, team)) {
    if (to === from) continue;
    const range = Math.max(0.1, dist(to, from)),
      defense = teamPlayers(s, 1 - team);
    const line = Math.min(...defense.map((p) => interceptDistance(p, from, to)));
    const space = dist(to, nearest(s, to, 1 - team));
    const dot = aimed ? ((input.x || 0) * (to.x - from.x) + (input.z || 0) * (to.z - from.z)) / range : 0;
    const score =
      2.2 * dot +
      Math.min(space, 4) * 0.7 +
      Math.min(line, 3) * 0.55 +
      (to.x - from.x) * s.attack[team] * 0.19 -
      Math.abs(range - 6) * 0.09;
    if (score > best) {
      best = score;
      id = to.id;
    }
  }
  return id;
}
function flight(s, mode, target, height, seconds, extra) {
  const b = s.ball;
  b.flight = { from: { x: b.x, y: b.y, z: b.z }, to: target, height, duration: seconds, time: 0, ...extra };
  b.mode = mode;
  b.owner = -1;
  s.charge = 0;
  s.charging = -1;
}
function pass(s, p, input) {
  const id = choosePass(s, p.team, input);
  if (id < 0) return;
  const to = s.players[id],
    seconds = clamp(dist(to, p) / 18, 0.17, 0.68);
  arm(p, 'pass', 0.28);
  p.facing = Math.atan2(to.x - p.x, to.z - p.z);
  flight(
    s,
    'pass',
    { x: clamp(to.x + to.vx * seconds, -13.75, 13.75), y: 1.3, z: clamp(to.z + to.vz * seconds, -7.2, 7.2) },
    0.36,
    seconds,
    { fromId: p.id, toId: id }
  );
  s.aiTime = 0.8;
}
function acquire(s, p, change) {
  hold(s, p);
  if (change) {
    s.shotClock = 24;
    s.assist = null;
    s.possessionTime = 0;
  }
  s.aiTime = 0.25 + random(s) * 0.4;
}
function steal(s, p) {
  if (p.cooldown > 0 || p.y > 0.15) return;
  const owner = s.players[s.ball.owner];
  arm(p, 'steal', 0.35);
  p.cooldown = 1.15;
  if (!owner || p.team === owner.team || dist(p, owner) > 1.95 || owner.boost > 0) return;
  const chance = clamp(0.72 - dist(p, owner) * 0.21 + (owner.stamina < 0.35 ? 0.12 : 0), 0.22, 0.72);
  if (random(s) > chance) return;
  s.stats[p.team].steals++;
  s.stats[owner.team].turnovers++;
  acquire(s, p, true);
  event(s, 'steal', p.name + ' 抢断', p.team);
}
function rebound(s, p) {
  const change = p.team !== s.possession;
  s.stats[p.team].rebounds++;
  const hitRim = s.ball.flight?.hitRim;
  acquire(s, p, change);
  if (!change && hitRim) s.shotClock = 14;
  s.assist = null;
  arm(p, 'rebound', 0.38, 0.38);
  event(s, 'rebound', p.name + (change ? ' 抢下后场篮板' : ' 摘下进攻篮板'), p.team);
}
function shot(s, p, quality, drive = false) {
  const goal = hoop(s, p.team),
    range = dist(p, goal);
  const short = range < 2.95,
    dunk = short && drive && range < 2.2 && p.stamina > 0.18;
  const three = range >= 6.75 || (Math.abs(p.z) >= 6.6 && p.x * s.attack[p.team] >= RIM_X - 1.5);
  const defender = nearest(s, p, 1 - p.team),
    separation = dist(p, defender);
  const contest = clamp((2.25 - separation) / 2.25, 0, 1) * (defender.jumpTime > 0 ? 0.36 : 0.23);
  let prob =
    (dunk ? 0.96 : short ? 0.86 : range < 5 ? 0.74 : three ? 0.57 : 0.66) -
    contest +
    (quality - 0.65) * 0.52 -
    (1 - p.stamina) * 0.13 -
    Math.max(0, range - 8) * 0.064;
  if (quality > 0.96 && separation > 1.5 && range < 8) prob = 0.98;
  const points = three ? 3 : 2,
    action = dunk ? 'dunk' : short ? 'layup' : 'shoot';
  const stats = s.stats[p.team];
  stats.fga++;
  if (three) stats.threeAttempts++;
  arm(p, action, dunk ? 0.72 : 0.59, dunk ? 0.95 : short ? 0.71 : 0.46);
  p.facing = Math.atan2(goal.x - p.x, -p.z);
  p.stamina = Math.max(0, p.stamina - (dunk ? 0.1 : 0.035));
  s.ball.x = p.x;
  s.ball.y = 2.08;
  s.ball.z = p.z;
  const made = random(s) < clamp(prob, 0.025, 0.98);
  const finish = {
    x: goal.x + (made ? 0 : (random(s) - 0.5) * 0.75),
    y: RIM_Y,
    z: made ? 0 : (random(s) - 0.5) * 0.65
  };
  flight(
    s,
    'shot',
    finish,
    dunk ? 0.25 : short ? 0.64 : 1.1 + range * 0.095,
    clamp(0.38 + range * 0.048, 0.42, 1.32),
    { fromId: p.id, team: p.team, points, made, dunk, quality }
  );
  event(
    s,
    'attempt',
    p.name + (dunk ? ' 突破扣篮' : short ? ' 上篮' : three ? ' 三分出手' : ' 跳投出手'),
    p.team
  );
}
function tossRebound(s, dir, hitRim) {
  const b = s.ball;
  const target = {
    x: clamp(b.x - dir * (0.9 + random(s) * 2.9), -13.4, 13.4),
    y: 0.58,
    z: clamp(b.z + (random(s) - 0.5) * 4.4, -7.0, 7.0)
  };
  flight(s, 'loose', target, 0.76, 0.64 + random(s) * 0.21, { hitRim });
}
function jump(s, p) {
  if (p.cooldown > 0 || p.jumpTime > 0) return;
  p.cooldown = 0.75;
  arm(p, 'block', 0.66, 0.87);
}
function move(p, dx, dz, maxSpeed, dt) {
  const n = Math.hypot(dx, dz);
  const speed = Math.min(1, n) * maxSpeed;
  const mix = Math.min(1, dt * (p.boost > 0 ? 19 : 12));
  p.vx += ((n ? (dx / n) * speed : 0) - p.vx) * mix;
  p.vz += ((n ? (dz / n) * speed : 0) - p.vz) * mix;
  p.x = clamp(p.x + p.vx * dt, -13.65, 13.65);
  p.z = clamp(p.z + p.vz * dt, -7.15, 7.15);
  if (n > 0.12 && p.actionTime <= 0) p.facing = Math.atan2(dx, dz);
}
function human(s, p, i, dt) {
  let x = i.x,
    z = i.z;
  const own = s.ball.owner === p.id,
    defense = s.possession !== p.team;
  if (i.passPressed) {
    if (own) pass(s, p, i);
    else if (defense) {
      const options = teamPlayers(s, p.team).filter((q) => q !== p);
      options.sort((a, b) => dist(a, s.ball) - dist(b, s.ball));
      s.controlled[p.team] = options[0].id;
      event(s, 'switch', '切换防守 · ' + options[0].name, p.team);
      return;
    }
  }
  if (i.movePressed && defense) steal(s, p);
  if (((i.shootPressed || i.reboundPressed) && defense) || (i.reboundPressed && s.ball.mode === 'loose'))
    jump(s, p);
  if (i.backPressed && defense) p.guardTime = 0.95;
  if (own && s.ball.owner === p.id && i.shootPressed) {
    s.charging = p.id;
    s.charge = 0;
    s.gatherSprint = false;
  }
  if (s.charging === p.id) {
    s.gatherSprint ||= i.sprint;
    s.charge += dt;
    if (i.shootReleased || s.charge > 1.45) {
      const meter = shotMeter(s);
      const error = meter.value - meter.ideal,
        outside = Math.abs(error) - 0.045;
      const quality = outside <= 0 ? 1 : clamp(0.955 - outside * 1.8, 0, 0.955);
      shot(s, p, quality, s.gatherSprint);
      s.ball.flight.releaseError = error;
    }
  }
  if (own && (i.movePressed || i.backPressed) && p.cooldown <= 0 && s.charging < 0) {
    p.boost = i.backPressed ? 0.32 : 0.4;
    p.cooldown = 0.73;
    p.stamina = Math.max(0, p.stamina - 0.085);
    if (i.backPressed) {
      const goal = hoop(s, p.team);
      const r = Math.max(0.1, dist(p, goal));
      p.burstX = (p.x - goal.x) / r;
      p.burstZ = (p.z - goal.z) / r;
      arm(p, 'stepback', 0.37);
    } else {
      p.burstX = x || 0.33 * s.attack[p.team];
      p.burstZ = Math.abs(z) > 0.18 ? z : p.z >= 0 ? -1 : 1;
      arm(p, 'cross', 0.42);
    }
  }
  const sprint = i.sprint && p.stamina > 0.045 && Math.hypot(x, z) > 0.1;
  let speed = sprint ? 6.6 : 4.05;
  p.stamina = clamp(p.stamina + dt * (sprint ? -0.105 : 0.055), 0, 1);
  if (p.boost > 0) {
    x = p.burstX;
    z = p.burstZ;
    speed = 7.9;
  }
  if (s.charging === p.id || p.jumpTime > 0) speed *= 0.48;
  if (p.guardTime > 0) speed *= 0.8;
  move(p, x, z, speed, dt);
  if (p.actionTime <= 0)
    p.action = sprint
      ? 'sprint'
      : p.guardTime > 0
        ? 'guard'
        : own
          ? 'dribble'
          : Math.hypot(x, z) > 0.1
            ? 'run'
            : 'idle';
}
function offenseSpot(s, p) {
  const d = s.attack[p.team],
    owner = s.players[s.ball.owner];
  const progress = (owner?.x ?? s.ball.x) * d;
  const push = clamp(progress + 6, -4, 12.2);
  let x = Math.min(ARC[p.slot] + 0.48 * Math.sin(0.65 * s.possessionTime + p.slot), push + p.slot * 0.48);
  let z = LANES[p.slot] + 0.55 * Math.sin(s.possessionTime * 0.72 + p.slot);
  if (p.slot === 0 && owner && owner !== p) {
    x = Math.min(push, 5.2);
    z = owner.z > 0 ? -1.1 : 1.1;
  }
  if (p.slot === 3 && progress > 5 && Math.sin(s.possessionTime * 0.68) > 0.58) {
    x = 11.6;
    z = -1.55;
  }
  return { x: x * d, z };
}
function defenseSpot(s, p) {
  let mark = s.players[(1 - p.team) * 5 + p.slot];
  const owner = s.players[s.ball.owner];
  const goal = hoop(s, 1 - p.team);
  if (owner && owner.team !== p.team && owner.slot !== p.slot && dist(owner, goal) < 2.7 && p.slot === 4)
    mark = owner;
  const gap = mark === owner ? 1.15 : 2.05,
    r = Math.max(0.15, dist(mark, goal));
  return { x: mark.x + ((goal.x - mark.x) * gap) / r, z: mark.z + ((goal.z - mark.z) * gap) / r };
}
function runAI(s, p, dt) {
  const has = s.ball.owner === p.id,
    offense = s.possession === p.team;
  let target, speed;
  if (s.ball.mode === 'loose') {
    target = s.ball.flight.to;
    speed = 5.45;
  } else if (s.ball.mode === 'pass' && s.ball.flight.toId === p.id) {
    target = s.ball.flight.to;
    speed = 4.6;
  } else if (has) {
    const goal = hoop(s, p.team),
      range = dist(p, goal);
    const def = nearest(s, p, 1 - p.team),
      gap = dist(def, p),
      dir = s.attack[p.team];
    const wing = p.slot <= 2 ? p.z * 0.76 : p.z * 0.36;
    target = {
      x: goal.x - dir * 0.65,
      z:
        range > 7
          ? wing + Math.sin(s.possessionTime * 1.3 + p.id) * 0.9
          : clamp(p.z * 0.46 + (gap < 1.7 ? (p.z > 0 ? -1 : 1) : 0), -2, 2)
    };
    speed = range > 8 ? 5.55 : 3.75;
    // A perimeter receiver can plant for a catch-and-shoot instead of
    // automatically taking a couple of steps inside the three-point line.
    if (s.catchShoot) {
      target = p;
      speed = 0;
    }
    if (s.aiTime <= 0 && s.holdTime > 0.22) {
      const wantsShot =
        s.catchShoot ||
        s.clock < 1.6 ||
        s.shotClock < 2.35 ||
        range < 2.4 ||
        (range < 7.8 && random(s) < (gap > 2.2 ? 0.48 : 0.22));
      if (wantsShot) shot(s, p, 0.55 + random(s) * 0.43, range < 2 && random(s) < 0.52);
      else if (s.holdTime > 1.05 && (gap < 2.15 || range < 9.5 || s.holdTime > 3.5) && random(s) < 0.76)
        pass(s, p, {});
      s.aiTime = 0.45 + random(s) * 0.65;
    }
  } else {
    target = offense ? offenseSpot(s, p) : defenseSpot(s, p);
    speed = offense ? 4.65 : 5.15;
    if (!offense) {
      const owner = s.players[s.ball.owner],
        flight = s.ball.flight;
      if (owner && dist(owner, p) < 1.38 && s.holdTime > 1.3 && random(s) < dt * 0.38) steal(s, p);
      else if (
        s.ball.mode === 'shot' &&
        flight.time < 0.18 &&
        dist(p, s.players[flight.fromId]) < 1.65 &&
        random(s) < dt * 2.5
      )
        jump(s, p);
    }
  }
  let dx = target.x - p.x,
    dz = target.z - p.z;
  const r = Math.hypot(dx, dz),
    slow = clamp(r * 1.25, 0, 1);
  if (r > 0) {
    dx = (dx / r) * slow;
    dz = (dz / r) * slow;
  }
  move(p, dx, dz, p.jumpTime > 0 ? speed * 0.55 : speed, dt);
  p.stamina = clamp(p.stamina + dt * (has && speed > 5 ? -0.02 : 0.036), 0, 1);
  if (p.actionTime <= 0) p.action = has ? 'dribble' : !offense && r < 1 ? 'guard' : r > 0.15 ? 'run' : 'idle';
  if (!has && r < 0.75 && p.actionTime <= 0) p.facing = Math.atan2(s.ball.x - p.x, s.ball.z - p.z);
}
function separate(s) {
  for (let i = 0; i < 9; i++)
    for (let j = i + 1; j < 10; j++) {
      const p = s.players[i],
        q = s.players[j],
        dx = p.x - q.x,
        dz = p.z - q.z,
        r = Math.hypot(dx, dz);
      if (r >= 0.66) continue;
      const shift = (0.66 - r) * 0.5,
        ux = r > 1e-6 ? dx / r : 1,
        uz = r > 1e-6 ? dz / r : 0;
      p.x = clamp(p.x + ux * shift, -13.65, 13.65);
      q.x = clamp(q.x - ux * shift, -13.65, 13.65);
      p.z = clamp(p.z + uz * shift, -7.15, 7.15);
      q.z = clamp(q.z - uz * shift, -7.15, 7.15);
    }
}
function finishPeriod(s) {
  s.clock = 0;
  s.charging = -1;
  s.charge = 0;
  s.aiTime = 0;
  s.phaseTime = 0;
  if (s.quarter >= 4 && s.score[0] !== s.score[1]) {
    s.phase = 'final';
    event(
      s,
      'final',
      '终场 · ' + (s.score[0] > s.score[1] ? '海港蓝鲸' : '山城赤狐') + '获胜',
      s.score[0] > s.score[1] ? 0 : 1
    );
    return;
  }
  s.phase = 'break';
  s.phaseTime = 2.4;
  event(
    s,
    'period',
    s.quarter === 2 ? '半场休息 · 双方交换场地' : s.quarter >= 4 ? '平分 · 进入加时' : '本节结束',
    -1
  );
}
function endFlight(s, f) {
  const b = s.ball;
  if (b.mode === 'pass') {
    const to = s.players[f.toId];
    acquire(s, to, false);
    s.stats[to.team].passes++;
    s.assist = { passer: f.fromId, recipient: to.id, time: s.elapsed };
    const range = dist(to, hoop(s, to.team));
    if (
      s.controlled[to.team] !== to.id &&
      range >= 6.8 &&
      range <= 8.6 &&
      dist(to, nearest(s, to, 1 - to.team)) > 1.5
    ) {
      s.catchShoot = random(s) < 0.72;
    }
    event(s, 'pass', s.players[f.fromId].name + ' → ' + to.name, to.team);
  } else if (b.mode === 'shot') {
    const p = s.players[f.fromId],
      team = p.team,
      stats = s.stats[team];
    if (f.made) {
      s.score[team] += f.points;
      stats.fgm++;
      if (f.points === 3) stats.threes++;
      if (f.dunk) stats.dunks++;
      if (s.assist?.recipient === p.id && s.elapsed - s.assist.time < 4) stats.assists++;
      const text = p.name + (f.points === 3 ? ' 三分命中' : f.dunk ? ' 扣篮得分' : ' 两分得手');
      if (s.clock > 0) inbound(s, 1 - team, '');
      event(s, 'score', text, team, f.points);
    } else if (s.clock > 1e-8) {
      tossRebound(s, s.attack[team], true);
      s.shotClock = 14;
      event(s, 'miss', p.name + ' 出手弹筐', team);
    }
    if (s.clock <= 1e-8) finishPeriod(s);
  } else {
    // Timing a leap and establishing inside position improve a rebound chance.
    const ranked = s.players.map((p) => ({
      p,
      rank: dist(p, b) - (p.jumpTime > 0 ? 0.9 : 0) - (p.slot === 4 ? 0.18 : 0) + random(s) * 0.42
    }));
    ranked.sort((a, b) => a.rank - b.rank);
    rebound(s, ranked[0].p);
  }
}
function ballStep(s, dt) {
  const b = s.ball;
  if (b.mode === 'held') {
    heldPosition(s);
    return;
  }
  const f = b.flight;
  if (!f) return;
  f.time += dt;
  const t = clamp(f.time / f.duration, 0, 1);
  b.x = f.from.x + (f.to.x - f.from.x) * t;
  b.z = f.from.z + (f.to.z - f.from.z) * t;
  b.y = f.from.y + (f.to.y - f.from.y) * t + f.height * 4 * t * (1 - t);
  if (b.mode === 'pass' && t > 0.16 && t < 0.89) {
    const defender = nearest(s, b, 1 - s.possession);
    if (dist(defender, b) < (defender.action === 'steal' ? 0.84 : 0.42) && b.y < 2.1) {
      s.stats[defender.team].steals++;
      s.stats[s.possession].turnovers++;
      acquire(s, defender, true);
      event(s, 'steal', defender.name + ' 抄截传球', defender.team);
      return;
    }
  }
  if (b.mode === 'shot' && t < 0.44 && !f.dunk) {
    const blocker = teamPlayers(s, 1 - s.possession).find(
      (p) => p.action === 'block' && p.y > 0.21 && dist(p, b) < 1.0 && b.y <= 2.45 + p.y
    );
    if (blocker) {
      s.stats[blocker.team].blocks++;
      event(s, 'block', blocker.name + ' 送出封盖', blocker.team);
      if (s.clock <= 0) {
        finishPeriod(s);
        return;
      }
      tossRebound(s, s.attack[s.possession], false);
      return;
    }
  }
  if (t === 1) endFlight(s, f);
}
function tick(s, dt, inputs) {
  s.elapsed += dt;
  if (s.phase === 'break' || s.phase === 'inbound') {
    s.phaseTime = Math.max(0, s.phaseTime - dt);
    if (s.phaseTime < 1e-8) {
      if (s.phase === 'inbound') {
        s.phase = 'live';
        s.phaseTime = 0;
      } else {
        s.quarter++;
        if (s.quarter === 3) s.attack = [-1, 1];
        const period =
          s.quarter > 4 ? '加时 ' + (s.quarter - 4) : '第' + ['', '一', '二', '三', '四'][s.quarter] + '节';
        s.clock = s.quarter > 4 ? s.overtimeSeconds : s.quarterSeconds;
        inbound(s, s.quarter % 2 === 1 ? 0 : 1, period + ' 开球');
      }
    }
    return;
  }
  s.holdTime += dt;
  s.possessionTime += dt;
  s.aiTime -= dt;
  const controllers = [...s.controlled];
  for (const p of s.players) {
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.actionTime = Math.max(0, p.actionTime - dt);
    p.jumpTime = Math.max(0, p.jumpTime - dt);
    p.boost = Math.max(0, p.boost - dt);
    p.guardTime = Math.max(0, p.guardTime - dt);
    p.y = p.jumpTime > 0 ? Math.sin(Math.PI * (1 - p.jumpTime / p.jumpLength)) * p.jumpHeight : 0;
    if (controllers[p.team] === p.id && !s.demo) human(s, p, inputs[p.team], dt);
    else runAI(s, p, dt);
  }
  separate(s);
  s.clock = Math.max(0, s.clock - dt);
  s.shotClock = Math.max(0, s.shotClock - dt);
  ballStep(s, dt);
  if (s.phase !== 'live') return;
  if (s.clock <= 1e-8 && s.ball.mode !== 'shot') finishPeriod(s);
  else if (
    s.shotClock <= 1e-8 &&
    (s.ball.mode === 'held' || s.ball.mode === 'pass' || (s.ball.mode === 'loose' && !s.ball.flight.hitRim))
  ) {
    const team = s.possession;
    s.stats[team].turnovers++;
    inbound(s, 1 - team, '');
    event(s, 'violation', '进攻超时 · 交换球权', team);
  }
}
function sample(s, i, team) {
  const old = s.lastInput[team];
  const blocked = s.suppressed[team];
  const down = { pass: !!i.pass, skill: !!i.skill, post: !!i.post, shoot: !!i.shoot };
  const actionFrame = { ...i };
  const edges = { shoot: 'shootPressed', pass: 'passPressed', skill: 'movePressed', post: 'backPressed' };
  for (const [key, edge] of Object.entries(edges)) {
    if (!blocked[key]) continue;
    if (!down[key]) delete blocked[key];
    down[key] = false;
    actionFrame[edge] = false;
    if (key === 'shoot') actionFrame.reboundPressed = false;
  }
  i = actionFrame;
  s.lastInput[team] = down;
  return {
    x: Number.isFinite(i.x) ? clamp(i.x, -1, 1) : 0,
    z: Number.isFinite(i.z) ? clamp(i.z, -1, 1) : 0,
    shoot: down.shoot,
    sprint: !!i.sprint,
    passPressed: i.passPressed || (down.pass && !old.pass),
    movePressed: i.movePressed || (down.skill && !old.skill),
    backPressed: i.backPressed || (down.post && !old.post),
    shootPressed: i.shootPressed || (down.shoot && !old.shoot),
    shootReleased: i.shootReleased || (!down.shoot && old.shoot),
    reboundPressed: !!i.reboundPressed
  };
}
// A paused or backgrounded game must discard the shot being wound up.
// Held buttons are re-armed individually after their first released sample.
export function cancelMatchInput(s) {
  if (s.phase === 'final') return;
  s.charge = 0;
  s.charging = -1;
  for (let team = 0; team < 2; team++) {
    for (const [key, held] of Object.entries(s.lastInput[team])) if (held) s.suppressed[team][key] = true;
    s.lastInput[team] = {};
  }
}
export function stepMatch(s, dt, inputs = []) {
  if (s.phase === 'final' || !Number.isFinite(dt) || dt <= 0) return s;
  const frames = [sample(s, inputs[0] || {}, 0), sample(s, inputs[1] || {}, 1)];
  const n = Math.ceil(dt / (1 / 60));
  for (let k = 0; k < n && s.phase !== 'final'; k++) {
    tick(s, dt / n, frames);
    if (k === 0)
      for (const f of frames) {
        f.passPressed =
          f.movePressed =
          f.backPressed =
          f.shootPressed =
          f.shootReleased =
          f.reboundPressed =
            false;
      }
  }
  return s;
}
