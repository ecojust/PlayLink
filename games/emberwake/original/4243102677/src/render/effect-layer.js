// What the GPU effect layers (particles, shockwaves, loot beams, ground marks) share: a
// transparent ShaderMaterial with the scene fog that never writes depth, on a mesh that is never
// frustum-culled (its vertex shader places every instance) and draws at a fixed place in the order.
import * as THREE from 'three';

// Draw order of the transparent layers: the ground marks (and the heartfire's scorch) under
// everything, the characters' contact shadows and elite auras (crowd.js) over them, then the
// translucent models (ghosts, 0), the models' flames (10), the lit particles, and the additive glows
// last. A batch is one draw, so its order is fixed: layers on the ground go before whatever stands
// on it.
export const ORDER = { marks: -3, contact: -2, auras: -1, matter: 11, glow: 12 };

// For the fragment shader (the vertex shader includes <fog_vertex>): the share of a colour or alpha
// that the scene's FogExp2 (see sky.js) leaves. Light and ground marks fade with it rather than
// turning fog-coloured.
export const FOG_FADE_PARS = /* glsl */ `
  #include <fog_pars_fragment>
  float fogFade() {
    #ifdef USE_FOG
      return exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      return 1.0;
    #endif
  }
`;

// Additive unless `blending` says otherwise; `order` is one of ORDER.
export function effectMesh(geometry, { name, uniforms, vertexShader, fragmentShader, order, blending = THREE.AdditiveBlending, defines = {} }) {
  const material = new THREE.ShaderMaterial({
    name,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms },
    defines,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending,
    fog: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return mesh;
}

// A unit quad (xy in -0.5..0.5) drawn once per instance, for sprites that the vertex shader turns
// to face the camera.
export function spriteGeometry() {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}
