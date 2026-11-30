// The last colour pass: OutputPass (ACES tone mapping + sRGB) followed, in display space, by a
// storybook paper texture, fine film grain that lives in the mid-tones and a tiny dither against
// banding in the dark night gradients.
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { canvasTexture, fbm } from '../../models/kit.js';

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D tDiffuse;
  uniform sampler2D tPaper;
  uniform float uTime;
  uniform float uPaper;
  uniform float uGrain;
  uniform vec2 uResolution;
  uniform float uPaperScale;

  #include <tonemapping_pars_fragment>
  #include <colorspace_pars_fragment>

  varying vec2 vUv;

  // Dave Hoskins' hash without sine: stable across GPUs.
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec4 c = texture2D(tDiffuse, vUv);
    #ifdef ACES_FILMIC_TONE_MAPPING
      c.rgb = ACESFilmicToneMapping(c.rgb);
    #endif
    #ifdef SRGB_TRANSFER
      c = sRGBTransferOETF(c);
    #endif

    vec2 px = vUv * uResolution;
    // Paper: still blotches plus a fine fibre layer that jumps a few times a second, like a
    // hand-cranked film; slightly stronger toward the corners.
    float frame = floor(uTime * 6.0);
    vec2 jump = vec2(hash12(vec2(frame, 1.7)), hash12(vec2(frame, 9.2)));
    float coarse = texture2D(tPaper, px * uPaperScale).r - 0.5;
    float fine = texture2D(tPaper, px * uPaperScale * 2.7 + jump).g - 0.5;
    float corner = smoothstep(0.2, 1.0, length(vUv - 0.5) * 1.4142);
    c.rgb *= 1.0 + (coarse * 0.8 + fine) * uPaper * (0.7 + 0.6 * corner);

    // Grain: triangular noise, new every frame, faint in the blacks and whites.
    float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    vec2 seed = px + fract(uTime * 7.13) * 431.0;
    float grain = hash12(seed) + hash12(seed + 19.19) - 1.0;
    c.rgb += grain * uGrain * smoothstep(0.0, 0.2, l) * (1.2 - l);

    c.rgb += (hash12(px * 1.37 + 3.1) - 0.5) / 255.0;
    gl_FragColor = c;
  }
`;

// R: soft blotches (tiles every 64 texels at the coarsest octave); G: fine fibre.
function paperTexture() {
  return canvasTexture('render-paper', 256, (ctx, size) => {
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const i = (y * size + x) * 4;
        img.data[i] = 255 * fbm(u * 4, v * 4, { octaves: 5, seed: 31, period: 4 });
        img.data[i + 1] = 255 * fbm(u * 32, v * 32, { octaves: 2, seed: 37, period: 32 });
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { color: false });
}

export class FinishPass extends OutputPass {
  constructor() {
    super();
    Object.assign(this.uniforms, {
      tPaper: { value: paperTexture() },
      uTime: { value: 0 },
      uPaper: { value: 0.05 },
      uGrain: { value: 0.03 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uPaperScale: { value: 1 },
    });
    this.material.fragmentShader = fragmentShader;
  }

  // width/height in buffer pixels; the paper spans half the screen height whatever the density.
  setSize(width, height) {
    this.uniforms.uResolution.value.set(width, height);
    this.uniforms.uPaperScale.value = 2 / height;
  }

  render(renderer, writeBuffer, readBuffer, deltaTime) {
    this.uniforms.uTime.value += deltaTime;
    super.render(renderer, writeBuffer, readBuffer);
  }
}
