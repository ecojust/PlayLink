// Temple 圣堂 (§5.3, 3 × 3 footprint, ~6 m): an ancient gothic shrine on a stepped platform, its
// entrance arch fallen in (temple-masonry.js), candles burning round the altar and the nightshard
// turning over it inside a ring of runes (arcane.js). play('summon'): the runes flare, the crystal
// throbs and spins up, and a column of light climbs out of the vault and fades. sockets.altar is the
// crystal's resting place. Draw calls: masonry, candle flames, crystal, runes (+ the light column while
// summoning).
import * as THREE from 'three';
import { smoothstep } from '../../core/math.js';
import { createFlames } from '../flame.js';
import { crystalGeometry, crystalMaterial, lightColumn, runeRing } from './arcane.js';
import { BuildingModel, OneShot } from './building.js';
import { candleFlame } from './candles.js';
import { ALTAR, CANDLES, templeGeometry } from './temple-masonry.js';

const HOVER = ALTAR.top + 0.9; // the crystal's centre
const SUMMON = 2.5; // seconds
const RUNE_GLOW = 0.35; // at rest

class TempleModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: 6, radius: 3.2, footprint: 3, tall: true });
    this.damaged = false;
    this.base = this.addMesh(templeGeometry(false));
    this.prebuildWreckage();
    this.sockets.altar = new THREE.Object3D();
    this.sockets.altar.position.set(ALTAR.x, HOVER, ALTAR.z);
    this.body.add(this.sockets.altar);
    this.glow = this.effects ? crystalMaterial() : null;
    this.crystal = this.addMesh(crystalGeometry(), { material: this.glow });
    this.crystal.position.copy(this.sockets.altar.position);
    this.crystal.castShadow = false;
    this.summon = new OneShot();
    this.spin = 0;
    this.candles = null;
    if (!this.effects) return;
    this.candles = createFlames(CANDLES.map(candleFlame), { seed: 5 });
    this.runes = runeRing();
    this.column = lightColumn();
    this.body.add(this.candles.object, this.runes, this.column);
  }

  // Past half health: the back-left pinnacle snaps, more of the vault comes down and arrows stick in
  // the piers.
  onDamage(d) {
    const damaged = d >= 0.5;
    if (damaged === this.damaged) return;
    this.damaged = damaged;
    this.base.geometry = templeGeometry(damaged);
  }

  play(name, opts = {}) {
    if (name !== 'summon') return super.play(name, opts);
    this.summon.start(opts.duration ?? SUMMON, opts.onDone);
  }

  update(dt) {
    super.update(dt);
    const k = this.summon.active ? this.summon.step(dt) : 1;
    if (!this.effects) return;
    const t = this.time;
    const flare = smoothstep(0, 0.12, k) * (1 - smoothstep(0.55, 1, k));
    this.spin += dt * (0.5 + 3 * flare);
    this.crystal.rotation.y = this.spin;
    this.crystal.position.y = HOVER + 0.08 * Math.sin(0.9 * t);
    this.crystal.scale.setScalar(1 + 0.25 * flare);
    this.glow.userData.pulse.value = 1 + 0.1 * Math.sin(1.7 * t) + flare * (2 + Math.sin(12 * t));
    this.runes.userData.uniforms.uGlow = RUNE_GLOW * (1 + 0.25 * Math.sin(1.1 * t)) + 3.2 * flare;
    this.column.visible = this.summon.active;
    this.column.userData.uniforms.uRise = smoothstep(0, 0.25, k);
    this.column.userData.uniforms.uFade = 1 - smoothstep(0.55, 1, k);
    this.candles.setIntensity(1 + 0.5 * flare);
    this.candles.update(t);
  }

  dispose() {
    this.candles?.dispose();
    super.dispose();
  }
}

export const createTemple = (opts) => new TempleModel(opts);
