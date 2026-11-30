// The §5.5 HUD snapshot, minus what only the host knows (hover, build mode, the selected building,
// pause). Stacks, the equipment and the bag are the inventory's own objects: read them, never write.
import { BUILDINGS } from '../config/content.js';
import { TIME, PLAYER } from '../config/balance.js';
import { dayLength, NIGHT_ESTIMATE } from './clock.js';
import { waveState } from './waves.js';
import { objectives } from './tutorial.js';
import { builtOf } from './buildings.js';
import { xpNext } from './hero-stats.js';
import { merchantState } from './merchant.js';
import { trialState } from './trial.js';
import { progressState } from './progression.js';

const UNIQUE = Object.keys(BUILDINGS).filter((type) => BUILDINGS[type].unique);

export function uiState(sim) {
  const { world, inv, stats } = sim;
  const { clock, player, fire } = world;
  return {
    phase: clock.phase,
    day: clock.day,
    night: clock.night,
    phaseTime: clock.phaseTime,
    phaseDuration: clock.phaseDuration,
    clock: {
      day: dayLength(clock.day),
      dusk: TIME.dusk,
      night: NIGHT_ESTIMATE,
      dawn: TIME.dawn,
      progress: Math.min(1, clock.phaseTime / clock.phaseDuration),
      bloodMoon: clock.bloodMoon,
    },
    player: {
      hp: player.hp,
      maxHp: player.maxHp,
      hunger: player.hunger,
      maxHunger: PLAYER.maxHunger,
      alive: player.alive,
      respawnIn: player.respawnIn,
      torch: { lit: player.torchLit, remaining: player.torchLeft },
      inDarkness: player.inDarkness,
      stats: player.stats,
    },
    fire: { fuel: fire.fuel, maxFuel: fire.maxFuel, radius: fire.radius },
    resources: inv.resources,
    consumables: inv.consumables,
    tools: inv.tools,
    equipment: inv.equipment,
    bag: inv.bag,
    heroes: [...world.heroes.values()].map((h) => ({
      id: h.id, type: h.type, level: h.level, xp: Math.floor(h.xp), xpNext: xpNext(h.level),
      hp: h.hp, maxHp: h.maxHp, state: h.state, skillReady: h.skillReady,
    })),
    built: Object.fromEntries(UNIQUE.map((type) => [type, builtOf(sim, type) !== null])), // each unique building: standing
    merchant: merchantState(sim), // ---- Merchant & gear ----
    progress: progressState(sim),
    wave: waveState(sim),
    trial: trialState(sim),
    objectives: objectives(sim),
    minimap: minimap(sim),
    stats: { kills: stats.kills, daysSurvived: stats.daysSurvived, heroesSummoned: stats.heroesSummoned, bestItem: stats.bestItem },
    over: sim.over,
    victory: sim.victory,
    difficulty: sim.difficulty,
  };
}

function minimap(sim) {
  const { player, fire, buildings, monsters, heroes, portals, nodes, altars, clock, merchant } = sim.world;
  const chests = [];
  for (const n of nodes.values()) if (n.type === 'chest' && n.state === 'full') chests.push({ x: n.x, z: n.z });
  const active = [];
  for (const h of heroes.values()) if (h.state === 'active') active.push({ x: h.x, z: h.z });
  return {
    playerX: player.x,
    playerZ: player.z,
    yaw: player.yaw,
    fireRadius: fire.radius,
    terrain: sim.terrain,
    buildings: [...buildings.values()].map((b) => ({ x: b.x, z: b.z, kind: b.type })),
    monsters: [...monsters.values()].map((m) => ({ x: m.x, z: m.z, elite: m.elite !== null, boss: m.boss })),
    heroes: active,
    portals: [...portals.values()].map((p) => ({ x: p.x, z: p.z })),
    chests,
    altars: [...altars.values()].map((a) => ({ x: a.x, z: a.z, focus: a.focus, done: a.clearedDay === clock.day })), // Rift trial
    merchant: merchant && { x: merchant.x, z: merchant.z, type: merchant.type },
  };
}
