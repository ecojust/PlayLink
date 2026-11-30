// Short, synthesized court sounds. The host calls unlock() from a user gesture.
export function createArenaSound() {
  let context, master, noise;
  let muted = false, disposed = false;
  const lastPlayed = new Map();
  const cooldown = { bounce: 0.085, board: 0.08, rim: 0.08, score: 0.4, whistle: 0.3, intro: 2 };

  function unlock() {
    if (disposed || muted) return Promise.resolve(false);
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return Promise.resolve(false);
      try {
        context = new Audio();
        master = context.createGain();
        master.gain.value = 0.55;
        master.connect(context.destination);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      } catch {
        if (context) context.close().catch(() => {});
        context = master = noise = undefined;
        return Promise.resolve(false);
      }
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      return context.resume().then(() => context.state === 'running', () => false);
    }
    return Promise.resolve(context.state === 'running');
  }

  function envelope(source, output, start, duration, level, attack) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    output.connect(gain);
    gain.connect(master);
    source.onended = () => {
      source.disconnect();
      if (source !== output) output.disconnect();
      gain.disconnect();
    };
    source.stop(start + duration + 0.005);
  }

  function tone(start, duration, hz, endHz, level, attack = 0.004) {
    const source = context.createOscillator();
    source.frequency.setValueAtTime(hz, start);
    source.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    source.start(start);
    envelope(source, source, start, duration, level, attack);
  }

  function rustle(start, duration, hz, width, level, attack = 0.006) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = width;
    source.connect(filter);
    source.start(start, Math.random() * 0.8);
    envelope(source, filter, start, duration, level, attack);
  }

  function play(event) {
    if (disposed || muted || context?.state !== 'running' || !Object.prototype.hasOwnProperty.call(cooldown, event)) return;
    const now = context.currentTime;
    if (now - (lastPlayed.get(event) ?? -Infinity) < cooldown[event]) return;
    lastPlayed.set(event, now);
    switch (event) {
      case 'bounce': {
        const pitch = 0.94 + Math.random() * 0.13;
        tone(now, 0.12, 168 * pitch, 68 * pitch, 0.22);
        rustle(now, 0.042, 940, 0.63, 0.18);
        break;
      }
      case 'board':
        tone(now, 0.11, 225, 140, 0.12);
        rustle(now, 0.09, 670, 0.8, 0.24);
        break;
      case 'rim':
        tone(now, 0.17, 586, 554, 0.08);
        tone(now, 0.11, 932, 901, 0.042);
        rustle(now, 0.045, 1840, 1.2, 0.18);
        break;
      case 'score':
        // Two folds of net whipping past the ball, then a small crowd response.
        rustle(now, 0.17, 3600, 0.8, 0.21, 0.02);
        rustle(now + 0.05, 0.18, 1880, 0.7, 0.12, 0.035);
        rustle(now + 0.1, 1.05, 730, 0.65, 0.105, 0.17);
        rustle(now + 0.15, 0.83, 1330, 1.1, 0.059, 0.2);
        break;
      case 'whistle':
        tone(now, 0.22, 2040, 2180, 0.042, 0.019);
        tone(now + 0.014, 0.19, 2090, 2250, 0.028, 0.014);
        break;
      case 'intro':
        rustle(now, 1.75, 620, 0.55, 0.11, 0.25);
        rustle(now + 0.1, 1.4, 1460, 0.9, 0.045, 0.3);
        break;
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master && !disposed) {
      master.gain.setTargetAtTime(muted ? 0 : 0.55, context.currentTime, 0.012);
    }
  }

  function destroy() {
    disposed = true;
    master?.disconnect();
    if (context && context.state !== 'closed') context.close().catch(() => {});
  }

  return { unlock, play, setMuted, destroy };
}
