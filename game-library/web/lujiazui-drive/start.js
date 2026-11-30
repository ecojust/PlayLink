import * as map from './city-map.js';
import { createCityVisuals } from './city-visuals.js';
import { createCityWorld } from './city-world.js';

const english = new URLSearchParams(location.search).get('lang') === 'en';
document.documentElement.lang = english ? 'en' : 'zh-CN';
document.title = english ? 'Lujiazui Drive' : '陆家嘴驾驶';

// Keep the map credit available in the existing pause menu, including offline play.
const ui = document.getElementById('ui');
const observer = new MutationObserver(() => {
  const panel = ui.querySelector('.hd-pause__panel');
  if (!panel) return;
  observer.disconnect();
  const credit = document.createElement('a');
  credit.className = 'city-map-credit';
  credit.href = 'https://www.openstreetmap.org/copyright';
  credit.target = '_blank';
  credit.rel = 'noopener noreferrer';
  credit.textContent = english ? 'Map data © OpenStreetMap contributors' : '地图数据 © OpenStreetMap 贡献者';
  panel.append(credit);
});
observer.observe(ui, { childList: true, subtree: true });

window.horizonCity = { map, createCityWorld, createCityVisuals };
await import('./horizon-drive.js');
