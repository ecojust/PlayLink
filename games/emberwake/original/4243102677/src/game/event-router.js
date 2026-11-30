// Turns sim events into feedback: particles, damage numbers, model one-shots, sounds, banners and toasts.
// Every event type the sim emits has an entry here; an unknown type throws so contract drift shows up
// immediately instead of silently losing feedback.
import { MONSTERS, NIGHT_SKILLS, RESOURCES, CONSUMABLES, RARITIES, LEGENDARY, BUILDINGS, MERCHANT_NAMES, ELITE_AFFIXES } from '../config/content.js';
import { TRIAL } from '../config/balance.js';
import { dayName, nightName } from '../ui/format.js';
import { t } from '../i18n/index.js';
import { KEYS } from './keys.js';

// Per node type: [fx burst, sound] for each hit, and [fx burst, sound, burst height] for the node
// coming down (only trees and rocks are felled; plants are picked).
const TREE_FALL = ['leaves', 'tree_fall', 3];
const ROCK_FALL = ['stoneChips', 'rock_impact', 0.8];
const GATHER_FX = {
  tree_pine: { hit: ['woodChips', 'chop'], fell: TREE_FALL },
  tree_oak: { hit: ['woodChips', 'chop'], fell: TREE_FALL },
  tree_dead: { hit: ['woodChips', 'chop'], fell: TREE_FALL },
  boulder: { hit: ['stoneChips', 'mine'], fell: ROCK_FALL },
  gold_vein: { hit: ['goldSparkle', 'mine_gold'], fell: ROCK_FALL },
  iron_vein: { hit: ['sparks', 'mine'], fell: ROCK_FALL },
  glowstone_cluster: { hit: ['goldSparkle', 'mine'], fell: ROCK_FALL },
  frost_cluster: { hit: ['frost', 'mine'], fell: ROCK_FALL },
  obsidian_rock: { hit: ['stoneChips', 'mine'], fell: ROCK_FALL },
  meteorite: { hit: ['sparks', 'mine_gold'], fell: ROCK_FALL },
  grass: { hit: ['leaves', 'pick'] },
  sapling: { hit: ['leaves', 'pick'] },
  berry_bush: { hit: ['leaves', 'pick'] },
  flint: { hit: ['stoneChips', 'pick'] },
  chest: { hit: ['goldSparkle', 'chest_open'] },
};

// Hero, monster and player skills: [fx burst, sound, camera shake, burst scale (default radius / 3)].
const SKILL_FX = {
  holy_smite: ['holyNova', 'holy_smite', 0.15],
  arrow_rain: ['sparks', 'arrow_rain', 0],
  meteor: ['meteorImpact', 'meteor', 0.35],
  entangle: ['heal', 'entangle', 0],
  leap: ['dust', 'crawler_leap', 0],
  heal: ['heal', 'shaman_chant', 0],
  slam: ['dust', 'slam', 0.4],
  nova: ['holyNova', 'boss_nova', 0.5],
  summon: ['portalOpen', 'boss_summon', 0.2],
  web: ['frost', 'spider_hiss', 0],
  shatter: ['stoneChips', 'rock_impact', 0.4],
  // ---- Player progression ---- the player's faction skills (影袭, 烬影步 and 裂地跃斩's leap come as blinks)
  flame_whirl: ['fireHit', 'fireball_explode', 0.12],
  firestorm: ['meteorImpact', 'meteor', 0.3],
  immolate: ['fireHit', 'fireball_cast', 0],
  shield_bash: ['stoneChips', 'slam', 0.2],
  war_cry: ['holyNova', 'brute_roar', 0.1, 1.5], // the nova's ring (7 m at scale 1) ends near the 10 m reach
  bulwark: ['stoneChips', 'equip', 0],
  blade_dance: ['sparks', 'swing', 0],
  leap_slam: ['groundSlam', 'slam', 0.35],
  whirlwind: ['whirlwind', 'swing', 0.1],
  blood_rage: ['bloodRage', 'brute_roar', 0.1, 1],
  blast_trap: ['trapSet', 'spike_trap', 0],
  trap_blast: ['trapBlast', 'explode', 0.25],
  rapid_volley: ['windRush', 'bow_shoot', 0, 1],
  frost_nova: ['frostNova', 'frost_cast', 0.2],
  ice_barrier: ['iceBarrier', 'frost_cast', 0, 1],
};

// Rift trial: why one failed, by trialEnd's cause.
const TRIAL_FAILED = { death: t('试炼失败：你倒下了'), timeout: t('试炼失败：时间耗尽'), dusk: t('试炼失败：黄昏已至') };

// Projectiles that land with an arrow's thunk rather than a blow.
const ARROWS = new Set(['arrow', 'fire_arrow', 'bone_arrow', 'wind_arrow']);

const REPAIR_SOUND_GAP = 0.35;
// Items from this rarity up sound brighter when picked up and are announced with a toast.
const RARE = RARITIES.findIndex((r) => r.key === 'rare');

export class EventRouter {
  constructor({ view, engine, ui, audio, sim, onGameOver, onVictory }) {
    this.view = view;
    this.fx = engine.fx;
    this.overlays = engine.overlays;
    this.ui = ui;
    this.audio = audio;
    this.sim = sim;
    this.onGameOver = onGameOver;
    this.onVictory = onVictory;
    this.time = 0;
    this.lastRepairSound = -Infinity;
    this.bossNight = false; // set by the night card; switches the night music to the boss theme
  }

  route(events, dt) {
    this.time += dt;
    for (const e of events) {
      const handler = HANDLERS[e.type];
      if (!handler) throw new Error(`EventRouter: unhandled sim event "${e.type}"`);
      handler.call(this, e);
    }
  }

  sound(name, x, z, opts) {
    this.audio.play(name, x === undefined ? opts : { x, z, ...opts });
  }

  syncMusic(phase, night) {
    this.audio.setPhase(phase, { night, boss: phase === 'night' && this.bossNight, bloodMoon: this.sim.world.clock.bloodMoon });
  }
}

const HANDLERS = {
  hit(e) {
    const model = this.view.modelById(e.targetId);
    if (e.damageType === 'heal') {
      this.overlays.damageNumber(e.x, e.y, e.z, e.amount, 'heal');
      return;
    }
    // Structures shake instead of flashing: a wall or the fire under siege is hit so often that the
    // flash never fades and it glows white.
    if (e.entity === 'fire') {
      // Every hit on the fire lands at its centre, where numbers pile into a smudge: embers scatter
      // instead, and the fuel bar shows the loss. The sim plays fire_hit.
      model.play('hit');
      this.fx.burst('fireHit', e.x, e.y, e.z);
      return;
    }
    // Burning (a burn or the burning aura) ticks fire damage with no projectile behind it; a plague
    // aura ticks as often.
    const burnTick = e.damageType === 'fire' && e.via === undefined;
    const plague = e.damageType === 'plague';
    if (burnTick) this.fx.burst('burnTick', e.x, e.y - 0.6, e.z);
    // A killing blow arrives after the sim has removed the building, so its type comes with the event.
    if (e.entity === 'building') {
      if (burnTick) return; // a burning building smoulders rather than shaking
      model?.play('hit');
      this.sound(BUILDINGS[e.entityType].material === 'wood' ? 'hit_wood' : 'hit_stone', e.x, e.z, { volume: 0.6 });
      return;
    }
    if (e.entity === 'player') {
      model?.flash(0xff4a3a);
      this.overlays.damageNumber(e.x, e.y, e.z, e.amount, 'player');
      // Burns and hunger tick every second or so; a full-volume grunt on each one grates.
      const ticking = burnTick || plague || e.damageType === 'hunger';
      this.sound(e.damageType === 'dark' ? 'darkness_bite' : 'player_hurt', e.x, e.z, ticking ? { volume: 0.4 } : undefined);
      return;
    }
    model?.flash(e.damageType === 'fire' ? 0xff8a3a : plague ? 0x9ad04a : 0xffffff);
    const kind = e.crit ? 'crit' : e.damageType === 'fire' ? 'fire' : 'normal';
    this.overlays.damageNumber(e.x, e.y, e.z, e.amount, kind);
    // Burn and plague ticks stay quiet; fireballs and meteors sound on impact.
    if (e.damageType === 'fire' || plague) return;
    this.sound(e.crit ? 'crit' : ARROWS.has(e.via) ? 'arrow_hit' : 'hit_flesh', e.x, e.z);
  },

  die(e) {
    switch (e.entity) {
      case 'monster':
        this.fx.burst('shadowDeath', e.x, 1, e.z, { scale: MONSTERS[e.entityType].radius * 2 });
        this.sound('monster_die', e.x, e.z);
        break;
      case 'hero':
        this.fx.burst('holyNova', e.x, 1, e.z);
        this.sound('hero_fallen', e.x, e.z);
        break;
      case 'building':
        this.fx.burst('dust', e.x, 0.5, e.z, { scale: 1.5 });
        this.sound('demolish', e.x, e.z);
        break;
      case 'player':
        this.fx.burst('inkSplat', e.x, 1, e.z);
        this.sound('player_death');
        break;
      default:
        throw new Error(`EventRouter: die for unknown entity ${e.entity}`);
    }
  },

  anim(e) {
    this.view.modelById(e.id)?.play(e.name, e.windup === undefined ? {} : { strikeIn: e.windup });
  },

  gather(e) {
    const spec = GATHER_FX[e.nodeType];
    this.fx.burst(spec.hit[0], e.x, 1, e.z);
    this.view.onGather(e.nodeId, e.felled, e.yaw);
    if (e.felled) {
      const [burst, sound, y] = spec.fell;
      this.fx.burst(burst, e.x, y, e.z, { count: 30 });
      this.sound(sound, e.x, e.z);
    } else {
      this.sound(spec.hit[1], e.x, e.z);
    }
  },

  // A spent meteorite regrows as a new one falling into the crater.
  meteor(e) {
    this.fx.burst('meteorImpact', e.x, 0.5, e.z);
    this.sound('meteor', e.x, e.z);
    this.ui.toast(t('一块陨铁坠入了陨坑'), 'info');
  },

  collect(e) {
    const { what } = e;
    if (what.item) {
      const color = parseInt(RARITIES[what.item.rarity].color.slice(1), 16);
      this.fx.burst('pickupSparkle', e.x, 1, e.z, { color });
      this.overlays.floatText(e.x, 2.2, e.z, what.item.name, color);
      if (what.item.rarity >= RARE) {
        this.sound('pickup_rare');
        this.ui.toast(t('获得 {name}', { name: what.item.name }), 'loot', what.item.rarity);
      } else {
        this.sound('pickup');
      }
      return;
    }
    this.fx.burst('pickupSparkle', e.x, 1, e.z, { count: 4 });
    const name = what.resource ? RESOURCES[what.resource].name : CONSUMABLES[what.consumable].name;
    this.overlays.floatText(e.x, 2.2, e.z, `+${e.n} ${name}`, 0xf3e6c4);
    this.sound('pickup', undefined, undefined, { volume: 0.7 });
  },

  build(e) {
    this.fx.burst('buildPuff', e.x, 0.3, e.z);
    this.sound('build', e.x, e.z);
  },

  upgrade(e) {
    this.fx.burst('levelUp', e.x, 1, e.z);
    this.sound('upgrade', e.x, e.z);
  },

  demolish(e) {
    this.fx.burst('dust', e.x, 0.5, e.z, { scale: 1.3 });
    this.sound('demolish', e.x, e.z);
  },

  repair(e) {
    if (this.time - this.lastRepairSound < REPAIR_SOUND_GAP) return;
    this.lastRepairSound = this.time;
    this.fx.burst('sparks', e.x, 1, e.z, { count: 6 });
    this.sound('repair', e.x, e.z);
  },

  phase(e) {
    if (e.phase === 'day') this.bossNight = false;
    this.syncMusic(e.phase, e.night);
    if (e.phase === 'dusk') {
      this.ui.toast(t('黄昏降临，裂隙正在林间张开……'), 'warn');
    } else if (e.phase === 'dawn') {
      this.ui.banner({ kind: 'dawn', title: dayName(e.day), subtitle: t('黎明驱散了黑暗'), lines: [t('建筑恢复了三成耐久'), t('陨落的英雄可以在圣堂复活')] });
      this.sound('dawn');
    } else if (e.phase === 'night') {
      this.sound('night_start');
    }
  },

  nightIntro(e) {
    this.bossNight = Boolean(e.boss);
    if (this.bossNight && this.sim.world.clock.phase === 'night') this.syncMusic('night', e.night);
    const lines = e.newMonsters.map((id) => t('新的敌人：{name} —— {desc}', MONSTERS[id]));
    if (e.skill) lines.push(t('新的技能：{name} —— {desc}', NIGHT_SKILLS[e.skill]));
    this.ui.banner({
      kind: e.boss ? 'boss' : 'night',
      title: `${nightName(e.night)} · ${e.name}`,
      subtitle: e.intro,
      lines,
      // A boss or mini-boss that wears another monster's model shows that monster's portrait.
      portraits: [...new Set(e.newMonsters.map((id) => MONSTERS[id].model ?? id))],
    });
    if (e.boss) this.sound('boss_intro');
  },

  skill(e) {
    const [burst, sound, shake, scale] = SKILL_FX[e.skill];
    this.fx.burst(burst, e.x, 0.5, e.z, { scale: scale ?? e.radius / 3 });
    this.sound(sound, e.x, e.z);
    if (shake) this.fx.shake(shake, 0.3);
  },

  explode(e) {
    this.fx.burst('explosion', e.x, 0.8, e.z, { scale: e.radius / 2.5 });
    this.sound('explode', e.x, e.z);
    this.fx.shake(0.25, 0.25);
  },

  extinguish(e) {
    for (const id of e.ids) {
      const b = this.sim.world.buildings.get(id);
      if (b) this.fx.burst('shadowDeath', b.x, 1.4, b.z);
    }
  },

  blink(e) {
    this.fx.burst('blink', e.fromX, 1, e.fromZ);
    this.fx.burst('blink', e.x, 1, e.z);
    this.sound('blink', e.x, e.z);
  },

  levelUp(e) {
    const hero = this.sim.world.heroes.get(e.heroId);
    this.fx.burst('levelUp', hero.x, 1, hero.z);
    this.overlays.floatText(hero.x, 3, hero.z, t('{name} 升至 {level} 级', { name: this.view.heroName(e.heroId), level: e.level }), 0xffd27a);
    this.sound('level_up', hero.x, hero.z);
  },

  // ---- Player progression ----
  playerLevelUp(e) {
    const p = this.sim.world.player;
    this.fx.burst('levelUp', p.x, 1, p.z, { scale: 1.4 });
    this.fx.flash(0xffd27a, 0.25, 0.6);
    this.overlays.floatText(p.x, 3, p.z, t('升至 {level} 级', { level: e.level }), 0xffd27a);
    this.ui.toast(t('升到 {level} 级：按 {key} 分配新的点数', { level: e.level, key: KEYS.cultivate[0] }), 'info');
    this.sound('level_up', p.x, p.z);
  },

  // ---- Merchant & gear ----
  merchantArrived(e) {
    this.ui.toast(t('{name}来到了营地：走近按 {key} 交易', { name: MERCHANT_NAMES[e.merchant], key: KEYS.merchant[0] }), 'info');
  },

  loot(e) {
    this.view.addBeam(e.pickupId, e.rarity);
    if (e.rarity === LEGENDARY) this.sound('loot_legendary');
  },

  toast(e) {
    this.ui.toast(e.text, e.kind);
  },

  shake(e) {
    this.fx.shake(e.amount, e.duration);
  },

  sound(e) {
    this.sound(e.name, e.x, e.z);
  },

  // ---- Rift trial ----
  trialStart(e) {
    this.fx.burst('portalOpen', e.x, 1, e.z, { scale: 1.5 });
    this.fx.shake(0.2, 0.3);
    this.ui.toast(t('裂隙试炼 · 第 {tier} 阶：{time} 秒内击败守护者', { tier: e.tier, time: TRIAL.timeLimit }), 'warn');
    if (e.affixes.length > 0) {
      this.ui.toast(t('试炼词缀：{list}', { list: e.affixes.map((id) => ELITE_AFFIXES[id].name).join(t('、')) }), 'warn');
    }
  },

  trialWave(e) {
    if (e.guardian === null) {
      this.ui.toast(t('第 {wave}/{waves} 波', e), 'info');
      return;
    }
    this.fx.burst('portalOpen', e.guardian.x, 1, e.guardian.z);
    this.fx.shake(0.3, 0.4);
    this.ui.toast(t('守护者 {name} 现身', e.guardian), 'warn');
  },

  trialEnd(e) {
    // The view takes the trial's monsters away with the barrier; each leaves in a puff.
    for (const m of e.despawned) this.fx.burst('blink', m.x, 1, m.z);
    if (e.ok) {
      this.ui.toast(e.items === 1 ? t('试炼完成！祭坛留下了 1 件装备') : t('试炼完成！祭坛留下了 {n} 件装备', { n: e.items }), 'loot');
      if (e.ores !== null) this.ui.toast(t('祭坛留下了一包矿石'), 'loot');
      if (e.tome) this.ui.toast(t('祭坛上的秘典：技能点 +1'), 'loot');
    } else this.ui.toast(TRIAL_FAILED[e.cause], 'error');
  },
  // ---- end Rift trial ----

  gameover(e) {
    this.sound('gameover');
    this.onGameOver(e.stats);
  },

  victory(e) {
    this.sound('victory');
    this.onVictory(e.stats);
  },
};
