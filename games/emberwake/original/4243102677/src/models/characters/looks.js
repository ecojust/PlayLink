// Material looks per family (see material.js): HDR eye/accent colours, rim and dissolve edge.
import { PALETTE } from '../kit.js';

export const MONSTER_LOOK = {
  eye: PALETTE.eye, eyeIntensity: 6,
  accent: PALETTE.shard, accentIntensity: 0,
  rim: 0x6c58d8, rimStrength: 0.55,
  edge: PALETTE.shard, edgeIntensity: 5,
};

export const HERO_LOOK = {
  eye: 0xfff0c8, eyeIntensity: 0,
  accent: 0xffd27a, accentIntensity: 4,
  rim: 0xffd9a0, rimStrength: 0.22,
  edge: 0xffd27a, edgeIntensity: 6,
};

// The player's glow comes from gear: shadow-armour seams (eye) and the torch head (accent).
export const PLAYER_LOOK = {
  eye: PALETTE.shard, eyeIntensity: 3,
  accent: PALETTE.fire, accentIntensity: 2.5,
  rim: 0xffc890, rimStrength: 0.18,
  edge: PALETTE.fire, edgeIntensity: 5,
};
