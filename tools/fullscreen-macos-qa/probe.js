(() => {
  if (window !== top) {
    const epoch = performance.timeOrigin;
    const errors=[], scriptEvents=[];
    addEventListener('error',e=>errors.push({t:performance.now(),text:e.message||e.target?.src||'resource error'}),true);
    addEventListener('unhandledrejection',e=>errors.push({t:performance.now(),text:String(e.reason)}));
    addEventListener('load',e=>{if(e.target?.tagName==='SCRIPT')scriptEvents.push({t:performance.now(),src:e.target.src});},true);
    addEventListener('webglcontextlost',()=>errors.push({t:performance.now(),text:'WebGL context lost'}),true);
    const timeline = [];
    let last = '';
    const observe=()=>{
      const canvas=document.getElementById('view'), load=document.querySelector('.hd-loading');
      const state={size:[innerWidth,innerHeight],canvas:canvas ? [canvas.width,canvas.height] : null,
        load:load?.className || '',app:!!window.__app, paused:window.__app?.ctx?.state?.paused??null, focus:document.hasFocus(),hidden:document.hidden};
      const signature=JSON.stringify(state);
      if(signature!==last && timeline.length<160){timeline.push({t:Math.round(performance.now()),...state});last=signature;}
      return state;
    };
    let rafCount=0, lastRAF=0, stopped=false;
    addEventListener('pagehide',()=>{stopped=true;});
    function observePaint(){
      rafCount++;lastRAF=Date.now();
      if(rafCount<240 || rafCount%15===0)observe();
      if(!stopped)requestAnimationFrame(observePaint);
    }
    requestAnimationFrame(observePaint);
    setInterval(()=>{
      const state=observe(), app=window.__app;
      parent.postMessage({fullscreenQaChild:true,url:location.href,epoch,state,timeline,beat:Date.now(),errors:errors.slice(-12),scriptEvents:scriptEvents.slice(-12),
        docState:document.readyState,rafCount,lastRAF,errorText:document.querySelector('.horizon-startup-error,pre')?.textContent?.slice(0,1300)||'',
        scriptTags:[...document.scripts].filter(s=>s.src).map(s=>s.src.split('/').pop()),
        moduleTimings:performance.getEntriesByType('resource').filter(r=>/\/(manager-bridge|horizon-drive|tv-controls)\.js(?:[?#]|$)/.test(r.name)).map(r=>({file:new URL(r.name).pathname.split('/').pop(),start:r.startTime,end:r.responseEnd,duration:r.duration,bytes:r.encodedBodySize})),
        resources:performance.getEntriesByType('resource').filter(r=>/\/(manager-bridge|horizon-drive|tv-controls)\.js(?:[?#]|$)/.test(r.name)).map(r=>new URL(r.name).pathname.split('/').pop()),
        frame:app?.frame?.count, ready:!!app || (document.readyState==='complete' && !!document.querySelector('#battlefield'))},'*');
    },180);
    return;
  }
  if (location.protocol !== 'tauri:') return;
  const pointerEvents=[];
  for(const type of ['pointerdown','pointerup','click'])addEventListener(type,event=>{
    pointerEvents.push({wall:Date.now(),type,tag:event.target?.tagName,button:event.target?.closest?.('button')?.outerHTML.slice(0,200),
      x:event.clientX,y:event.clientY});
    if(pointerEvents.length>60)pointerEvents.shift();
  },true);
  const fullscreenQueries=[];
  let requestNumber=0;
  const wall=()=>Math.round(performance.timeOrigin+performance.now());
  async function queryFullscreen(trigger){
    const core=window.__TAURI_INTERNALS__, label=core?.metadata?.currentWindow?.label;
    if(!core || !label) return;
    const row={number:++requestNumber,trigger,requested:wall(),viewport:[innerWidth,innerHeight],
      attr:document.querySelector('dialog.game-player[open]')?.hasAttribute('data-native-fullscreen')??null};
    fullscreenQueries.push(row);
    if(fullscreenQueries.length>450)fullscreenQueries.shift();
    try{row.tauri=await core.invoke('plugin:window|is_fullscreen',{label});}catch(error){row.error=String(error);}
    row.resolved=wall();
  }
  addEventListener('resize',()=>{
    queryFullscreen('resize');
    for(const delay of [150,600,1300])setTimeout(()=>queryFullscreen('resize+'+delay),delay);
  });
  setInterval(()=>queryFullscreen('poll'),750);
  let child=null, currentFrame=null, lastSignature='', paints=[], events=[];
  let parentRaf=0,lastParentRAF=0;
  function parentPaint() {
    parentRaf++;lastParentRAF=Date.now();
    const dialog=document.querySelector('dialog.game-player[open]'), frame=dialog?.querySelector('iframe');
    if(frame && frame!==currentFrame){currentFrame=frame;lastSignature='';paints=[];events=[];child=null;}
    if(frame){
      const bounds=frame.getBoundingClientRect(),style=getComputedStyle(frame);
      const state={status:dialog.querySelector("[data-frame-status]")?.textContent || "",loadingText:dialog.querySelector(".game-player-stage [role=status], .game-player-stage p")?.textContent || "",waiting:dialog.hasAttribute('data-awaiting-game-frame'),ready:dialog.hasAttribute('data-game-ready'),
        iframeVisible:style.visibility,iframeOpacity:style.opacity, viewport:[innerWidth,innerHeight],
        rect:[bounds.x,bounds.y,bounds.width,bounds.height].map(Math.round)};
      const signature=JSON.stringify(state);
      if(signature!==lastSignature && paints.length<160){paints.push({t:performance.now(),...state});lastSignature=signature;}
    }
    requestAnimationFrame(parentPaint);
  }
  requestAnimationFrame(parentPaint);
  addEventListener('message',e=>{
    if(e.data?.type && e.source===document.querySelector('dialog.game-player[open] iframe')?.contentWindow &&
        ['puretv:game-ready','puretv:game-first-frame','puretv:game-start-error'].includes(e.data.type)){
      events.push({t:performance.now(),type:e.data.type});
    }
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
    return {wall:Date.now(),parentRaf,lastParentRAF,pointerEvents,fullscreenQueries,paints,events,toggle:rect(dialog?.querySelector("[data-toggle-game-fullscreen]")),card:rect(q('[data-play-game="horizon-drive"]')),nativeClass:!!dialog?.hasAttribute('data-native-fullscreen'),readyClass:!!dialog?.hasAttribute('data-game-ready'),lang:document.documentElement.lang,viewport:[innerWidth,innerHeight],dialog:!!dialog,
      exitHit:!!exitButton && document.elementFromPoint(e.x+e.w/2,e.y+e.h/2)?.closest('[data-close-game]')===exitButton,active:element(document.activeElement),frame:rect(frame),url:frame?.src || '',
      child:child?.url===frame?.src ? child : null,toolbar:rect(dialog?.querySelector('.game-player-toolbar')),exit:rect(dialog?.querySelector('[data-close-game]')),
      middleTop:hit(innerWidth/2,10),innerTop:hit(innerWidth/2,31),leftTop:hit(15,10),
      reveal:[...(dialog?.querySelectorAll('button')||[])].map(b=>({text:b.textContent,aria:b.getAttribute('aria-label'),rect:rect(b),html:b.outerHTML.slice(0,350)})),
      local:!!q('[data-play-local]:not(:disabled)'),online:!!q('[data-play-game="horizon-drive"]:not(:disabled)'),
      gamesNav:!!q('[data-page="games"]'),cards:cover.length,loadedCovers:cover.filter(i=>i.naturalWidth).length,
      status:q('[data-frame-status]')?.textContent || '',activeSource:q('[data-game-source][aria-selected="true"]')?.dataset.gameSource || ''};
  }};
})();
