(() => {
 if(!location.pathname.includes('horizon-drive')) return;
 setInterval(()=>{
 const a=window.__app;
 window.webkit.messageHandlers.puretvAudioQA.postMessage({type:'horizon',ready:!!a,camera:a?.ctx.state.cameraMode||'',paused:!!a?.ctx.state.paused,engine:a?.audio?.ready||false,state:a?.audio?.ac?.state || '',focused:document.hasFocus(),active:navigator.userActivation?.hasBeenActive||false});
 },1000);
})();
