// The render engine (§5.2). It owns the WebGL renderer, the follow camera, sky and lights, the
// ground, effects and overlays, and draws one frame per render(dt) through the post chain. Each run
// hands it the sim's terrain once (setLand); the game adds its models to engine.scene, standing them
// on engine.heightAt, and, every frame, feeds the time of day, the light sources and the point the
// camera follows.
import * as THREE from 'three';
import { QUALITY, pixelRatioFor } from './quality.js';
import { CameraRig } from './camera.js';
import { createFieldUniforms } from './shaders/lightfield.js';
import { createCompositeUniforms } from './shaders/composite.js';
import { createSeeThroughUniforms } from './shaders/see-through.js';
import { Lighting } from './lighting.js';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { createGroundUniforms, Terrain, landSurface } from './terrain.js';
import { createLandUniforms, bakeLand } from './land.js';
import { Scatter } from './scatter.js';
import { Water } from './water.js';
import { Lava } from './lava.js';
import { Fx } from './fx.js';
import { Overlays } from './overlays.js';

const FOV = 40;
const NEAR = 1;
const FAR = 160;
const VIEW_AHEAD = 0.15; // the view centres this share of the camera distance ahead of its target
const MSAA_MAX_RATIO = 1.75; // above this pixel ratio the supersampling already smooths edges
const SEE_FOCUS_HEIGHT = 1; // the see-through circle centres on the chest of whoever the camera follows
const PICK_STRIDE = 1; // m along the pointer's ray between ground checks, out from the camera
const PICK_HALVINGS = 10; // bisections of the stride that first dips under the ground (to 1 mm)
const _v = new THREE.Vector3();

export class RenderEngine {
  constructor(container, { quality }) {
    // The engine's own box inside the container: the WebGL canvas with the overlay canvas on top.
    this.element = document.createElement('div');
    Object.assign(this.element.style, { position: 'absolute', inset: '0', overflow: 'hidden' });
    container.appendChild(this.element);

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false; // reset once per frame, so info covers every pass
    Object.assign(this.renderer.domElement.style, { display: 'block', width: '100%', height: '100%' });
    this.element.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, NEAR, FAR);
    this.shared = { uTime: { value: 0 } };
    this.time = 0;

    this.land = createLandUniforms();
    // The run's ground height (m) at (x, z) on the ground mesh (landSurface), from setLand, which also
    // sets drapeAt, the lake's surface over it. Before the first run (the title screen draws an empty
    // scene) there is no land and the sun's box sits at 0.
    this.heightAt = () => 0;
    const heightAt = (x, z) => this.heightAt(x, z);
    const field = createFieldUniforms(this.land);
    this.lighting = new Lighting(this.scene, field, heightAt);
    this.uniforms = createCompositeUniforms(field);
    this.post = new Post(this.renderer, this.scene, this.camera, this.uniforms);
    this.sky = new Sky(this.scene, this.lighting, this.uniforms, field);
    const ground = createGroundUniforms(this.land);
    this.terrain = new Terrain(this.scene, ground);
    this.water = new Water(this.scene, ground, this.shared, this.lighting.hemi.color);
    this.lava = new Lava(this.scene, ground, this.shared);
    this.scatter = new Scatter(this.scene, ground);
    this.cameraRig = new CameraRig(this.camera);
    this.seeThrough = createSeeThroughUniforms(); // for materials that open around what the camera follows
    // Whatever draws only what the view can reach: cull(camera, shadowDir) runs once the camera and
    // the light have moved for the frame, before anything is drawn.
    this.cullables = new Set();
    this.fx = new Fx(this.scene, {
      shared: this.shared, land: this.land, heightAt, field, lightLevel: this.sky.lightLevel, rig: this.cameraRig, flash: this.uniforms,
    });
    this.overlays = new Overlays(this.element, this.scene, this.camera, this.shared, field, heightAt);

    this.width = this.element.clientWidth;
    this.height = this.element.clientHeight;
    this.pixelRatio = 1;
    this.setQuality(quality);
    new ResizeObserver(([entry]) => this.resize(entry.contentRect.width, entry.contentRect.height)).observe(this.element);
  }

  // The run's terrain (logic/terrain.js): baked into the land textures every shader stands on, the
  // ground mesh, the lakes, the lava and the scatter's crater, and the heights of lights, camera and picking.
  setLand(terrain) {
    const heights = bakeLand(this.land, terrain);
    ({ heightAt: this.heightAt, drapeAt: this.drapeAt } = landSurface(heights));
    this.terrain.setLand(heights, terrain.heightAt);
    this.water.setLand(terrain.cls);
    this.lava.setLand(terrain.fissures, this.heightAt);
    this.scatter.setLand(terrain);
  }

  // 'low' | 'medium' | 'high', live. Changing the light or shadow set recompiles materials once.
  setQuality(name) {
    const preset = QUALITY[name];
    this.pixelRatio = pixelRatioFor(preset);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.lighting.setSunShadow(preset.shadows, preset.shadowMapSize, preset.shadowRadius);
    this.lighting.setPool(preset.pointLights, preset.pointShadow);
    this.post.setQuality(preset, this.pixelRatio, this.pixelRatio > MSAA_MAX_RATIO ? 0 : preset.msaa);
    this.scatter.setDensity(preset.scatter);
    this.resize(this.width, this.height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.post.setSize(width, height, this.pixelRatio);
    this.overlays.setSize(width, height);
  }

  // { phase: 'day'|'dusk'|'night'|'dawn', t: 0..1, bloodMoon }; the look eases toward it.
  setTimeOfDay(time) {
    this.sky.setTimeOfDay(time);
  }

  // [{ x, z, radius, color, intensity, flicker, kind }], every frame; the nearest 32 count. kind is
  // fire, brazier, torch, temple or gear (it sets the light's height); any other kind throws.
  setLightSources(list) {
    this.lighting.setSources(list);
  }

  // The point on the ground under a client-pixel position, or null above the horizon.
  pickGround(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const { camera } = this;
    _v.set(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position);
    return _v.y < 0 ? groundHit(camera.position, _v, this.heightAt) : null;
  }

  // dt 0 redraws a frozen frame (pause).
  render(dt) {
    this.time += dt;
    this.shared.uTime.value = this.time;
    const rig = this.cameraRig;
    rig.update(dt);
    this.seeThrough.uSeeFocus.value.set(rig.goalX, rig.goalY + SEE_FOCUS_HEIGHT, rig.goalZ);
    this.sky.update(dt);
    const shadowDir = this.lighting.sun.castShadow ? this.sky.lightDir : null;
    for (const c of this.cullables) c.cull(this.camera, shadowDir);
    // The sun's shadow box and the scatter and mote windows follow the centre of the view.
    const cx = rig.target.x + rig.forwardX() * VIEW_AHEAD * rig.distance;
    const cz = rig.target.z + rig.forwardZ() * VIEW_AHEAD * rig.distance;
    this.lighting.update(dt, this.time, this.sky, rig.target, cx, cz, rig.distance);
    this.fx.update(dt, cx, cz);
    this.scatter.update(this.time, cx, cz);
    this.overlays.update(dt);
    this.renderer.info.reset();
    this.post.render(dt);
  }
}

// Where the ray from o along the downward v first meets the ground: walked from o every PICK_STRIDE m
// to the first point under the ground, then that stride bisected. A cliff in the way stops the ray at
// its top or face, not on the ground behind it.
export function groundHit(o, v, heightAt) {
  const len = Math.hypot(v.x, v.y, v.z);
  const dx = v.x / len, dy = v.y / len, dz = v.z / len;
  const below = (t) => o.y + dy * t <= heightAt(o.x + dx * t, o.z + dz * t);
  let lo = 0, hi = PICK_STRIDE;
  while (!below(hi)) {
    lo = hi;
    hi += PICK_STRIDE;
  }
  for (let k = 0; k < PICK_HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (below(mid)) hi = mid;
    else lo = mid;
  }
  return { x: o.x + dx * hi, z: o.z + dz * hi };
}
