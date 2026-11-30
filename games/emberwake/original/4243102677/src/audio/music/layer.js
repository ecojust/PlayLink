// One layer of the score with its own fader into the music outputs, dry and through the reverb. Parts
// play into `input`; once a layer has faded out it stops scheduling notes.
const SILENT_AFTER = 6; // fade time constants until a fade-out is inaudible (-52 dB)

export class Layer {
  constructor(ctx, out, wet) {
    this.ctx = ctx;
    this.fader = new GainNode(ctx, { gain: 0 });
    this.fader.connect(out.dry);
    this.fader.connect(new GainNode(ctx, { gain: wet })).connect(out.wet);
    this.input = this.fader;
    this.level = 0;
    this.until = 0; // the layer schedules notes until this time
  }

  // Run everything played into the layer through a chain of nodes, first to last, before the fader.
  through(first, last) {
    last.connect(this.fader);
    this.input = first;
  }

  // Glide toward `level`. Tiny changes are skipped so the conductor can call this on every tick.
  fade(level, tau) {
    if (Math.abs(level - this.level) < 0.01 && (level > 0) === (this.level > 0)) return;
    const now = this.ctx.currentTime;
    this.fader.gain.setTargetAtTime(level, now, tau);
    this.level = level;
    this.until = level > 0 ? Infinity : now + SILENT_AFTER * tau;
  }

  active(time) {
    return time < this.until;
  }
}
