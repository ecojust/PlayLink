const english = new URLSearchParams(location.search).get('lang') === 'en';
document.documentElement.lang = english ? 'en' : 'zh-CN';
document.title = english ? 'Lujiazui Drive' : '陆家嘴驾驶';

async function start() {
  const [map, { createCityVisuals }, { createCityWorld }, { installPauseMap }] = await Promise.all([
    import('./city-map.js'), import('./city-visuals.js'), import('./city-world.js'), import('./pause-map.js'),
  ]);
  // Keep the map credit available in the existing pause menu, including offline play.
  const ui = document.getElementById('ui');
  const observer = new MutationObserver(() => {
    const panel = ui.querySelector('.hd-pause__panel');
    if (!panel) return;
    observer.disconnect();
    installPauseMap(panel, map, english);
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
}

start().catch(error => {
  const message = document.createElement('p');
  message.className = 'city-load-error';
  message.textContent = (english ? 'Lujiazui Drive could not load. ' : '陆家嘴驾驶加载失败。') + error.message;
  document.getElementById('ui').replaceChildren(message);
  if (window.parent !== window && new URLSearchParams(location.search).get('hostSplash') === '1') {
    window.parent.postMessage({ type: 'puretv:game-start-error', gameId: 'lujiazui-drive' }, '*');
  }
  console.error(error);
});
