// Gear sets (SETS and SET_PIECES in content.js): counting the pieces worn, the bonuses they turn on,
// rolling a set piece, and the summary tooltips and the bag show.
import { SETS, SET_PIECES } from '../config/content.js';
import { BASES, createItem } from './items.js';

const PIECES_BY_SET = {};
for (const [id, piece] of Object.entries(SET_PIECES)) (PIECES_BY_SET[piece.set] ??= []).push(id);
const SET_IDS = Object.keys(SETS);
export const SET_SIZE = 3;

// set id → pieces worn, for the sets with at least one piece on.
export function setCounts(equipment) {
  const counts = {};
  for (const item of Object.values(equipment)) {
    if (item === null || !item.setPiece) continue;
    const { set } = SET_PIECES[item.setPiece];
    counts[set] = (counts[set] ?? 0) + 1;
  }
  return counts;
}

// The bonuses the worn pieces turn on, as [{ set, bonus }] in SETS order.
export function activeSetBonuses(equipment) {
  const counts = setCounts(equipment);
  const out = [];
  for (const set of SET_IDS) {
    for (const bonus of SETS[set].bonuses) if ((counts[set] ?? 0) >= bonus.pieces) out.push({ set, bonus });
  }
  return out;
}

// Adds the active set bonuses to computePlayerStats' sums: `stats` into s (every key must already be
// there), `faction` into s.factionBonus[faction] (field by field).
export function addSetBonuses(s, equipment) {
  for (const { bonus } of activeSetBonuses(equipment)) {
    for (const [key, v] of Object.entries(bonus.stats)) {
      if (!(key in s)) throw new Error(`sets: unknown stat ${key}`);
      s[key] += v;
    }
    if (bonus.faction) {
      const { faction, ...fields } = bonus.faction;
      const into = (s.factionBonus[faction] ??= {});
      for (const [key, v] of Object.entries(fields)) into[key] = (into[key] ?? 0) + v;
    }
  }
}

// One set piece at item level ilvl: of `set` when given, else of a set drawn from rng; its slot drawn
// from rng unless given. Draws from rng for the choices left open and the piece's affixes.
export function rollSetPiece(rng, { uid, ilvl, set = null, slot = null }) {
  const setId = set ?? rng.pick(SET_IDS);
  if (!SETS[setId]) throw new Error(`sets: unknown set ${setId}`);
  const pieces = PIECES_BY_SET[setId];
  const choices = slot === null ? pieces : pieces.filter((id) => BASES[SET_PIECES[id].base].slot === slot);
  if (choices.length === 0) throw new Error(`sets: ${setId} has no ${slot} piece`);
  return createItem(rng, { uid, base: null, rarity: null, ilvl, setPiece: rng.pick(choices) });
}

// A set piece's tooltip section for the player wearing `equipment`: the set's name, the pieces worn of
// it (x / SET_SIZE) and each bonus, active or not. Null for an item that is not a set piece.
export function setSummary(item, equipment) {
  if (!item.setPiece) return null;
  const set = SET_PIECES[item.setPiece].set;
  const owned = setCounts(equipment)[set] ?? 0;
  return {
    set, name: SETS[set].name, owned, size: SET_SIZE,
    bonuses: SETS[set].bonuses.map((b) => ({ pieces: b.pieces, desc: b.desc, active: owned >= b.pieces })),
  };
}
