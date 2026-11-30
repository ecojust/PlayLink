// The heart fire 薪火 (§4.3). Fuel burns down (faster at night), wood feeds it, monster hits drain it,
// and the run ends when it reaches 0.
import { FIRE } from '../config/balance.js';
import { lerp } from '../core/math.js';
import { gameOver } from './run.js';
import { emitHit } from './hits.js';
import { t } from '../i18n/index.js';

export const FIRE_ID = 'heartfire';
const WARNING_REARM = 5; // the low-fuel warning re-arms once fuel climbs this far above the threshold

// How bright the fire burns, 0..1: its fuel against the base FIRE.maxFuel, so the fuel a larger tank
// (薪火之髓) holds above that keeps it at full blaze instead of dimming the same fuel.
export const fireLevel = (fire) => Math.min(1, fire.fuel / FIRE.maxFuel);

export function createFire() {
  const fire = { id: FIRE_ID, kind: 'fire', x: 0, z: 0, fuel: FIRE.startFuel, maxFuel: FIRE.maxFuel, radius: 0, warned: false };
  fire.radius = lerp(FIRE.radiusMin, FIRE.radiusMax, fireLevel(fire));
  return fire;
}

export function setFuel(sim, fuel) {
  const fire = sim.world.fire;
  fire.fuel = Math.min(fire.maxFuel, Math.max(0, fuel));
  fire.radius = lerp(FIRE.radiusMin, FIRE.radiusMax, fireLevel(fire));
  if (!fire.warned && fire.fuel > 0 && fire.fuel <= FIRE.lowFuelWarning) {
    fire.warned = true;
    sim.emit({ type: 'sound', name: 'low_fuel', x: 0, z: 0 });
    sim.emit({ type: 'toast', text: t('薪火即将熄灭！快添柴！'), kind: 'warn' });
  } else if (fire.warned && fire.fuel > FIRE.lowFuelWarning + WARNING_REARM) {
    fire.warned = false;
  }
  if (fire.fuel <= 0) gameOver(sim);
}

export function updateFire(sim, h) {
  const rate = sim.world.clock.phase === 'night' ? FIRE.burnNight : FIRE.burnDay;
  const save = sim.world.player.stats.fireSavePct / 100;
  setFuel(sim, sim.world.fire.fuel - rate * (1 - save) * h);
}

// A monster hit on the fire. `mult` is the attacker's multiplier against the fire (噬火), `via` the
// projectile type that landed it (or null). The hit event carries the fuel lost.
export function damageFire(sim, damage, mult, via = null) {
  const lost = damage * FIRE.monsterDamageToFuel * mult;
  emitHit(sim, sim.world.fire, { amount: Math.round(lost * 10) / 10, damageType: 'fire', y: 1.6 }, via);
  sim.emit({ type: 'sound', name: 'fire_hit', x: 0, z: 0 });
  setFuel(sim, sim.world.fire.fuel - lost);
}

// Puts one wood into the fire. Returns why it could not (for a toast), or null.
export function feedFire(sim) {
  const fire = sim.world.fire;
  if (sim.inv.count('wood') < 1) return t('没有木材');
  if (fire.fuel > fire.maxFuel - FIRE.woodFuel / 2) return t('薪火已经很旺了');
  sim.inv.add('wood', -1);
  setFuel(sim, fire.fuel + FIRE.woodFuel);
  sim.tutorial.fed = true;
  sim.emit({ type: 'sound', name: 'fuel_add', x: 0, z: 0 });
  return null;
}
