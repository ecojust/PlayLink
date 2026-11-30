// What the heroes hear and how their answer is read (§5.5). The system prompt sets the scene, the four
// heroes and the order vocabulary. Each turn sends a report of the camp as it stands (campReport) and
// the player's words, after the last HISTORY_LIMIT exchanges so the heroes remember the conversation.
// parseReply keeps what the game can act on and throws a DeepSeekError when nothing is left.
// The one file with Chinese outside t(): the prompt is Chinese in both languages, and in English it
// ends with ENGLISH_REPLIES (the names it quotes from the tables are then English).
import { HEROES, MONSTERS } from '../config/content.js';
import { builtOf } from '../logic/buildings.js';
import { ORDER_NAMES } from '../game/labels.js';
import { PHASE_NAMES, dayName, fmtClock, nightName, percent } from '../ui/format.js';
import { DeepSeekError, emptyAnswer } from './deepseek.js';
import { ACTIONS, DEFAULT_PLACE, PLACE_NAMES, TARGET_NAMES, orderSlot } from './orders.js';
import { COMPASS, describePoint } from './places.js';
import { lang, t } from '../i18n/index.js';

export const HISTORY_LIMIT = 6; // exchanges
// Characters a hero's line is cut to: the prompt asks for 40 Chinese characters or 20 English words.
const REPLY_MAX = lang() === 'en' ? 140 : 60;

const PERSONAS = {
  paladin: '沉稳庄重，言辞恳切，视守护同伴为天职',
  ranger: '轻快洒脱，话少而准，偶尔打趣',
  pyromancer: '骄傲火爆，爱夸耀自己的火焰',
  warden: '温和安静，说话像低语，常提起森林与生长',
};

const ACTIVITY_NAMES = {
  fighting: '战斗中', patrolling: '巡逻中', watching: '警戒裂隙', repairing: '修缮建筑', following: '随行中', holding: '驻守中',
};

const ENGLISH_REPLIES = 'IMPORTANT: the player is playing in English. Every hero line ("text") must be in English, at most 20 words, '
  + 'in character; this overrides the language rule 1 asks for. Ids, actions, places and targets stay exactly as listed above.';

const heroLine = ([id, h]) =>
  `- ${id} ${h.name}（${h.role}）：${h.desc}技能「${h.skill.name}」：${h.skill.desc}被动「${h.passive.name}」：${h.passive.desc}性格：${PERSONAS[id]}。`;

export const SYSTEM_PROMPT = [
  '你在网页游戏《长夜薪火》里扮演守夜人召唤来的英雄。营地中央燃着薪火，是长夜里唯一的光；守夜人白天采集、建造，入夜后怪物从裂隙涌出，要扑灭薪火。',
  '',
  '英雄：',
  ...Object.entries(HEROES).map(heroLine),
  '',
  '每一轮你会先看到【战况】，也就是此刻营地的情形，再看到守夜人对哪些英雄说了什么。',
  '',
  '命令 action：',
  `- guard：守卫一处，击退靠近那里的怪物（at 省略时为 ${DEFAULT_PLACE.guard}）`,
  '- follow：跟随守夜人，在守夜人身边作战',
  `- hold：驻守一个点，只攻击站在那里够得着的怪物（at 省略时为 ${DEFAULT_PLACE.hold}）`,
  '- focus：优先攻击 target 指定的目标',
  '- cast：马上释放技能（冷却中则无效）',
  `地点 at：player 守夜人身边；mark 标记点（守夜人在地上标出的位置）；fire 薪火旁；temple 圣堂前；here 英雄现在站的地方；${Object.keys(COMPASS).join('、')} 依次是营地${Object.values(COMPASS).map((c) => c.name).join('、')}侧的边缘（北是小地图的上方，东是右方）。`,
  `目标 target：boss 首领；elite 精英怪与小首领；none 取消优先目标；${Object.entries(MONSTERS).map(([id, def]) => `${id} ${def.name}`).join('；')}。`,
  '',
  '只用 json 回复，不要写别的。格式：',
  '{"replies":[{"hero":"英雄 id","text":"这位英雄说的话"}],"orders":[{"hero":"英雄 id 或 all","action":"命令","at":"地点","target":"目标"}]}',
  'at 只给 guard 和 hold，target 只给 focus；all 指这一轮被点到名的全部英雄。',
  '例如守夜人对风语游侠说「去标记点守着」：',
  '{"replies":[{"hero":"ranger","text":"好，标记点交给我。"}],"orders":[{"hero":"ranger","action":"hold","at":"mark"}]}',
  '守夜人只是闲聊时：',
  '{"replies":[{"hero":"ranger","text":"今晚的风很安静，但愿别太安静。"}],"orders":[]}',
  '',
  '规则：',
  '1. 只有被点到名的英雄回话，每人一句，不超过 40 字，用中文，符合各自的性格和处境。',
  '2. 只有守夜人明确下令时才给出 orders，而且只给被点到名的英雄；闲聊或提问时 orders 为 []。',
  '3. 命令含糊（比如不知道去哪里）时不下命令，让英雄问清楚。',
  '4. 只依据【战况】说话，不要编造不存在的怪物、建筑或事情。',
  ...(lang() === 'en' ? ['', ENGLISH_REPLIES] : []),
].join('\n');

const share = (value, max) => percent(value / max);

function battleLine(sim) {
  const { clock, fire, player } = sim.world;
  const { phase } = clock;
  const when = phase === 'day' || phase === 'dawn' ? dayName(clock.day) : nightName(clock.night);
  const left = phase === 'day' || phase === 'dusk' ? `（还剩 ${fmtClock(clock.phaseDuration - clock.phaseTime)}）` : '';
  const parts = [`${when} ${PHASE_NAMES[phase]}${left}${clock.bloodMoon ? '，血月' : ''}`, `薪火 ${share(fire.fuel, fire.maxFuel)}`];
  parts.push(player.alive ? `守夜人生命 ${share(player.hp, player.maxHp)}` : `守夜人已倒下，${Math.ceil(player.respawnIn)} 秒后复苏`);
  return `【战况】${parts.join('；')}`;
}

function orderText({ kind, x, z }, temple) {
  return kind === 'follow' ? '跟随守夜人' : t('在{place}{order}', { place: describePoint(x, z, temple), order: ORDER_NAMES[kind] });
}

function heroesReport(sim, temple) {
  const lines = ['【英雄】'];
  const unsummoned = [];
  for (const [id, def] of Object.entries(HEROES)) {
    const h = sim.world.heroes.get(id);
    if (h === undefined) {
      unsummoned.push(`${def.name}（${id}）`);
      continue;
    }
    if (h.state !== 'active') {
      lines.push(`- ${def.name}（${id}）：已陨落`);
      continue;
    }
    const parts = [`${h.level} 级`, `生命 ${share(h.hp, h.maxHp)}`, orderText(h.order, temple)];
    if (h.focus !== null) parts.push(`优先攻击${TARGET_NAMES[h.focus]}`);
    parts.push(ACTIVITY_NAMES[h.activity], h.skillReady >= 1 ? '技能就绪' : '技能冷却中');
    lines.push(`- ${def.name}（${id}）：${parts.join('，')}`);
  }
  if (unsummoned.length > 0) lines.push(`- 未召唤：${unsummoned.join('、')}`);
  return lines.join('\n');
}

function monstersLine(sim, temple) {
  const counts = new Map();
  let elites = 0;
  let boss = false;
  let nearest = null;
  let nearestD = Infinity;
  for (const m of sim.world.monsters.values()) {
    const name = MONSTERS[m.type].name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    if (m.elite !== null) elites++;
    if (m.boss) boss = true;
    const d = Math.hypot(m.x, m.z);
    if (d < nearestD) {
      nearest = m;
      nearestD = d;
    }
  }
  if (nearest === null) return '【怪物】没有';
  const parts = [...counts].map(([name, n]) => `${name} ×${n}`);
  if (elites > 0) parts.push(`其中精英 ${elites} 只`);
  if (boss) parts.push('首领已现身');
  return `【怪物】${parts.join('、')}；离薪火最近的在${describePoint(nearest.x, nearest.z, temple)}`;
}

function portalsLine(sim, temple) {
  const spots = [...sim.world.portals.values()].map((p) => `${describePoint(p.x, p.z, temple)}${p.open ? '' : '（已闭合）'}`);
  return spots.length === 0 ? '【裂隙】没有' : `【裂隙】${spots.length} 处：${spots.join('、')}`;
}

function placesLine(sim, temple, mark) {
  const { player } = sim.world;
  const parts = [`守夜人在${describePoint(player.x, player.z, temple)}`];
  if (temple !== null) parts.push(`圣堂在${describePoint(temple.x, temple.z, null)}`);
  parts.push(`标记点在${describePoint(mark.x, mark.z, temple)}`);
  return `【位置】${parts.join('；')}`;
}

// The camp as it stands, for this turn only. mark: the chat's marked point { x, z }.
export function campReport(sim, mark) {
  const temple = builtOf(sim, 'temple');
  return [battleLine(sim), heroesReport(sim, temple), monstersLine(sim, temple), portalsLine(sim, temple), placesLine(sim, temple, mark)].join('\n');
}

const address = (recipients, text) => `【守夜人对${recipients.map((id) => `${HEROES[id].name}（${id}）`).join('、')}说】${text}`;

// recipients: the hero types the player speaks to. history: from remember().
export function buildMessages(sim, { recipients, mark, text, history }) {
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: `${campReport(sim, mark)}\n${address(recipients, text)}` },
  ];
}

// The history with this exchange added, as later turns replay it: the player's words without the
// report (only the latest turn needs one) and the reply as parseReply read it.
export function remember(history, recipients, text, reply) {
  const exchange = [{ role: 'user', content: address(recipients, text) }, { role: 'assistant', content: JSON.stringify(reply) }];
  return [...history, ...exchange].slice(-HISTORY_LIMIT * 2);
}

const unreadable = () => new DeepSeekError(200, 'unreadable', t('英雄的回答无法识别，请再说一次'));
const listOf = (value) => (Array.isArray(value) ? value : []);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function clip(text) {
  const chars = Array.from(text);
  return chars.length > REPLY_MAX ? `${chars.slice(0, REPLY_MAX - 1).join('')}…` : text;
}

// The orders one entry of the reply gives, 'all' spread over the recipients; none when it is malformed
// or for a hero not spoken to.
function readOrder(entry, recipients) {
  if (!isObject(entry) || !ACTIONS.includes(entry.action)) return [];
  const heroes = entry.hero === 'all' ? recipients : recipients.includes(entry.hero) ? [entry.hero] : [];
  const { action } = entry;
  let detail = {};
  if (action === 'guard' || action === 'hold') {
    const at = entry.at ?? DEFAULT_PLACE[action];
    if (typeof at !== 'string' || !Object.hasOwn(PLACE_NAMES, at)) return [];
    detail = { at };
  } else if (action === 'focus') {
    const { target } = entry;
    if (typeof target !== 'string' || (target !== 'none' && !Object.hasOwn(TARGET_NAMES, target))) return [];
    detail = { target };
  }
  return heroes.map((hero) => ({ hero, action, ...detail }));
}

// content: the model's answer. → { replies: [{ hero, text }], orders: [{ hero, action, at?, target? }] }
// with a line per recipient at most and one order per hero and slot (orderSlot).
export function parseReply(content, recipients) {
  let data;
  try {
    data = JSON.parse(content);
  } catch {
    throw unreadable();
  }
  if (!isObject(data)) throw unreadable();
  const replies = [];
  for (const entry of listOf(data.replies)) {
    if (!isObject(entry) || typeof entry.text !== 'string' || !recipients.includes(entry.hero)) continue;
    const text = clip(entry.text.replace(/\s+/g, ' ').trim()); // one line, as a bubble shows it
    if (text !== '' && !replies.some((r) => r.hero === entry.hero)) replies.push({ hero: entry.hero, text });
  }
  const orders = new Map();
  for (const entry of listOf(data.orders)) for (const order of readOrder(entry, recipients)) orders.set(orderSlot(order), order);
  if (replies.length === 0 && orders.size === 0) throw emptyAnswer(200);
  return { replies, orders: [...orders.values()] };
}
