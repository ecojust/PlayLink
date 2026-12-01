// 入口
import { Game } from './game.js';

const game = new Game();
game.init().catch((e) => {
  console.error(e);
  game.loadError = String(e?.message || e);
  document.body.classList.add('game-load-error');
  const el = document.getElementById('loadTxt');
  if (el) el.textContent = (/WebGL context/i.test(String(e)) ? '无法创建 WebGL 图形环境，请在浏览器中启用硬件加速后重试。' : '游戏加载失败，请使用新版浏览器重新载入。');
});
