(() => {
  if (window !== top) return;
  function button(selector) {
    const el=document.querySelector(selector);
    if (!el || el.disabled) return null;
    const r=el.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
    return {x,y,hit:el.contains(document.elementFromPoint(x,y))};
  }
  let tauriFocused = null;
  setInterval(async () => {
    const api = window.__TAURI_INTERNALS__;
    if (!api) return;
    try { tauriFocused = await api.invoke('plugin:window|is_focused',{label:api.metadata.currentWindow.label}); }
    catch (error) { tauriFocused = String(error); }
  },700);
  window.audioQaShell=()=>({
    nav: button('[data-page="games"]'), card:button('[data-play-game="horizon-drive"]'),
    dialog:!!document.querySelector('dialog.game-player[open]'),
    exit:button('[data-close-game]'), edge:button('[data-reveal-game-controls]'),
    status:document.querySelector('[data-socket-status]')?.textContent || '',
    tauriFocused, shellFocus:document.hasFocus(), hidden:document.hidden, focused:document.activeElement?.tagName, error:document.querySelector('[data-frame-status]')?.textContent || '',
    width:innerWidth,height:innerHeight
  });
})();
