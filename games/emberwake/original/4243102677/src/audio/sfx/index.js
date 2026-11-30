// Every sound effect by name, with the defaults filled in.
import { combat } from './combat.js';
import { gather } from './gather.js';
import { heroes } from './heroes.js';
import { monsters } from './monsters.js';
import { ui } from './ui.js';

// gain: level into the sfx bus. cap: copies sounding at once. interval: seconds before the same sound
// may start again. jitter: random pitch and volume spread. wet: reverb send. range: metres it carries.
// duck (optional): { amount, time } to pull the music down under a stinger.
const DEFAULTS = { gain: 1, cap: 4, interval: 0.06, jitter: { pitch: 0.04, volume: 0.1 }, wet: 0.12, range: 45 };

const GROUPS = { gather, combat, heroes, monsters, ui };

export const SOUNDS = Object.fromEntries(
  Object.values(GROUPS).flatMap((group) => Object.entries(group).map(([name, sound]) => [name, { ...DEFAULTS, ...sound }])),
);
export const SOUND_NAMES = Object.keys(SOUNDS);
export const SOUND_GROUPS = Object.fromEntries(Object.entries(GROUPS).map(([group, sounds]) => [group, Object.keys(sounds)]));
