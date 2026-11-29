(() => {
  if (window !== top) {
    setInterval(()=>parent.postMessage({fullscreenQaChild:true,url:location.href,ready:!!window.__app ||
      (document.readyState==='complete' && !!document.querySelector('#battlefield'))},'*'),500);
    return;
  }
  if (location.protocol !== 'tauri:') return;
  let child=null;
  addEventListener('message',e=>{
    if (e.source === document.querySelector('dialog.game-player[open] iframe')?.contentWindow && e.data?.fullscreenQaChild) child=e.data;
  });
  localStorage.setItem('puretv.preferences',JSON.stringify({locale:'zh-CN',theme:'emerald'}));
  const q=s=>document.querySelector(s);
  const rect=el=>{
    if (!el) return null;
    const r=el.getBoundingClientRect(),s=getComputedStyle(el);
    return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,opacity:s.opacity,
      visibility:s.visibility,pointer:s.pointerEvents};
  };
  const element=el=>el && {tag:el.tagName,cls:el.className,id:el.id,label:el.getAttribute('aria-label')};
  window.puretvFullscreenQA={state() {
    const dialog=q('dialog.game-player[open]'), frame=dialog?.querySelector('iframe');
    const hit=(x,y)=>element(document.elementFromPoint(x,y));
    const exitButton=dialog?.querySelector('[data-close-game]'),e=rect(exitButton);
    const cover=Array.from(document.querySelectorAll('[data-play-game] img'));
    return {nativeClass:!!dialog?.hasAttribute('data-native-fullscreen'),readyClass:!!dialog?.hasAttribute('data-game-ready'),lang:document.documentElement.lang,viewport:[innerWidth,innerHeight],dialog:!!dialog,
      exitHit:!!exitButton && document.elementFromPoint(e.x+e.w/2,e.y+e.h/2)?.closest('[data-close-game]')===exitButton,active:element(document.activeElement),frame:rect(frame),url:frame?.src || '',
      child:child?.url===frame?.src ? child : null,toolbar:rect(dialog?.querySelector('.game-player-toolbar')),exit:rect(dialog?.querySelector('[data-close-game]')),
      middleTop:hit(innerWidth/2,10),innerTop:hit(innerWidth/2,31),leftTop:hit(15,10),
      reveal:[...(dialog?.querySelectorAll('button')||[])].map(b=>({text:b.textContent,aria:b.getAttribute('aria-label'),rect:rect(b),html:b.outerHTML.slice(0,350)})),
      local:!!q('[data-play-local]:not(:disabled)'),online:!!q('[data-play-game="horizon-drive"]:not(:disabled)'),
      gamesNav:!!q('[data-page="games"]'),cards:cover.length,loadedCovers:cover.filter(i=>i.naturalWidth).length,
      status:q('[data-frame-status]')?.textContent || '',activeSource:q('[data-game-source][aria-selected="true"]')?.dataset.gameSource || ''};
  }};
})();
