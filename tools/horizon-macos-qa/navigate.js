(() => {
  if (window !== window.top) return;
  const send = value => window.webkit.messageHandlers.puretvAudioQA.postMessage(value);
  let selected = false, opened = false;
  setInterval(() => {
    const card = document.querySelector('[data-play-game="horizon-drive"]');
    const nav = document.querySelector('[data-page="games"]');
    if (!selected && nav) { selected = true; nav.click(); }
    if (!opened && card && !card.disabled) { opened = true; card.click(); }
    send({type:'shell',scheme:location.protocol,pages:[...document.querySelectorAll('nav [data-page]')].map(n=>n.dataset.page),selected,opened,frame:!!document.querySelector('.game-player iframe,iframe[src*="4873"]'),status:document.querySelector('[data-socket-status]')?.textContent || '', error:document.querySelector('[data-frame-status]')?.textContent || ''});
  },1000);
})();
