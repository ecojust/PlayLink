export const recipes = [
  { name: ['番茄浓汤', 'Tomato bisque'], food: 'tomato', color: '#de583d' },
  { name: ['菌菇浓汤', 'Mushroom soup'], food: 'mushroom', color: '#bb9467' },
  { name: ['南瓜浓汤', 'Pumpkin soup'], food: 'pumpkin', color: '#ef9a3e' },
];

export const stations = [
  ['tomato', 1, 0], ['mushroom', 2, 0], ['pumpkin', 3, 0],
  ['board', 5, 0], ['board', 6, 0], ['bowls', 8, 0], ['serve', 10, 0],
  ['pot', 2, 3], ['pot', 3, 3], ['counter', 7, 3], ['counter', 8, 3],
  ['trash', 0, 5], ['sink', 10, 5],
];

function order(recipe) {
  return { recipe, life: 48 };
}

export function create() {
  return {
    time: 150, score: 0, served: 0, missed: 0, combo: 0, next: 13, sequence: 2,
    bowls: 3, dirty: 0, wash: 0, orders: [order(0), order(1)], notice: '', noticeTime: 0,
    stations: stations.map(([kind, x, y]) => ({ kind, x, y, item: null, work: 0, cook: 0 })),
    chefs: [4, 7].map(x => ({ x, y: 1.8, dx: 0, dy: -1, item: null })),
  };
}

export function blocked(time) {
  return (time >= 87 && time < 100) || (time >= 40 && time < 49);
}

function inCart(x, y) {
  return Math.abs(x - 5.5) < .64 && Math.abs(y - 3.5) < .68;
}

function overlaps(state, x, y, chef) {
  return x < .23 || x > 10.77 || y < .23 || y > 5.77 ||
    state.stations.some(s => Math.abs(x - s.x - .5) < .69 && Math.abs(y - s.y - .5) < .69) ||
    state.chefs.some(other => other !== chef && Math.hypot(x - other.x, y - other.y) < .37) ||
    (blocked(state.time) && inCart(x, y) && !inCart(chef.x, chef.y));
}

export function target(state, chef) {
  const x = chef.x + chef.dx * .72;
  const y = chef.y + chef.dy * .72;
  return state.stations.find(s => Math.abs(x - s.x - .5) < .54 && Math.abs(y - s.y - .5) < .54);
}

function notify(state, message) {
  state.notice = message;
  state.noticeTime = 2.4;
}

function interact(state, chef, station) {
  const held = chef.item;
  const { kind, item, cook } = station;
  if (recipes.some(r => r.food === kind) && !held) chef.item = { food: kind, stage: 'raw' };
  if (kind === 'bowls' && !held && state.bowls) {
    state.bowls--;
    chef.item = { stage: 'bowl' };
  }
  if (kind === 'trash' && held && held.stage !== 'bowl' && held.stage !== 'soup') chef.item = null;
  if (kind === 'sink' && held?.stage === 'bowl') {
    state.bowls++;
    chef.item = null;
  }
  if (kind === 'sink' && held?.stage === 'soup') {
    state.dirty++;
    chef.item = null;
  }
  if (kind === 'board' || kind === 'counter') {
    if (!held && item) {
      chef.item = item;
      station.item = null;
    } else if (held && !item) {
      station.item = held;
      chef.item = null;
    } else return;
    station.work = 0;
  }
  if (kind === 'pot') {
    if (!item && held?.stage === 'cut') {
      station.item = held;
      chef.item = null;
      station.cook = 0;
    } else if (item && cook >= 17 && !held) {
      station.item = null;
      station.cook = 0;
    } else if (item && cook >= 5 && cook < 17 && held?.stage === 'bowl') {
      chef.item = { food: item.food, stage: 'soup' };
      station.item = null;
      station.cook = 0;
    }
  }
  if (kind === 'serve' && held?.stage === 'soup') {
    const index = state.orders.findIndex(ticket => recipes[ticket.recipe].food === held.food);
    if (index < 0) {
      notify(state, 'wrong');
      return;
    }
    const [ticket] = state.orders.splice(index, 1);
    state.served++;
    state.combo++;
    state.score += 60 + Math.floor(ticket.life / 4) + 10 * Math.min(state.combo - 1, 4);
    state.dirty++;
    chef.item = null;
    notify(state, 'served');
  }
}

export function step(state, dt, inputs) {
  if (state.time <= 0) return;
  state.time = Math.max(0, state.time - dt);
  if (!state.time) return;
  state.noticeTime -= dt;
  state.next -= dt;
  if (state.next <= 0 && state.orders.length < 4) {
    state.next = 13;
    state.orders.push(order(state.sequence++ % recipes.length));
  }
  for (const ticket of state.orders) {
    ticket.life -= dt;
    if (ticket.life > 0) continue;
    state.score = Math.max(0, state.score - 25);
    state.missed++;
    state.combo = 0;
    notify(state, 'missed');
  }
  state.orders = state.orders.filter(ticket => ticket.life > 0);
  for (const station of state.stations) {
    if (station.kind === 'pot' && station.item) station.cook += dt;
  }
  let washing = false;
  state.chefs.forEach((chef, index) => {
    const input = inputs[index];
    const { x, y } = input;
    if (x || y) {
      chef.dx = Math.abs(x) >= Math.abs(y) ? Math.sign(x) : 0;
      chef.dy = chef.dx ? 0 : Math.sign(y);
      const speed = (input.rush ? 4.1 : 2.75) * dt / Math.hypot(x, y);
      if (!overlaps(state, chef.x + x * speed, chef.y, chef)) chef.x += x * speed;
      if (!overlaps(state, chef.x, chef.y + y * speed, chef)) chef.y += y * speed;
    }
    const station = target(state, chef);
    if (!station) return;
    if (input.pick) interact(state, chef, station);
    if (!input.work) return;
    if (station.kind === 'board' && station.item?.stage === 'raw') {
      station.work += dt;
      if (station.work >= 1.5) station.item.stage = 'cut';
    }
    if (station.kind === 'sink') washing = true;
  });
  if (washing && state.dirty) {
    state.wash += dt;
    if (state.wash >= 1.75) {
      state.wash = 0;
      state.dirty--;
      state.bowls++;
    }
  } else state.wash = 0;
}
