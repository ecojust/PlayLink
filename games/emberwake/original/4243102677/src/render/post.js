// Post chain (§5.2): the scene renders into a half-float target with a depth texture, the
// composite shader turns it into the graded frame (outlines, night light field, grading, vignette,
// flash), bloom picks up what stays above ~1, and the finish pass tone-maps and adds paper and
// grain. FXAA follows on the presets that have no MSAA or supersampling.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { compositeVertexShader, compositeFragmentShader } from './shaders/composite.js';
import { FinishPass } from './shaders/finish.js';

const BLOOM_STRENGTH = 0.55;
const BLOOM_RADIUS = 0.4;
const BLOOM_THRESHOLD = 1.0;
const BLOOM_KNEE = 0.35; // soft ramp above the threshold instead of a hard cut

class CompositePass extends Pass {
  constructor(scene, camera, uniforms) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.uniforms = uniforms;
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    uniforms.tColor.value = this.sceneTarget.texture;
    uniforms.tDepth.value = this.sceneTarget.depthTexture;
    // Live references: the camera updates these matrices in place.
    uniforms.uProjInv.value = camera.projectionMatrixInverse;
    uniforms.uViewInv.value = camera.matrixWorld;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      name: 'Composite',
      uniforms,
      vertexShader: compositeVertexShader,
      fragmentShader: compositeFragmentShader,
      depthTest: false,
      depthWrite: false,
    }));
  }

  setSamples(samples) {
    if (this.sceneTarget.samples === samples) return;
    this.sceneTarget.samples = samples;
    this.sceneTarget.dispose(); // reallocated with the new sample count on next use
  }

  setSize(width, height) {
    this.sceneTarget.setSize(width, height);
    this.uniforms.uTexel.value.set(1 / width, 1 / height);
  }

  render(renderer, writeBuffer) {
    const { camera } = this;
    this.uniforms.uDepthA.value = camera.far / (camera.far - camera.near);
    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

export class Post {
  constructor(renderer, scene, camera, uniforms) {
    this.uniforms = uniforms;
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.composite = new CompositePass(scene, camera, uniforms);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD);
    this.bloom.highPassUniforms.smoothWidth.value = BLOOM_KNEE;
    this.finish = new FinishPass();
    this.fxaa = new FXAAPass();
    for (const pass of [this.composite, this.bloom, this.finish, this.fxaa]) this.composer.addPass(pass);
  }

  // samples: MSAA for the scene target (0 when the pixel ratio already supersamples).
  setQuality(preset, pixelRatio, samples) {
    this.bloom.enabled = preset.bloom;
    this.fxaa.enabled = preset.fxaa;
    this.composite.setSamples(samples);
    this.uniforms.uOutlines.value = preset.outlines ? 1 : 0;
    this.uniforms.uOutlineStep.value = pixelRatio;
  }

  // CSS size; the composer multiplies by the pixel ratio for every pass.
  setSize(width, height, pixelRatio) {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
  }

  render(dt) {
    this.composer.render(dt);
  }
}
