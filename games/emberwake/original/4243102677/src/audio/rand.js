// The one random source behind all audio variation. Unseeded on purpose: sounds may differ per run.
import { createRng } from '../core/rng.js';

export const rand = createRng((Math.random() * 2 ** 32) >>> 0);

// Log-uniform value in [lo, hi): spreads evenly across octaves, which suits frequencies.
export const logRange = (lo, hi) => lo * (hi / lo) ** rand.next();
