// The temple's arcana (§5.3): the nightshard crystal hovering over the altar, the ring of runes on the
// dais and the column of light a summoning raises. temple.js moves them and drives their glow.
//
//   const material = crystalMaterial();          // per temple: material.userData.pulse.value scales its glow
//   model.addMesh(crystalGeometry(), { material });
//   const runes = runeRing();                    // runes.userData.uniforms.uGlow: its brightness
//   const column = lightColumn();                // .uRise 0..1 how far it has climbed, .uFade 1..0 dying away
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../../core/rng.js';
import { ORDER } from '../../render/effect-layer.js';
import { canvasTexture, jitter } from '../kit.js';
import { instanceUniforms, premultipliedMaterial } from '../props/fx.js';
import { cached } from './builder.js';
import { ALTAR, RUNES } from './temple-masonry.js';

// ----------------------------------------------------------------------------------------- crystal

// A gem's outline as fractions of its radius and height: a long point below, a short prism, a point above.
const GEM = [[0, -0.42], [1, -0.12], [0.92, 0.18], [0, 0.58]];

// A shard `radius` wide and `height` tall with `sides` facets round, each facet tinted apart from its
// neighbours (a lathe quad is two triangles in a row) so they catch the light differently.
function shard(rng, radius, height, sides) {
  const outline = GEM.map(([r, y]) => new THREE.Vector2(r * radius, y * height));
  const g = new THREE.LatheGeometry(outline, sides).toNonIndexed();
  const color = [];
  const c = new THREE.Color();
  for (let v = 0; v < g.attributes.position.count; v += 6) {
    const k = rng.range(0.4, 1.35), hue = rng.range(-1, 1); // a little pinker or bluer
    c.setRGB(k * (1 + 0.15 * hue), k, k * (1 - 0.1 * hue));
    for (let i = 0; i < 6; i++) color.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return jitter(g, radius * 0.08, rng.int(1, 9999), 4);
}

// The nightshard, centred on its middle: a six-sided gem well over a metre tall with three splinters
// hanging round it, leaning out, all turning together.
export const crystalGeometry = cached(() => {
  const rng = createRng(4411);
  const parts = [shard(rng, 0.33, 1.36, 6)];
  [-0.28, 0.1, 0.38].forEach((y, k) => {
    const a = (k / 3) * Math.PI * 2 + 0.5, r = 0.6;
    const splinter = shard(rng, rng.range(0.09, 0.11), rng.range(0.38, 0.5), 5);
    parts.push(splinter.rotateZ(-0.35).rotateY(a - Math.PI / 2).translate(Math.sin(a) * r, y, Math.cos(a) * r));
  });
  return mergeGeometries(parts);
});

// Per temple, so each pulses on its own (material.userData.pulse) and flashes with its masonry.
export function crystalMaterial() {
  const material = new THREE.MeshStandardMaterial({
    color: 0x2a1450, emissive: 0x8f5bff, emissiveIntensity: 2.6, roughness: 0.25, metalness: 0.2, flatShading: true, vertexColors: true,
  });
  material.userData.pulse = { value: 1 };
  material.onBeforeCompile = litFromWithin;
  return material;
}

// The facets turned to the eye burn brightest, as if the light came from inside; each facet's tint and
// the pulse scale the glow. (One function for every crystal material, so they share a program.)
function litFromWithin(shader) {
  shader.uniforms.uPulse = this.userData.pulse;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', 'uniform float uPulse;\n#include <common>')
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
      totalEmissiveRadiance *= vColor.rgb * uPulse * (0.55 + 0.9 * pow(abs(dot(normal, normalize(vViewPosition))), 1.5));`);
}

// ------------------------------------------------------------------------------------------- runes

// Runic glyphs as strokes in the box [−1, 1]², the stave along y (−1 toward the ring's rim).
const GLYPHS = [
  [[[0, 1], [0, -1]], [[0, -0.3], [0.6, -0.9]], [[0, 0.2], [0.6, -0.4]]], // fehu
  [[[0, 1], [0, -1]], [[0, -0.2], [-0.6, -0.85]], [[0, -0.2], [0.6, -0.85]]], // algiz
  [[[0, 1], [0, -1]], [[-0.6, -0.4], [0, -1], [0.6, -0.4]]], // tiwaz
  [[[0, 1], [0, -1]], [[0, -0.5], [0.55, 0], [0, 0.5]]], // thurisaz
  [[[0, -1], [0.5, -0.4], [-0.5, 0.8]], [[0, -1], [-0.5, -0.4], [0.5, 0.8]]], // othala
  [[[0, -0.8], [0.55, 0], [0, 0.8], [-0.55, 0], [0, -0.8]]], // ingwaz
  [[[0.45, -0.7], [-0.35, 0], [0.45, 0.7]]], // kenaz
  [[[0.4, -1], [-0.4, -0.3], [0.4, 0.3], [-0.4, 1]]], // sowilo
  [[[-0.45, -1], [-0.45, 1]], [[0.45, -1], [0.45, 1]], [[-0.45, -0.3], [0.45, 0.3]]], // hagalaz
  [[[-0.5, 1], [-0.5, -1], [0.5, -0.2]], [[0.5, 1], [0.5, -1], [-0.5, -0.2]]], // mannaz
  [[[0, 1], [0, -1]], [[-0.45, -0.25], [0.45, 0.25]]], // naudiz
  [[[0, 1], [0, -1], [0.5, -0.55], [0, -0.1]]], // wunjo
  [[[0, 1], [0, -1], [0.55, -0.45]]], // laguz
  [[[0.45, -0.6], [0, -1], [0, 1], [-0.45, 0.6]]], // eihwaz
  [[[-0.55, -0.8], [0.55, 0.8]], [[0.55, -0.8], [-0.55, 0.8]]], // gebo
  [[[0, 1], [0, -1], [0.5, -0.5], [0, 0], [0.5, 0.5], [0, 1]]], // berkano
];
const GLYPH_COUNT = 20;

// White on black: two circles bounding a band of glyphs, a dot between each pair. The ring's uv maps
// the square onto [−outer, outer]² about its centre.
function drawRunes(ctx, size) {
  const rng = createRng(4471);
  const c = size / 2;
  const px = (metres) => (metres / RUNES.outer) * c;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = ctx.fillStyle = '#fff';
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  const band = [RUNES.inner + 0.04, RUNES.outer - 0.05];
  for (const r of band) {
    ctx.beginPath();
    ctx.arc(c, c, px(r), 0, Math.PI * 2);
    ctx.stroke();
  }
  const mid = px((band[0] + band[1]) / 2), half = px(0.085);
  let last = -1;
  for (let k = 0; k < GLYPH_COUNT; k++) {
    let glyph = rng.int(0, GLYPHS.length - 1);
    if (glyph === last) glyph = (glyph + 1) % GLYPHS.length;
    last = glyph;
    const flip = rng.chance(0.3) ? -1 : 1; // some cut mirrored
    const a = (k / GLYPH_COUNT) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.sin(a) * mid, c - Math.cos(a) * mid);
    ctx.rotate(a);
    for (const stroke of GLYPHS[glyph]) {
      ctx.beginPath();
      stroke.forEach(([x, y], i) => (i ? ctx.lineTo(x * half * 0.8 * flip, y * half) : ctx.moveTo(x * half * 0.8 * flip, y * half)));
      ctx.stroke();
    }
    ctx.restore();
    const b = a + Math.PI / GLYPH_COUNT;
    ctx.beginPath();
    ctx.arc(c + Math.sin(b) * mid, c - Math.cos(b) * mid, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

const runeVertex = /* glsl */ `
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const RUNE_PARS = /* glsl */ `
  uniform sampler2D uRunes;
  uniform float uGlow;
  varying vec2 vUv;
`;

const runeShade = /* glsl */ `
  const vec3 VIOLET = vec3(0.62, 0.3, 1.5); // HDR at glow 1
  vec4 shade() {
    float stroke = texture2D(uRunes, vUv).r;
    float halo = texture2D(uRunes, vUv, 3.0).r; // a blurred mip: the light bleeding into the stone
    vec2 q = vUv * 2.0 - 1.0;
    float shimmer = 0.7 + 0.3 * sin(3.0 * atan(q.y, q.x) - uTime * 0.9); // light running round the ring
    return vec4(VIOLET * (stroke + 0.8 * halo) * uGlow * shimmer, 0.0);
  }
`;

let runes = null;

// The rune ring on the dais about the altar; mesh.userData.uniforms.uGlow sets its brightness.
export function runeRing() {
  runes ??= {
    geometry: new THREE.RingGeometry(RUNES.inner, RUNES.outer, 64).rotateX(-Math.PI / 2).translate(ALTAR.x, RUNES.y, ALTAR.z),
    material: premultipliedMaterial({
      vertexShader: runeVertex,
      pars: RUNE_PARS,
      shade: runeShade,
      uniforms: { uRunes: { value: canvasTexture('ew-temple-runes', 512, drawRunes, { color: false }) }, uGlow: { value: 0 } },
    }),
  };
  const mesh = new THREE.Mesh(runes.geometry, runes.material);
  mesh.renderOrder = ORDER.marks; // under the flames, like the ground marks
  return instanceUniforms(mesh, { uGlow: 0 });
}

// ------------------------------------------------------------------------------------ light column

const COLUMN = { radius: 1.05, height: 10 };

const columnVertex = /* glsl */ `
  varying float vAcross; // −1 … 1 across the column as the camera sees it
  varying float vUp;     // 0 at its foot … 1 at its top
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 foot = modelMatrix[3].xz;
    vec2 eye = normalize(cameraPosition.xz - foot + vec2(1e-4, 0.0));
    vAcross = dot(world.xz - foot, vec2(-eye.y, eye.x)) / ${COLUMN.radius.toFixed(2)};
    vUp = position.y / ${COLUMN.height.toFixed(1)};
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const COLUMN_PARS = /* glsl */ `
  uniform float uRise;
  uniform float uFade;
  varying float vAcross;
  varying float vUp;
`;

const columnShade = /* glsl */ `
  const vec3 CORE = vec3(1.25, 1.0, 2.6); // pale lavender, HDR
  const vec3 EDGE = vec3(0.45, 0.14, 1.2); // violet at its sides
  vec4 shade() {
    float depth = sqrt(max(1.0 - vAcross * vAcross, 0.0)); // how much of the column the eye looks through
    float streaks = 0.4 + 1.2 * smoothstep(0.3, 0.75, fxFbm(vec2(vAcross * 3.0, vUp * 3.5 - uTime * 2.2)));
    float head = 1.0 - smoothstep(uRise - 0.12, uRise, vUp); // its climbing top
    float thin = pow(1.0 - vUp, 1.3) * smoothstep(0.0, 0.03, vUp);
    vec3 light = mix(EDGE, CORE, depth * depth) * depth * streaks * head * thin * uFade;
    return vec4(0.5 * light, 0.0); // its near and far walls both draw
  }
`;

let column = null;

// The column of light over the altar, hidden until a summoning shows it.
export function lightColumn() {
  column ??= {
    geometry: new THREE.CylinderGeometry(COLUMN.radius, COLUMN.radius, COLUMN.height, 32, 1, true).translate(0, COLUMN.height / 2, 0),
    material: columnMaterial(),
  };
  const mesh = new THREE.Mesh(column.geometry, column.material);
  mesh.position.set(ALTAR.x, RUNES.y, ALTAR.z);
  mesh.renderOrder = ORDER.glow;
  mesh.visible = false;
  return instanceUniforms(mesh, { uRise: 0, uFade: 0 });
}

function columnMaterial() {
  const material = premultipliedMaterial({
    vertexShader: columnVertex,
    pars: COLUMN_PARS,
    shade: columnShade,
    uniforms: { uRise: { value: 0 }, uFade: { value: 0 } },
  });
  material.side = THREE.DoubleSide;
  return material;
}
