// Build mode: a translucent ghost of the chosen building follows the cursor snapped to the grid,
// its footprint cells glow valid/invalid, and a click places it. Walls and spikes (`line` in content)
// can be painted by holding the button and dragging.
import { createModel } from '../models/index.js';
import { BUILDINGS } from '../config/content.js';
import { cellsOnLine } from './view-math.js';

const RANGE_COLOR = 0xffc36b;
const MIN_RANGE_COLOR = 0xff5a3a;
const LIGHT_COLOR = 0xffe2a0;

export class BuildMode {
  constructor({ engine, sim, ui }) {
    this.engine = engine;
    this.sim = sim;
    this.ui = ui;
    this.buildingId = null;
    this.ghost = null;
    this.drag = null; // { i, j, failed } while painting a line of walls or spikes
    this.state = { active: false, buildingId: null, valid: false, reason: null };
  }

  get active() {
    return this.buildingId !== null;
  }

  enter(buildingId) {
    if (buildingId === this.buildingId) return;
    this.exit();
    this.buildingId = buildingId;
    this.ghost = createModel(`building:${buildingId}`, { ghost: true });
    this.ghost.root.visible = false;
    this.engine.scene.add(this.ghost.root);
  }

  exit() {
    if (!this.active) return;
    this.ghost.dispose();
    this.ghost = null;
    this.buildingId = null;
    this.drag = null;
    this.state = { active: false, buildingId: null, valid: false, reason: null };
  }

  // aim: ground point under the cursor or null. pressed: left went down this frame; held: left is down.
  update(aim, { pressed, held }, dt) {
    if (!this.active) return this.state;
    const def = BUILDINGS[this.buildingId];
    if (!aim) {
      this.ghost.root.visible = false;
      return this.state;
    }
    const spot = this.sim.placementAt(this.buildingId, aim.x, aim.z);
    const check = this.sim.canPlace(this.buildingId, spot.i, spot.j);
    this.showGhost(def, spot, check.ok, dt);
    this.state = { active: true, buildingId: this.buildingId, valid: check.ok, reason: check.ok ? null : check.reason };

    if (pressed) {
      this.drag = def.line ? { i: spot.i, j: spot.j, failed: false } : null;
      this.placeAt(spot.i, spot.j, true);
    } else if (held && this.drag && (spot.i !== this.drag.i || spot.j !== this.drag.j)) {
      const line = cellsOnLine(this.drag.i, this.drag.j, spot.i, spot.j);
      for (let k = 1; k < line.length && this.active; k++) this.placeAt(line[k].i, line[k].j, false);
      this.drag.i = spot.i;
      this.drag.j = spot.j;
    }
    if (!held) this.drag = null;
    return this.state;
  }

  // The first failure of a click or drag is reported; later cells of the same drag fail quietly
  // (dragging across your own walls is normal).
  placeAt(i, j, first) {
    const result = this.sim.place(this.buildingId, i, j);
    if (result.ok) {
      if (BUILDINGS[this.buildingId].unique) this.exit();
      return;
    }
    if (first || (this.drag && !this.drag.failed)) {
      if (this.drag) this.drag.failed = true;
      this.ui.toast(result.reason, 'error');
    }
  }

  showGhost(def, spot, valid, dt) {
    const { ghost } = this;
    ghost.root.visible = true;
    ghost.root.position.set(spot.x, this.engine.heightAt(spot.x, spot.z), spot.z);
    ghost.setGhostValid(valid);
    if (def.connects) ghost.setConnections(this.sim.wallMaskAt(spot.i, spot.j));
    ghost.update(dt);

    const cells = [];
    for (let di = 0; di < def.footprint; di++) {
      for (let dj = 0; dj < def.footprint; dj++) {
        const c = this.sim.cellCenter(spot.i + di, spot.j + dj);
        cells.push({ x: c.x, z: c.z, size: 2, valid });
      }
    }
    const { overlays } = this.engine;
    overlays.cells(cells);
    const stats = def.levels?.[0];
    if (stats) {
      overlays.ring('build-range', spot.x, spot.z, stats.range, RANGE_COLOR, 0.55);
      if (stats.minRange) overlays.ring('build-min-range', spot.x, spot.z, stats.minRange, MIN_RANGE_COLOR, 0.45);
    }
    if (def.lightRadius) overlays.ring('build-light', spot.x, spot.z, def.lightRadius, LIGHT_COLOR, 0.4);
  }
}
