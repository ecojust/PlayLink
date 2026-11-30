// createModel(kind, opts) dispatches to the per-domain factory maps; see docs/emberwake-design.md §5.3.
// Characters take opts.crowd, the Crowd (characters/crowd.js) that draws them.
import * as THREE from 'three';
import { FACTORIES as CHARACTERS } from './characters/index.js';
import { Crowd } from './characters/crowd.js';
import { FACTORIES as STRUCTURES } from './structures/index.js';
import { FACTORIES as PROPS } from './props/index.js';

export { Crowd };
export { NatureField } from './nature/index.js';

const FACTORIES = { ...CHARACTERS, ...STRUCTURES, ...PROPS };

export function createModel(kind, opts = {}) {
  const factory = FACTORIES[kind];
  if (!factory) throw new Error(`createModel: unknown model kind "${kind}"`);
  return factory(opts);
}

// A kind's first model builds the geometry and textures every later one shares, which takes 5-100 ms;
// later ones take well under a millisecond. warmUp() builds and drops one model of each kind, a kind
// per task so the page stays responsive meanwhile. Equipment pickups are built per slot and rarity,
// about a millisecond each, and are left out.
export async function warmUp() {
  const crowd = new Crowd(new THREE.Scene()); // never drawn
  for (const [kind, factory] of Object.entries(FACTORIES)) {
    if (kind === 'pickup:equipment') continue;
    factory({ crowd }).dispose();
    await new Promise((resolve) => setTimeout(resolve));
  }
  crowd.dispose();
}
