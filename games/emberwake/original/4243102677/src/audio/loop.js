// A buffer looping from a random point, so copies of one buffer never line up.
import { rand } from './rand.js';

// rate: playback rate. at: when it starts, now if omitted.
export function startLoop(ctx, buffer, { rate = 1, at = ctx.currentTime } = {}) {
  const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
  source.start(at, rand.range(0, buffer.duration));
  return source;
}
