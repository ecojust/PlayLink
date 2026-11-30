// Short, synthesized sounds. The simulation owns all timing and never depends on audio.
export function createSound() {
  let context, output, noiseBuffer, resumePending;
  const voices = new Set();
  let active = false, lastRun, lastPhase, swing, skill, wood, stone, berries, fuel, hp;
  let nextSpark = 1;

  // Called from an input gesture. Unsupported or suspended audio leaves the game playable.
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        context = new Audio();
        output = context.createGain();
        output.gain.value = 0.34;
        output.connect(context.destination);
        noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.35), context.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (context.state === 'suspended' && !resumePending) {
        resumePending = context.resume().catch(() => {}).finally(() => { resumePending = null; });
      }
    } catch {
      // Some TV WebViews expose the constructor with audio output disabled.
    }
  }

  function voice(source, endNode, delay, duration, volume) {
    const start = context.currentTime + delay;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    endNode.connect(envelope);
    envelope.connect(output);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      if (source !== endNode) endNode.disconnect();
      envelope.disconnect();
    };
    source.start(start);
    source.stop(start + duration + 0.01);
  }
  function tone(from, to, duration, volume, delay = 0, type = 'triangle') {
    const osc = context.createOscillator();
    osc.type = type;
    const start = context.currentTime + delay;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    voice(osc, osc, delay, duration, volume);
  }
  function noise(frequency, duration, volume, delay = 0) {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    source.connect(filter);
    voice(source, filter, delay, duration, volume);
  }

  function setActive(value) {
    if (active === value) return;
    active = value;
    if (!active) {
      for (const source of voices) source.stop();
      nextSpark = 1;
    }
  }
  function menu() {
    if (context?.state === 'running' && output) tone(465, 345, 0.06, 0.13);
  }
  function update(run, dt) {
    if (!run || !active) return;
    const p = run.player, pack = run.inventory;
    if (context?.state === 'running' && output && lastRun === run) {
      if (lastPhase !== run.phase) {
        const night = run.phase === 'night';
        tone(night ? 196 : 330, night ? 130 : 392, 0.35, 0.2);
        tone(night ? 147 : 494, night ? 98 : 523, 0.52, 0.18, 0.13);
      }
      if (p.skillCooldown > skill) {
        tone(294, 587, 0.23, 0.21);
        tone(440, 880, 0.29, 0.12, 0.07);
      } else if (p.swing > swing) {
        if (pack.wood > wood) {
          tone(164, 65, 0.105, 0.42);
          noise(650, 0.085, 0.28);
        } else if (pack.stone > stone) {
          noise(1300, 0.055, 0.32);
          tone(1950, 1300, 0.095, 0.18, 0, 'sine');
        } else if (pack.berries > berries) {
          noise(2400, 0.135, 0.20);
          noise(3300, 0.12, 0.17, 0.07);
        } else if (run.fire.hp > fuel && pack.wood < wood) {
          noise(900, 0.29, 0.32);
          noise(2300, 0.045, 0.22, 0.12);
        } else {
          noise(850, 0.11, 0.28);
          tone(115, 53, 0.13, 0.30);
        }
      }
      if (p.hp < hp) tone(120, 49, 0.17, 0.21);
      nextSpark -= dt;
      if (nextSpark <= 0) {
        const distance = Math.hypot(p.x - run.fire.x, p.z - run.fire.z);
        if (distance < 6 && run.fire.hp > 0) noise(1300 + Math.random() * 1400, 0.04, 0.06 * (1 - distance / 6) + 0.001);
        nextSpark = 0.8 + Math.random() * 1.8;
      }
    }
    lastRun = run;
    lastPhase = run.phase;
    swing = p.swing;
    skill = p.skillCooldown;
    wood = pack.wood;
    stone = pack.stone;
    berries = pack.berries;
    fuel = run.fire.hp;
    hp = p.hp;
  }
  return {unlock, update, setActive, menu};
}
