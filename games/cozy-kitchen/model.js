export const WORLD = { width: 1000, height: 640, left: 64, right: 936, top: 100, bottom: 580 };
export const RADIUS = 19;
export const SPEED = 185;
export const CHOP_TIME = 3;
export const COOK_TIME = 6;
export const WASH_TIME = 3;
export const ROUND_TIME = 180;
export const PLATE_COUNT = 2;
export const RECIPES = {
  tomato: { label: '番茄浓汤', ingredients: ['tomato', 'tomato'] },
  onion: { label: '洋葱浓汤', ingredients: ['onion', 'onion'] },
};
export const ITEM_NAMES = {
  tomato: '番茄', onion: '洋葱',
  'chopped-tomato': '切好的番茄', 'chopped-onion': '切好的洋葱',
  'dish-tomato': '番茄浓汤', 'dish-onion': '洋葱浓汤',
  plate: '净盘子', 'dirty-plate': '脏盘子', extinguisher: '灭火器',
};
const definitions = [
  ['tomatoes', 'tomato', '番茄箱', 180, 156, 80, 72],
  ['onions', 'onion', '洋葱箱', 260, 156, 80, 72],
  ['plates', 'plates', '盘子架', 340, 156, 80, 72],
  ['top-counter', 'counter', '备餐台', 420, 156, 80, 72],
  ['stove-a', 'stove', '炉灶', 500, 156, 80, 72],
  ['stove-b', 'stove', '炉灶', 580, 156, 80, 72],
  ['sink', 'sink', '水槽', 660, 156, 80, 72],
  ['serve', 'serve', '出餐口', 740, 156, 80, 72],
  ['returns', 'returns', '回收口', 820, 156, 80, 72],
  ['board-a', 'board', '切菜台', 350, 352, 80, 68],
  ['island-a', 'counter', '工作台', 430, 352, 80, 68],
  ['island-b', 'counter', '工作台', 570, 352, 80, 68],
  ['board-b', 'board', '切菜台', 650, 352, 80, 68],
  ['trash', 'trash', '垃圾桶', 106, 352, 64, 68],
  ['extinguisher', 'extinguisher', '灭火器', 894, 352, 64, 68],
];
const newPot = () => ({ recipe: null, count: 0, progress: 0, ready: false });
const newOrder = (id, recipe, total) => ({ id, recipe, remaining: total, total });
const rawIngredient = item => item === 'tomato' || item === 'onion';
const choppedRecipe = item => item === 'chopped-tomato' ? 'tomato' : item === 'chopped-onion' ? 'onion' : null;
const dishRecipe = item => item === 'dish-tomato' ? 'tomato' : item === 'dish-onion' ? 'onion' : null;
const COMPLETE_EPSILON = 1e-8;

export function createState() {
  return {
    status: 'ready', timeLeft: ROUND_TIME, score: 0, served: 0, missed: 0,
    cleanPlates: PLATE_COUNT, dirtyPlates: 0, plateReturns: [],
    orders: [newOrder(1, 'tomato', 75), newOrder(2, 'onion', 110), newOrder(3, 'tomato', 140)],
    nextOrderId: 4, event: '', eventId: 0,
    players: [
      { x: 430, y: 478, facing: { x: 0, y: -1 }, held: null, distance: 0 },
      { x: 570, y: 478, facing: { x: 0, y: -1 }, held: null, distance: 0 },
    ],
    stations: definitions.map(([id, type, label, x, y, w, h]) => ({
      id, type, label, x, y, w, h, item: null, progress: 0,
      ...(type === 'stove' ? { pot: newPot() } : {}),
    })),
    tasks: { move: false, pickup: false, place: false },
  };
}
function announce(state, message) {
  state.event = message;
  state.eventId += 1;
  return message;
}
export function start(state) {
  if (state.status !== 'ready') return;
  state.status = 'playing';
  announce(state, '开始营业！两份同种切好的食材，煮成一锅汤。');
}

function replenishOrder(state) {
  const id = state.nextOrderId++;
  state.orders.push(newOrder(id, id % 2 === 0 ? 'onion' : 'tomato', 110));
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function constrain(player, stations) {
  player.x = clamp(player.x, WORLD.left + RADIUS, WORLD.right - RADIUS);
  player.y = clamp(player.y, WORLD.top + RADIUS, WORLD.bottom - RADIUS);
  for (const s of stations) {
    const left = s.x - s.w / 2, right = s.x + s.w / 2, top = s.y - s.h / 2, bottom = s.y + s.h / 2;
    const cx = clamp(player.x, left, right), cy = clamp(player.y, top, bottom);
    const dx = player.x - cx, dy = player.y - cy, d = Math.hypot(dx, dy);
    if (d >= RADIUS) continue;
    if (d > 0) { player.x += dx / d * (RADIUS - d); player.y += dy / d * (RADIUS - d); }
    else {
      const edges = [{d: player.x-left, x:left-RADIUS,y:player.y}, {d:right-player.x,x:right+RADIUS,y:player.y}, {d:player.y-top,x:player.x,y:top-RADIUS}, {d:bottom-player.y,x:player.x,y:bottom+RADIUS}];
      edges.sort((a,b) => a.d-b.d); player.x = edges[0].x; player.y = edges[0].y;
    }
  }
}
export function step(state, seconds, inputs = []) {
  if (state.status !== 'playing' || !Number.isFinite(seconds)) return;
  // All systems share a bounded simulation clock, so a suspended tab never skips a round.
  // Small substeps also keep collision stable after a slow browser frame.
  const duration = Math.min(clamp(seconds, 0, 0.1), state.timeLeft);
  const count = Math.ceil(duration / (1 / 120));
  if (!count) return;
  const dt = duration / count;
  for (let sub = 0; sub < count; sub++) {
    state.players.forEach((p, i) => {
      const input = inputs[i] || { x: 0, y: 0 };
      const length = Math.hypot(input.x || 0, input.y || 0);
      if (!length) return;
      const dx = input.x / Math.max(1, length), dy = input.y / Math.max(1, length);
      p.facing = Math.abs(dx) > Math.abs(dy) ? {x:Math.sign(dx), y:0} : {x:0,y:Math.sign(dy)};
      const oldX=p.x, oldY=p.y;
      p.x += dx * SPEED * dt; constrain(p, state.stations);
      p.y += dy * SPEED * dt; constrain(p, state.stations);
      p.distance += Math.hypot(p.x-oldX,p.y-oldY);
      if (p.distance > 110) state.tasks.move = true;
    });
    // Resolve both chefs symmetrically, reapplying station/wall constraints each pass.
    for (let pass = 0; pass < 12; pass++) {
      const [a, b] = state.players;
      const dx = b.x-a.x, dy = b.y-a.y, distance = Math.hypot(dx,dy);
      if (distance >= RADIUS*2 - 0.001) break;
      const nx = distance ? dx/distance : 1, ny = distance ? dy/distance : 0;
      const push = (RADIUS*2-distance)/2;
      a.x-=nx*push; a.y-=ny*push; b.x+=nx*push; b.y+=ny*push;
      constrain(a,state.stations); constrain(b,state.stations);
    }
    advanceKitchen(state, dt, inputs);
  }
}

function advanceKitchen(state, dt, inputs) {
  // A station advances once per tick even if both chefs hold their work keys.
  const working = new Set();
  state.players.forEach((p, index) => {
    if (inputs[index]?.work && !p.held) {
      const s = targetFor(state, index);
      if (s && ((s.type === 'board' && rawIngredient(s.item)) || (s.type === 'sink' && s.item === 'dirty-plate'))) working.add(s);
    }
  });
  for (const s of working) {
    const duration = s.type === 'board' ? CHOP_TIME : WASH_TIME;
    s.progress = Math.min(duration, s.progress + dt);
    if (s.progress >= duration - COMPLETE_EPSILON) {
      s.item = s.type === 'board' ? `chopped-${s.item}` : 'plate';
      s.progress = 0;
      announce(state, s.type === 'board' ? `${ITEM_NAMES[s.item]}准备好了，拿去下锅吧。` : '盘子洗好了！拿起后可以直接装汤或放回盘子架。');
    }
  }
  for (const s of state.stations) {
    if (s.type !== 'stove' || s.pot.count !== 2 || s.pot.ready) continue;
    s.pot.progress = Math.min(COOK_TIME, s.pot.progress + dt);
    if (s.pot.progress >= COOK_TIME - COMPLETE_EPSILON) {
      s.pot.progress = COOK_TIME;
      s.pot.ready = true;
      announce(state, `${RECIPES[s.pot.recipe].label}煮好了，拿净盘子来装汤。`);
    }
  }
  const returning = [];
  for (const remaining of state.plateReturns) {
    if (remaining - dt <= COMPLETE_EPSILON) {
      state.dirtyPlates += 1;
      announce(state, '脏盘子回来了！到回收口拿取，再去水槽清洗。');
    } else returning.push(remaining - dt);
  }
  state.plateReturns = returning;

  const expired = [];
  for (const order of state.orders) {
    order.remaining = Math.max(0, order.remaining - dt);
    if (order.remaining <= COMPLETE_EPSILON) expired.push(order);
  }
  for (const order of expired) {
    state.orders.splice(state.orders.indexOf(order), 1);
    state.missed += 1;
    state.score = Math.max(0, state.score - 20);
    replenishOrder(state);
    announce(state, `${RECIPES[order.recipe].label}订单超时，扣除 20 分。`);
  }
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= COMPLETE_EPSILON) {
    state.timeLeft = 0;
    state.status = 'ended';
    announce(state, `营业结束！完成 ${state.served} 单，获得 ${state.score} 分。`);
  }
}
export function targetFor(state, index) {
  const p = state.players[index];
  return state.stations.map(s => {
    const dx = clamp(p.x,s.x-s.w/2,s.x+s.w/2)-p.x;
    const dy = clamp(p.y,s.y-s.h/2,s.y+s.h/2)-p.y;
    const distance=Math.hypot(dx,dy);
    const facing=(dx*p.facing.x+dy*p.facing.y)/(distance||1);
    return {station:s,distance,facing};
  }).filter(t=>t.distance<=RADIUS+29 && t.facing>0.65)
    .sort((a,b)=>a.distance-b.distance || b.facing-a.facing)[0]?.station || null;
}
const sourceItem = { tomato:'tomato', onion:'onion', extinguisher:'extinguisher' };

export function workLabel(state, index) {
  if (state.status !== 'playing' || state.players[index].held) return null;
  const s = targetFor(state, index);
  if (s?.type === 'board' && rawIngredient(s.item)) return `切${ITEM_NAMES[s.item]}`;
  if (s?.type === 'sink' && s.item === 'dirty-plate') return '清洗盘子';
  return null;
}

export function actionLabel(state, index) {
  if (state.status === 'ready') return '开始营业后可以操作';
  if (state.status === 'ended') return '营业结束，重新开一局吧';
  const target=targetFor(state,index), p=state.players[index];
  if (!target) return '走近并面向工作台';
  if (target.type==='trash') {
    if (p.held === 'plate' || p.held === 'dirty-plate') return '盘子不能丢弃';
    return dishRecipe(p.held) ? '倒掉汤，保留脏盘' : p.held ? '丢弃手中物品' : '垃圾桶 · 空手';
  }
  if (sourceItem[target.type]) return p.held ? '先放下手中物品' : `拿取${ITEM_NAMES[sourceItem[target.type]]}`;
  if (target.type === 'plates') {
    if (p.held === 'plate') return '放回净盘子';
    return p.held ? '盘子架只收净盘子' : state.cleanPlates ? `拿取净盘子 · 剩 ${state.cleanPlates}` : '净盘子用完了，去洗盘子';
  }
  if (target.type === 'returns') return p.held ? '先放下手中物品' : state.dirtyPlates ? `拿取脏盘子 · ${state.dirtyPlates}` : '暂时没有脏盘子';
  if (target.type === 'stove') {
    const pot = target.pot;
    if (pot.ready) return p.held === 'plate' ? '盛汤装盘' : '汤已煮好，需要净盘子';
    if (pot.count === 2) return '正在煮汤，请稍等';
    return choppedRecipe(p.held) ? '放入切好的食材' : pot.count ? `${ITEM_NAMES[pot.recipe]}还差一份` : '需要两份同种切好的食材';
  }
  if (target.type === 'serve') return dishRecipe(p.held) ? '交付匹配订单' : '请带来装盘的汤';
  if (p.held && target.type === 'board' && !rawIngredient(p.held)) return '切菜台只收生食材';
  if (p.held && target.type === 'sink' && p.held !== 'dirty-plate') return '水槽只收脏盘子';
  return p.held ? (target.item ? '台面已被占用' : `放下${ITEM_NAMES[p.held]}`) : (target.item ? `拿取${ITEM_NAMES[target.item]}` : `${target.label} · 空台面`);
}
export function interact(state, index) {
  if (state.status === 'ready') return '先点击「开始营业」，再去厨房大显身手。';
  if (state.status === 'ended') return '本轮营业已经结束，重新开一局吧。';
  const p=state.players[index], s=targetFor(state,index);
  if (!s) return '再靠近一点，并面向工作台。';
  if (s.type==='trash') {
    if (!p.held) return '垃圾桶是空的。可以在这里丢弃手中物品。';
    if (p.held === 'plate' || p.held === 'dirty-plate') return '盘子不能丢弃。净盘放回盘子架，脏盘送去水槽。';
    if (dishRecipe(p.held)) {
      p.held = 'dirty-plate';
      return '已经倒掉汤，脏盘子还在手中，去水槽洗干净吧。';
    }
    const item=p.held; p.held=null; return `已丢弃${ITEM_NAMES[item]}。`;
  }
  if (sourceItem[s.type]) {
    if (p.held) return '双手正忙着，先把物品放到空台面吧。';
    p.held=sourceItem[s.type]; state.tasks.pickup=true;
    return p.held === 'extinguisher' ? '拿到了灭火器。本轮暂未开放火灾机制。' : `拿到了${ITEM_NAMES[p.held]}，放到切菜台后长按工作键切菜。`;
  }
  if (s.type === 'plates') {
    if (p.held === 'plate') {
      p.held = null; state.cleanPlates += 1; state.tasks.place = true;
      return '净盘子已放回盘子架。';
    }
    if (p.held) return '盘子架只接收净盘子，请先放下手中的物品。';
    if (!state.cleanPlates) return '净盘子用完了！去回收口拿脏盘，再去水槽洗盘子。';
    state.cleanPlates -= 1; p.held = 'plate'; state.tasks.pickup = true;
    return '拿到了净盘子，走近煮好的汤锅就能装盘。';
  }
  if (s.type === 'returns') {
    if (p.held) return '先放下手中的物品，再来拿脏盘子。';
    if (!state.dirtyPlates) return '暂无脏盘子。出餐后 4 秒，盘子会回到这里。';
    state.dirtyPlates -= 1; p.held = 'dirty-plate'; state.tasks.pickup = true;
    return '拿到了脏盘子，送去水槽后长按工作键清洗。';
  }
  if (s.type === 'stove') return interactPot(state, p, s);
  if (s.type === 'serve') {
    const recipe = dishRecipe(p.held);
    if (!recipe) return '出餐口只接收装盘的汤，食材需要先切、煮，再用净盘子装汤。';
    const order = state.orders.find(o => o.recipe === recipe && o.remaining > COMPLETE_EPSILON);
    if (!order) return `当前没有${RECIPES[recipe].label}的订单，先放到工作台等待吧。`;
    const tip = Math.floor(40 * clamp(order.remaining / order.total, 0, 1));
    state.score += 100 + tip;
    state.served += 1;
    state.orders.splice(state.orders.indexOf(order), 1);
    replenishOrder(state);
    p.held = null;
    state.plateReturns.push(4);
    state.tasks.place = true;
    return announce(state, `成功出餐！+${100 + tip} 分（小费 ${tip}），盘子将在 4 秒后返回。`);
  }
  if (p.held && s.item) return '这张台面已经有东西了，换一张空台面吧。';
  if (p.held) {
    if (s.type === 'board' && !rawIngredient(p.held)) return '切菜台只接收生番茄或生洋葱，其它物品请放到工作台。';
    if (s.type === 'sink' && p.held !== 'dirty-plate') return '水槽只接收脏盘子，其它物品请放到工作台。';
    s.item=p.held; s.progress=0; p.held=null; state.tasks.place=true;
    if (s.type === 'board') return '食材放好了！空手长按工作键，切菜需要 3 秒。';
    if (s.type === 'sink') return '脏盘子放好了！空手长按工作键，清洗需要 3 秒。';
    return '放好了！空手时可以再次拿起。';
  }
  if (s.item) {
    p.held=s.item; s.item=null; s.progress=0; state.tasks.pickup=true;
    return `拿起了${ITEM_NAMES[p.held]}。`;
  }
  return {board:'放入生食材，再空手长按工作键切菜。',sink:'把脏盘子放进水槽，再空手长按工作键清洗。'}[s.type] || '这里是空台面，可以暂存一份物品。';
}

function interactPot(state, player, station) {
  const pot = station.pot;
  if (pot.ready) {
    if (player.held !== 'plate') return '汤煮好了！需要拿一只净盘子来盛汤。';
    player.held = `dish-${pot.recipe}`;
    station.pot = newPot();
    state.tasks.pickup = true;
    return announce(state, `${ITEM_NAMES[player.held]}装盘了，送到出餐口交付匹配订单。`);
  }
  if (pot.count === 2) return '汤还在煮，煮熟后才能用净盘子装汤。';
  const recipe = choppedRecipe(player.held);
  if (!recipe) return player.held === 'plate' ? '锅里的汤还没煮好，先准备两份同种切好的食材。' : '锅里只放切好的食材。每锅需要两份同种食材。';
  if (pot.recipe && pot.recipe !== recipe) return `这锅正在做${RECIPES[pot.recipe].label}，需要同一种食材。`;
  pot.recipe = recipe;
  pot.count += 1;
  player.held = null;
  state.tasks.place = true;
  return pot.count === 2 ? '两份食材齐了，自动煮汤中，需要 6 秒。' : `已放入一份${ITEM_NAMES[recipe]}，再加一份切好的食材。`;
}
