// WKUserScript injected at document start by the macOS audio QA host.
(() => {
  window.__puretvAudioQATapDecodedMusic = false;
  const handler = window.webkit?.messageHandlers?.puretvAudioQA;
  if (!handler || !location.pathname.endsWith('/horizon-drive/tv.html')) return;

  const assetHashes = {};
  const documentId = crypto.randomUUID();
  function nativePads() {
    try { return [...(navigator.getGamepads?.() || [])].filter(Boolean).map(pad => [pad.id,pad.mapping]); }
    catch (error) { return {error:String(error)}; }
  }
  for (const file of ['tv-controls.js','game-config.json','traveling-light.mp3','horizon-drive.js','engine-worklet.js']) {
    fetch(file).then(r => r.arrayBuffer()).then(bytes => crypto.subtle.digest('SHA-256',bytes)).then(hash => {
      assetHashes[file] = [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2,'0')).join('');
    }).catch(e => recordError('Hash check: '+e));
  }
  let controls = null, activity = null;
  window.addEventListener('message', e => {
    if (e.data?.type === 'puretv:game-activity') activity = {active:e.data.active,time:Date.now(),origin:e.origin,parent:e.source===window.parent};
    if (e.data?.type === 'puretv:controller-state') {
      controls = {origin:e.origin, parent:e.source === window.parent, revision:e.data.state?.revision,
        Y:e.data.state?.players?.[0]?.buttonCounters?.Y, pressed:e.data.state?.players?.[0]?.buttons?.Y};
    }
  });
  const errors = [];
  function recordError(reason) {
    const message = String(reason?.message || reason);
    if (!errors.includes(message) && errors.length < 20) errors.push(message);
  }
  const warn = console.warn;
  console.warn = function(...args) {
    if (String(args[0]).includes('[audio]')) recordError(args.map(a => a?.stack || String(a)).join(' '));
    return warn.apply(this,args);
  };
  window.addEventListener('error', event => {
    if (event.message) recordError(event.message);
  });
  window.addEventListener('unhandledrejection', event => recordError(event.reason));

  // The game owns a detached Audio element. Observe its existing play() call
  // without starting it, resuming its context or suppressing failures in the caller.
  let song;
  let lastPlayError = null;
  let naturalStart = null;
  let reachedPlaying = false;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    if (this.src && new URL(this.src).pathname.endsWith('/traveling-light.mp3') && song !== this) {
      song = this;
      song.addEventListener('playing', () => { reachedPlaying = true; });
      for (const event of ['pause', 'waiting', 'seeking', 'ended']) {
        song.addEventListener(event, () => { reachedPlaying = false; naturalStart = null; });
      }
      song.addEventListener('error', () => recordError(song.error?.message || 'Media load failed'));
    }
    const promise = play.apply(this, args);
    if (this === song) promise?.catch(error => { lastPlayError = String(error); });
    return promise;
  };

  // AnalyserNodes are parallel, unconnected outputs. Their readings do not
  // add a second audible signal to the existing game mix.
  function meter(node) {
    if (!node) return null;
    const analyser = node.context.createAnalyser();
    analyser.fftSize = 4096;
    node.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    return () => {
      if (node.context.state !== 'running') return {peak:0, nonfinite:0, samples:0};
      analyser.getFloatTimeDomainData(samples);
      let peak = 0, nonfinite = 0;
      for (const sample of samples) {
        if (Number.isFinite(sample)) peak = Math.max(peak,Math.abs(sample));
        else nonfinite++;
      }
      return {peak, nonfinite, samples:samples.length};
    };
  }

  let engineMeter, workletMeter, fallbackMeter, mixMeter, musicMeter, songBufferMeter;
  let decodedPlayer;
  const startBuffer = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function(...args) {
    if (Math.abs((this.buffer?.duration || 0)-208.64)<1) {
      songBufferMeter = meter(this);
      decodedPlayer={node:this,when:Math.max(args[0] || 0,this.context.currentTime),offset:args[1] || 0,ended:false};
      naturalStart=null;
      this.addEventListener('ended',()=>{ if(decodedPlayer?.node===this) decodedPlayer.ended=true; });
    }
    return startBuffer.apply(this,args);
  };
  let tapAttempted = false;
  let phase = 'natural';
  function observe() {
    const app = window.__app;
    const audio = app?.audio;
    const state = app?.ctx?.state;
    try {
      engineMeter ??= meter(audio?.engine?.output);
      mixMeter ??= meter(audio?.mixer?.fade);
      workletMeter ??= meter(audio?.engine?.node);
      fallbackMeter ??= meter(audio?.engine?.simple?.output);
    } catch (error) {
      recordError(error);
    }
    const bufferPlaying = !!decodedPlayer && !decodedPlayer.ended && decodedPlayer.node.context.state === 'running';
    const songPlaying = bufferPlaying || (!!song && reachedPlaying && !song.paused && !song.seeking);
    const songTime = decodedPlayer
      ? (Math.max(0,decodedPlayer.node.context.currentTime-decodedPlayer.when)+decodedPlayer.offset)%decodedPlayer.node.buffer.duration
      : song?.currentTime ?? null;
    if (songPlaying && naturalStart === null) {
      naturalStart = { position: songTime, time: performance.now() };
    }
    const advanced = songPlaying && naturalStart !== null &&
      performance.now() - naturalStart.time >= 1000 &&
      songTime - naturalStart.position >= 1;
    const meters={engine:engineMeter?.(),rawWorklet:workletMeter?.(),fallback:fallbackMeter?.(),mix:mixMeter?.(),music:musicMeter?.(),decodedSong:songBufferMeter?.()};
    const params=Object.fromEntries([...(audio?.engine?.node?.parameters || [])].map(([name,param])=>[name,param.value]));
    const canvas = document.querySelector('#view');
    const scene = {
      canvas: canvas && [canvas.width,canvas.height,canvas.clientWidth,canvas.clientHeight],
      visibility: document.visibilityState, documentMs: Math.round(performance.now()),
      renderer: app?.ctx?.renderer?.info?.render?.calls ?? null,
      resources: performance.getEntriesByType('resource').filter(r=>r.duration>350 || r.name.endsWith('.js')).map(r=>({file:r.name.split('/').pop().split('?')[0],ms:Math.round(r.duration),end:Math.round(r.responseEnd),bytes:r.transferSize})).slice(-20)
    };
    const snapshot = {scene,
      type: 'horizon', documentId, nativePads: nativePads(), unixMs: Date.now(), assetHashes, phase, ready: !!state, camera: state?.cameraMode ?? null,
      autopilot: state?.autopilot ?? null, focused: document.hasFocus(), activated: navigator.userActivation?.hasBeenActive ?? null,
      paused: state?.paused ?? null, audioReady: audio?.ready ?? false,
      nodes: {bank: !!audio?._bank, mixer: !!audio?.mixer, engine: !!audio?.engine,
        worklet: !!audio?.engine?.node, fallback: !!audio?.engine?.simple, tyres: !!audio?.tyres,
        indicator: !!audio?.indicator}, hint: app?.hud?.soundHint?.classList?.contains('is-visible') ?? false,
      gain: audio?.engine?.output?.gain?.value ?? null, rpm: audio?.world?.state?.rpm ?? null, throttle: audio?.world?.throttle ?? null, hidden: document.hidden, contextState: audio?.ac?.state ?? null, gameMuted: audio?.muted ?? null,
      meters, params, enginePeak: meters.engine?.peak ?? null, mixPeak: meters.mix?.peak ?? null,
      musicPeak: meters.decodedSong?.peak ?? meters.music?.peak ?? null, songPlaying, songAdvanced: advanced,
      songRoute:decodedPlayer?'buffer':'element',songTime, songVolume: song?.volume ?? null,
      songMuted: song?.muted ?? null, songError: lastPlayError,
      controls, activity, hostActive:window.PureTVPC?.active ?? null, hostInfo:window.PureGameHost?.getInfo?.() ?? null, errors: errors.slice()
    };
    // A WKScriptMessage can carry non-finite numbers; JSON evidence must preserve them by name.
    handler.postMessage(JSON.parse(JSON.stringify(snapshot, (_key,value) =>
      typeof value === 'number' && !Number.isFinite(value) ? String(value) : value)));

    // This optional second phase changes the media route *after* the natural
    // playback evidence above. Its musicPeak measures decoded song samples in
    // WebKit and cannot establish what reached the system output beforehand.
    if (window.__puretvAudioQATapDecodedMusic !== true || tapAttempted ||
        !advanced || state?.cameraMode !== 'cockpit' || state.paused ||
        audio?.ac?.state !== 'running') return;
    tapAttempted = true;
    try {
      const source = audio.ac.createMediaElementSource(song);
      source.connect(audio.ac.destination);
      phase = 'post-play-decode-tap';
      musicMeter = meter(source);
    } catch (error) {
      recordError(error);
    }
  }
  observe();
  window.setInterval(observe, 1000);
})();
