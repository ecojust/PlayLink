// The day clock (§4.1): day → dusk → night → dawn → day, each change announced with a `phase` event.
// Dusk opens the night's wave (waves.js) and lights the braziers. The night ends once its queue is spent,
// no monster is left and TIME.nightMin has passed, or at TIME.nightMax, when sunrise burns every monster
// still standing. Dawn repairs buildings, regrows nature, rests the heroes and, after the final night,
// declares victory; the run goes on as endless nights while the host keeps stepping.
import { TIME } from '../config/balance.js';
import { NIGHTS } from '../config/content.js';
import { FINAL_NIGHT } from './scaling.js';
import { openWave, updateWave, waveSpent, clearPortals } from './waves.js';
import { dawnRepair, setBraziersLit } from './buildings.js';
import { regrowNodes } from './gathering.js';
import { removeMonster } from './combat.js';
import { restHeroes } from './heroes.js';
import { declareVictory } from './run.js';
import { rollAltarAffixes } from './trial.js';
import { t } from '../i18n/index.js';

// Seconds the dial and the sky plan for a night. A longer night keeps phaseDuration = phaseTime, so
// phaseTime / phaseDuration never passes 1.
export const NIGHT_ESTIMATE = TIME.spawnWindow + 30;
// The blood moon rises only on the night that brings its skill; the skill itself stays on after it.
const BLOOD_MOON_NIGHT = NIGHTS.find((d) => d.skill === 'blood_moon').night;

export const dayLength = (day) => (day === 1 ? TIME.firstDay : TIME.day);

export function createClock() {
  return { phase: 'day', day: 1, night: 0, phaseTime: 0, phaseDuration: TIME.firstDay, bloodMoon: false };
}

function enter(sim, phase, duration) {
  const clock = sim.world.clock;
  clock.phase = phase;
  clock.phaseTime = 0;
  clock.phaseDuration = duration;
  sim.emit({ type: 'phase', phase, day: clock.day, night: clock.night });
}

export function updateClock(sim, h) {
  const clock = sim.world.clock;
  clock.phaseTime += h;
  if (clock.phase === 'night') {
    updateNight(sim);
  } else if (clock.phaseTime >= clock.phaseDuration) {
    if (clock.phase === 'day') startDusk(sim);
    else if (clock.phase === 'dusk') enter(sim, 'night', NIGHT_ESTIMATE);
    else startDay(sim);
  }
}

function updateNight(sim) {
  const clock = sim.world.clock;
  updateWave(sim);
  clock.phaseDuration = Math.max(NIGHT_ESTIMATE, clock.phaseTime);
  if (clock.phaseTime >= TIME.nightMax) {
    for (const m of sim.world.monsters.values()) removeMonster(sim, m);
    sim.emit({ type: 'toast', text: t('晨光焚尽了残余的怪物'), kind: 'info' });
    startDawn(sim);
  } else if (waveSpent(sim) && sim.world.monsters.size === 0 && clock.phaseTime >= TIME.nightMin) {
    startDawn(sim);
  }
}

function startDusk(sim) {
  const clock = sim.world.clock;
  clock.night = clock.day;
  clock.bloodMoon = clock.night === BLOOD_MOON_NIGHT;
  enter(sim, 'dusk', TIME.dusk);
  setBraziersLit(sim, true);
  openWave(sim);
}

function startDawn(sim) {
  const clock = sim.world.clock;
  clock.day++;
  sim.stats.daysSurvived++;
  enter(sim, 'dawn', TIME.dawn);
  clearPortals(sim);
  dawnRepair(sim);
  regrowNodes(sim);
  restHeroes(sim);
  rollAltarAffixes(sim);
  sim.lootBonus = 1;
  if (clock.night === FINAL_NIGHT) declareVictory(sim);
}

function startDay(sim) {
  const clock = sim.world.clock;
  clock.bloodMoon = false;
  setBraziersLit(sim, false);
  enter(sim, 'day', dayLength(clock.day));
}

// N during the day: dusk falls at once, and the night's drops are richer. Not while a trial runs, which
// dusk would fail.
export function callNight(sim) {
  if (sim.world.clock.phase !== 'day') return { ok: false, reason: t('只能在白天使用') };
  if (sim.trial !== null) return { ok: false, reason: t('试炼进行中，无法提前入夜') };
  sim.lootBonus = 1 + TIME.callNightLootBonus;
  startDusk(sim);
  return { ok: true };
}
