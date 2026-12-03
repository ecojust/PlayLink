export const WORLD = { width: 1000, height: 640, left: 64, right: 936, top: 100, bottom: 580 };
export const RADIUS = 19;
export const SPEED = 185;
export const ITEM_NAMES = { tomato: '番茄', onion: '洋葱', plate: '净盘子', extinguisher: '灭火器' };
const definitions = [
  ['tomatoes', 'tomato', '番茄箱', 180, 156, 80, 72],
  ['onions', 'onion', '洋葱箱', 260, 156, 80, 72],
  ['plates', 'plates', '盘子架', 340, 156, 80, 72],
  ['top-counter', 'counter', '备餐台', 420, 156, 80, 72],
  ['stove-a', 'stove', '炉灶', 500, 156, 80, 72],
  ['stove-b', 'stove', '炉灶', 580, 156, 80, 72],
  ['sink', 'sink', '水槽', 660, 156, 80, 72],
  ['serve', 'serve', '出餐口', 780, 156, 160, 72],
  ['board-a', 'board', '切菜台', 350, 352, 80, 68],
  ['island-a', 'counter', '工作台', 430, 352, 80, 68],
  ['island-b', 'counter', '工作台', 570, 352, 80, 68],
  ['board-b', 'board', '切菜台', 650, 352, 80, 68],
  ['trash', 'trash', '垃圾桶', 106, 352, 64, 68],
  ['extinguisher', 'extinguisher', '灭火器', 894, 352, 64, 68],
];
export function createState() {
  return {
    players: [
      { x: 430, y: 478, facing: { x: 0, y: -1 }, held: null, distance: 0 },
      { x: 570, y: 478, facing: { x: 0, y: -1 }, held: null, distance: 0 },
    ],
    stations: definitions.map(([id, type, label, x, y, w, h]) => ({ id, type, label, x, y, w, h, item: null })),
    tasks: { move: false, pickup: false, place: false },
  };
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
export function step(state, seconds, inputs) {
  // Small, bounded substeps keep collision stable even after a slow browser frame.
  const duration = clamp(seconds, 0, 0.1);
  const count = Math.ceil(duration / (1 / 120));
  if (!count) return;
  const dt = duration / count;
  for (let sub = 0; sub < count; sub++) {
    state.players.forEach((p, i) => {
      const input = inputs[i] || { x: 0, y: 0 };
      const length = Math.hypot(input.x, input.y);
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
const sourceItem = { tomato:'tomato', onion:'onion', plates:'plate', extinguisher:'extinguisher' };
export function actionLabel(state, index) {
  const target=targetFor(state,index), p=state.players[index];
  if (!target) return '走近并面向工作台';
  if (target.type==='trash') return p.held ? '丢弃手中物品' : '垃圾桶 · 空手';
  if (sourceItem[target.type]) return p.held ? '先放下手中物品' : `拿取${ITEM_NAMES[sourceItem[target.type]]}`;
  return p.held ? (target.item ? '台面已被占用' : `放下${ITEM_NAMES[p.held]}`) : (target.item ? `拿取${ITEM_NAMES[target.item]}` : `${target.label} · 空台面`);
}
export function interact(state, index) {
  const p=state.players[index], s=targetFor(state,index);
  if (!s) return '再靠近一点，并面向工作台。';
  if (s.type==='trash') {
    if (!p.held) return '垃圾桶是空的。可以在这里丢弃手中物品。';
    const item=p.held; p.held=null; return `已丢弃${ITEM_NAMES[item]}。`;
  }
  if (sourceItem[s.type]) {
    if (p.held) return '双手正忙着，先把物品放到空台面吧。';
    p.held=sourceItem[s.type]; state.tasks.pickup=true;
    return `拿到了${ITEM_NAMES[p.held]}，试着放到中央工作台。`;
  }
  if (p.held && s.item) return '这张台面已经有东西了，换一张空台面吧。';
  if (p.held) {
    s.item=p.held; p.held=null; state.tasks.place=true;
    return ['board','stove','sink','serve'].includes(s.type) ? `已放到${s.label}。本阶段仅练习拿放，烹饪将在下一阶段开放。` : '放好了！空手时可以再次拿起。';
  }
  if (s.item) { p.held=s.item; s.item=null; state.tasks.pickup=true; return `拿起了${ITEM_NAMES[p.held]}。`; }
  return {board:'切菜台准备就绪，下一阶段开始切菜。',stove:'炉灶尚未点火，下一阶段开始烹饪。',sink:'水槽准备就绪，洗盘循环将在后续开放。',serve:'出餐口准备就绪，订单将在下一阶段开放。'}[s.type] || '这里是空台面，拿一份食材放上来吧。';
}
