// The portal's two shader quads. The rift is a tear in the air standing on the portal's foot; it turns
// to the camera about Y and leans halfway to the screen (as flame.js does), so the steep game camera
// never sees it squashed or edge-on. The scar lies on the ground around it: glowing fissures, a web of
// cracks and scorched earth. Both read the portal's shape (riftShape in curves.js) per mesh from
// uShape = (height, width, flare, crack), so every portal shares the two materials.
//
//   const shape = new THREE.Vector4(); // set from riftShape(level) every frame
//   root.add(riftMesh(shape, seed), scarMesh(shape, seed));
import * as THREE from 'three';
import { ORDER } from '../../render/effect-layer.js';
import { FX_ORDER, instanceUniforms, premultipliedMaterial } from './fx.js';

// The rift quad in its plane (metres from the foot: x across, y up), with room around the tear for its
// haze, wisps and motes; and the half-size of the scar quad.
const RIFT = { halfWidth: 1.9, bottom: -0.6, top: 4.8 };
const SCAR = 4.4;

const PARS = /* glsl */ `
  uniform vec4 uShape; // height, width, flare, crack
  varying vec2 vPlane; // metres: the rift's plane (x across, y up), or the ground (x, z)
`;

const riftVertex = /* glsl */ `
  varying vec2 vPlane;
  #include <fog_pars_vertex>
  void main() {
    vPlane = position.xy;
    vec3 foot = modelMatrix[3].xyz;
    vec3 toCam = normalize(cameraPosition - foot);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), vec3(toCam.x, 0.0, toCam.z) + vec3(1e-4, 0.0, 0.0)));
    vec3 up = normalize(vec3(0.0, 1.0, 0.0) + cross(toCam, right)); // halfway to the screen's up
    vec4 mv = viewMatrix * vec4(foot + right * position.x + up * position.y, 1.0);
    gl_Position = projectionMatrix * mv;
    #ifdef USE_FOG
      vFogDepth = -mv.z;
    #endif
  }
`;

const riftShade = /* glsl */ `
  const vec3 EDGE = vec3(1.9, 0.62, 3.4);    // the hot rim, HDR violet (bright enough for the bloom's luminance cut)
  const vec3 CORE = vec3(0.2, 0.16, 0.2);    // a little white at the rim's heart
  const vec3 SHINE = vec3(0.34, 0.12, 0.8);  // light around the tear, under the bloom threshold
  const vec3 DEEP = vec3(0.1, 0.025, 0.26);  // the vortex turning in the void
  const vec3 VOID = vec3(0.012, 0.004, 0.024);
  const vec3 FRAME = vec3(${RIFT.halfWidth}, ${RIFT.bottom}, ${RIFT.top}); // the quad: half width, bottom, top
  const float FOOT = 0.1;                    // the tear's lower tip, just above the ground
  const int MOTES = 14;

  // iq's vesica: the lens between two circles of radius r centred d either side of the y axis.
  float sdVesica(vec2 p, float r, float d) {
    p = abs(p);
    float b = sqrt(r * r - d * d);
    return (p.y - b) * d > p.x * b ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r;
  }

  vec4 shade() {
    float t = uTime + uSeed;
    float b = max(1.45 * uShape.x, 1e-3);            // half height
    float a = clamp(0.62 * uShape.y, 1e-3, 0.9 * b); // half width
    vec2 centre = vec2(0.0, FOOT + b);
    vec2 q = vPlane - centre;
    q.x -= 0.1 * b * sin(q.y * 1.3 + 0.5 * sin(t * 0.6)); // it bends a little, breathing
    float d = sdVesica(q, 0.5 * (a + b * b / a), 0.5 * (b * b / a - a));
    d += (fxFbm(vec2(q.x * 3.0, q.y * 2.0 - t * 0.3) + uSeed) - 0.5) * 0.1 * (0.3 + uShape.y); // ragged
    float px = fwidth(d);
    float inside = 1.0 - smoothstep(-px, px, d);

    // Inside: a black-violet void, a slow vortex of faint streaks and a thin light just inside the rim.
    vec2 u = q / vec2(a, b);
    float swirl = fxFbm(fxTurn(t * 0.7 + 3.0 * (1.0 - length(u))) * u * 2.2 + uSeed);
    float streaks = smoothstep(0.5, 0.85, swirl) * (1.0 - 0.6 * clamp(-d / a, 0.0, 1.0));
    vec3 inner = VOID + DEEP * streaks + SHINE * 0.9 * exp(min(d, 0.0) / 0.07);

    // The rim: a thin hot line flickering along its length, flaring while the rift tears. Kept thin, as
    // the bloom spreads all of it into the void.
    float w = max(0.035, px);
    float rim = exp(-d * d / (w * w));
    float flicker = 0.8 + 0.4 * fxNoise(vec2(q.y * 5.0 - t * 3.0, t * 1.3));
    vec3 edge = (EDGE + CORE * rim) * rim * flicker * (1.0 + 1.5 * uShape.z);

    // Outside: a haze and wisps rising off the tear, gone before the quad's edges.
    float beyond = max(d, 0.0);
    vec2 margin = vec2(FRAME.x - abs(vPlane.x), min(vPlane.y - FRAME.y, FRAME.z - vPlane.y));
    float framed = smoothstep(0.0, 0.6, min(margin.x, margin.y)) * uShape.x;
    float haze = exp(-beyond / 0.22);
    float rising = fxFbm(vec2(vPlane.x * 1.8, vPlane.y * 1.2 - t * 0.9) + uSeed * 1.7);
    float wisps = smoothstep(0.52, 0.8, rising) * exp(-beyond / 0.45);
    vec3 outer = SHINE * (0.5 * haze + 0.9 * wisps) * framed;

    // Motes: violet sparks leaving the rim and drifting up and away.
    vec3 motes = vec3(0.0);
    for (int i = 0; i < MOTES; i++) {
      float k = float(i);
      float h1 = fxHash(vec2(k, uSeed)), h2 = fxHash(vec2(k + 31.0, uSeed)), h3 = fxHash(vec2(k + 57.0, uSeed));
      float life = fract(uTime * (0.22 + 0.2 * h1) + h2);
      float side = h3 < 0.5 ? -1.0 : 1.0;
      float along = fract(h3 * 2.0) * 1.8 - 0.9; // where it leaves: -1 the foot … 1 the top
      vec2 from = centre + vec2(side * a * sqrt(1.0 - along * along), b * along);
      vec2 at = from + vec2(side * (0.2 + 0.3 * h1) * life + 0.08 * sin(uTime * 2.3 + k), 1.5 * life);
      float glow = sin(3.14159 * life);
      vec2 off = vPlane - at;
      motes += EDGE * glow * glow * exp(-dot(off, off) / 0.0036);
    }
    motes *= uShape.y;

    vec3 light = mix(outer, inner, inside) + edge + motes;
    float alpha = mix(0.35 * exp(-beyond / 0.2) * framed, 0.96, inside);
    return vec4(light, alpha);
  }
`;

const scarVertex = /* glsl */ `
  varying vec2 vPlane;
  #include <fog_pars_vertex>
  void main() {
    vPlane = position.xz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    #ifdef USE_FOG
      vFogDepth = -mv.z;
    #endif
  }
`;

const scarShade = /* glsl */ `
  const vec3 CRACK = vec3(1.2, 0.36, 2.6);  // glowing fissures: hot violet, but under the bloom's cut, so
                                            // they don't flood the rift's void with light
  const vec3 POOL = vec3(0.16, 0.05, 0.42); // the rift's light on the ground
  const float RAYS = 7.0;
  const float TAU = 6.2831853;

  // The edges between the cells of a jittered grid, as F2 - F1 (0 on an edge): a web of cracks.
  float cellEdge(vec2 x) {
    vec2 n = floor(x), f = fract(x);
    float f1 = 8.0, f2 = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        float dist = length(g + vec2(fxHash(n + g), fxHash(n + g + 17.0)) - f);
        if (dist < f1) { f2 = f1; f1 = dist; } else if (dist < f2) { f2 = dist; }
      }
    }
    return f2 - f1;
  }

  // Piecewise-linear noise in -0.5..0.5: straight runs meeting at sharp kinks, the way ground splits.
  float jag(float s, float seed) {
    float i = floor(s);
    return mix(fxHash(vec2(i, seed)), fxHash(vec2(i + 1.0, seed)), fract(s)) - 0.5;
  }

  // A glowing line: 1 on it, falling off with the distance across it over about its width; drawn at
  // least a pixel wide (and as much dimmer), so it doesn't break up in the distance.
  float line(float across, float width) {
    float w = max(width, 1.2 * fwidth(across));
    return exp(-across * across / (w * w)) * width / w;
  }

  // Fissure k of the RAYS running out from the foot (0 points +Z, toward the fire, and runs longest):
  // its glow at g, pulsing outward, and in lip how dark it has scorched the ground beside it.
  float fissure(vec2 g, float k, float reach, out float lip) {
    float ray = mod(k + 3.0, RAYS) - 3.0; // k is any whole number; the rays are -3..3
    float h = fxHash(vec2(ray, uSeed));
    float angle = (ray + 0.4 * (h - 0.5)) * TAU / RAYS;
    vec2 dir = vec2(sin(angle), cos(angle));
    float along = dot(g, dir);
    float across = dot(g, vec2(dir.y, -dir.x))
      + jag(along * 2.4, ray * 7.3 + uSeed) * 0.45 * min(along, 1.0)
      + jag(along * 9.0, ray * 3.1 + uSeed) * 0.06;
    float len = reach * (abs(ray) < 0.5 ? 1.2 : 0.55 + 0.45 * h);
    float f = clamp(along / max(len, 1e-3), 0.0, 1.0);
    float run = step(0.0, along) * (1.0 - smoothstep(0.65 * len, len, along)) * (1.0 - 0.5 * f);
    lip = exp(-across * across / 0.0144) * run;
    float pulse = 0.6 + 0.4 * sin(along * 3.5 - uTime * 4.0 + h * 6.0);
    return line(across, mix(0.06, 0.012, f)) * run * pulse;
  }

  vec4 shade() {
    float open = uShape.x, crack = uShape.w;
    vec2 g = vPlane;
    float r = length(g);
    float reach = 3.4 * crack;

    // The two fissures either side of this point (a crack can wander past the middle between them).
    float k = floor(atan(g.x, g.y) / TAU * RAYS);
    float lipA, lipB;
    float glow = fissure(g, k, reach, lipA) + fissure(g, k + 1.0, reach, lipB);

    // A broken web of finer cracks around the foot, and the ground scorched dark under it all.
    vec2 warp = vec2(fxNoise(g * 5.0 + uSeed), fxNoise(g * 5.0 + uSeed + 7.7)) - 0.5; // so its edges aren't ruled
    float web = cellEdge(g * 1.4 + uSeed + 0.3 * warp);
    float nearFoot = 1.0 - smoothstep(0.5 * crack, 1.7 * crack, r + 0.4 * (fxNoise(g * 1.3 + uSeed) - 0.5));
    float net = line(web, 0.04) * nearFoot * smoothstep(0.35, 0.6, fxNoise(g * 2.3 + uSeed * 3.1));
    float scorch = crack * (1.0 - smoothstep(0.0, 0.7 * reach + 0.6, r)) * (0.55 + 0.45 * fxFbm(g * 0.9 + uSeed));

    vec3 light = CRACK * (glow + 0.7 * net) + POOL * exp(-r * r / 2.5) * open;
    float alpha = max(0.6 * scorch, 0.5 * crack * max(lipA, lipB)) + 0.5 * min(glow + net, 1.0);
    return vec4(light, min(alpha, 1.0));
  }
`;

let rift = null;
let scar = null;

function riftGeometry() {
  const { halfWidth: w, bottom, top } = RIFT;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w, bottom, 0, w, bottom, 0, w, top, 0, -w, top, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  // The shader turns the quad about the foot: bound where it can reach (for frustum culling).
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 4.3);
  return g;
}

const material = (vertexShader, shade) =>
  premultipliedMaterial({ vertexShader, pars: PARS, shade, uniforms: { uShape: { value: new THREE.Vector4() } } });

// shape: the portal's Vector4 (height, width, flare, crack); seed: its own flicker.
export function riftMesh(shape, seed) {
  rift ??= { geometry: riftGeometry(), material: material(riftVertex, riftShade) };
  const mesh = new THREE.Mesh(rift.geometry, rift.material);
  mesh.renderOrder = FX_ORDER;
  return instanceUniforms(mesh, { uShape: shape, uSeed: seed });
}

export function scarMesh(shape, seed) {
  scar ??= {
    geometry: new THREE.PlaneGeometry(2 * SCAR, 2 * SCAR).rotateX(-Math.PI / 2).translate(0, 0.03, 0),
    material: material(scarVertex, scarShade),
  };
  const mesh = new THREE.Mesh(scar.geometry, scar.material);
  mesh.renderOrder = ORDER.marks; // under every other transparent layer, like the ground marks
  return instanceUniforms(mesh, { uShape: shape, uSeed: seed });
}
