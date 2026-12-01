import { localizeHtml } from '../shared/web/localize-html.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { adaptRenderer } from './src/adapt-renderer.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const outArg = process.argv.indexOf('--output');
const output = outArg < 0 ? path.join(root, 'dist') : path.resolve(process.argv[outArg + 1]);
const bridge = await build({ absWorkingDir: root, entryPoints: ['src/controller.js'], bundle: true,
  format: 'iife', target: 'es2020', write: false, minify: true });
const adaptedHtml = read('src/upstream/index.html')
  .replace('data-webgl="./assets/index-k-Lt3pSE.js" data-webgpu="./assets/webgpu-Dqd78nLy.js"', 'data-webgl="webgl.js" data-webgpu="webgpu.js"')
  .replace('if(e==="webgl"||l&&', 'if(!e||e==="auto"||e==="webgl"||l&&')
  .replace('o.type="module",o.src=t', 'o.src=t')
  .replace('<script id="boot-loader"', () => '<script>' + bridge.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>') + '</script>\n  <script id="boot-loader"')
  .replace('>Downloading game<', '>正在下载游戏<')
  .replace('>Still downloading…<', '>仍在下载…<')
  .replace('>Slow connection — try reloading<', '>连接较慢，请尝试重新加载<')
  .replace('>Building laboratory<', '>正在生成实验室<')
  .replace('>Warming up shaders<', '>正在预热着色器<')
  .replace('>Rebuilding laboratory<', '>正在重建实验室<')
  .replace('>Specimen containment facility<', '>标本收容设施<')
  .replace('aria-label="Clawd Pop 3D"', 'aria-label="爆裂实验室 3D"')
  .replace('>A new lab every run<', '>每次行动都会生成新的实验室<')
  .replace('>Same lab for every player today<', '>今天所有玩家使用相同的地图<')
  .replace('>Building laboratory…<', '>正在生成实验室…<')
  .replace(">Building today's lab…<", '>正在生成今日地图…<')
  .replace('Mouse not captured — <b>click</b> to capture, or <b>trackpad click&nbsp;and&nbsp;drag</b> to aim', '鼠标未锁定，请<b>点击</b>锁定鼠标，或<b>按住触控板并拖动</b>来瞄准')
  .replace('<b>Click</b> to capture the mouse', '<b>点击</b>锁定鼠标')
  .replace('move &nbsp;·&nbsp; mouse aim', '移动 &nbsp;·&nbsp; 鼠标瞄准')
  .replace('click fire<br />', '点击射击<br />')
  .replace('sprint &nbsp;·&nbsp; <kbd>Space</kbd> dash', '冲刺 &nbsp;·&nbsp; <kbd>Space</kbd> 闪避')
  .replace('<kbd>Esc</kbd> pause &nbsp;·&nbsp; <kbd>M</kbd> mute', '<kbd>Esc</kbd> 暂停 &nbsp;·&nbsp; <kbd>M</kbd> 静音')
  .replace('Left stick moves &nbsp;·&nbsp; push past the rim to run', '左摇杆移动 &nbsp;·&nbsp; 推至外圈奔跑')
  .replace('Drag right to aim &nbsp;·&nbsp; hold <b>Fire</b> and slide to shoot while turning', '拖动屏幕右侧瞄准 &nbsp;·&nbsp; 按住<b>射击</b>并滑动可边射击边转向')
  .replace('<b>Dash</b> dodges', '点按<b>闪避</b>躲避攻击')
  .replace('Containment has failed. <span', '封锁失效 <span')
  .replace('Pop every specimen · reach the core', '深入实验室，抵达核心')
  .replace('>Start Run<', '>进入实验室<').replace('>Daily Lab<', '>每日挑战<').replace('>Options<', '>选项<')
  .replace('<div class="orientation-note">', '<div class="pad-controls">↑↓ 前后 · ←→ 转向 · A 射击 · B 闪避<br>X + 方向 平移 / 仰俯 · Y 奔跑 · START 暂停</div><div class="orientation-note">')
  .replace('</style>', '.pad-controls{font:12px/1.5 system-ui;color:#9ed8d6;margin-top:8px} #playlink-controller-panel[data-playing=true]{top:auto!important;bottom:12%} #playlink-controller-panel{z-index:35!important} @media(max-height:600px){.pad-controls{font-size:11px;margin-top:4px}} </style>');
const template = await localizeHtml(adaptedHtml, root);
// The upstream hashes cover the unmodified boot script and stylesheet.
// Keep scripts pinned to their exact generated content. The shared controller
// renders additional styles for its identity cards and QR panel at runtime.
const hashes = [...template.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => "'sha256-" + createHash('sha256').update(script).digest('base64') + "'");
const html = template.replace(/script-src 'self' '[^']+'; style-src '[^']+'/,
  "script-src 'self' " + hashes.join(' ') + "; style-src 'unsafe-inline'; connect-src 'self'");
const files = {
  'tv.html': html, 'webgl.js': adaptRenderer(read('src/upstream/webgl.js')), 'webgpu.js': adaptRenderer(read('src/upstream/webgpu.js')),
  'THIRD-PARTY-NOTICES.txt': read('NOTICE.md') + '\n' + read('LICENSE')
};
if (process.argv.includes('--check')) {
  if (fs.readdirSync(output).sort().join() !== Object.keys(files).sort().join()) throw Error('Unexpected dist files');
  for (const [name, data] of Object.entries(files))
    if (!fs.readFileSync(path.join(output, name)).equals(Buffer.from(data))) throw Error('Stale dist/' + name);
} else {
  fs.mkdirSync(output, { recursive: true });
  for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join(output, name), data);
}
