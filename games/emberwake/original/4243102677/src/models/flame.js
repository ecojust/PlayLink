// Stylised shader flame: billboard quads (a body and a hot core per flame) with licking tongues of
// scrolling noise. Each turns to face the camera around Y and leans halfway toward it, so the steep
// game camera doesn't squash it. The body stays below the bloom threshold and only the core is HDR; it
// blends premultiplied (adds light, dims a little behind), so it also reads by day. A batch of flames
// (candles) is one mesh and one draw call. Lights are owned by the render engine.
//
//   const f = createFlame({ height: 1.2, width: 0.7, seed: 3 });
//   parent.add(f.object); f.update(elapsedSeconds); f.setIntensity(0..1.5); f.dispose();
//   const candles = createFlames([{ position: [x, y, z], width, height, seed }, …]); // the same handle
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  attribute float aLayer;
  attribute vec3 aCenter; // the flame's foot, in the mesh's frame
  attribute vec2 aSize; // its width and height
  attribute float aSeed;
  varying vec2 vUv;
  varying float vLayer;
  varying float vSeed;
  void main() {
    vUv = uv;
    vLayer = aLayer;
    vSeed = aSeed;
    vec3 center = (modelMatrix * vec4(aCenter, 1.0)).xyz;
    vec2 scale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)) * aSize;
    vec3 toCam = normalize(cameraPosition - center);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), vec3(toCam.x, 0.0, toCam.z) + vec3(1e-4, 0.0, 0.0)));
    vec3 up = normalize(vec3(0.0, 1.0, 0.0) + cross(toCam, right)); // halfway to the screen's up
    vec3 world = center + right * position.x * scale.x + up * position.y * scale.y + toCam * aLayer * 0.03 * scale.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSeed;
  uniform vec3 uColorOuter;
  uniform vec3 uColorInner;
  varying vec2 vUv;
  varying float vLayer;
  varying float vSeed;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
  }

  void main() {
    float seed = uSeed + vSeed;
    float t = uTime + seed * 7.31;
    float y = vUv.y;
    // The upper flame licks sideways; the core follows the body's sway.
    float sway = (noise(vec2(t * 1.1 + seed * 3.7, y * 1.3 - t * 0.8)) - 0.5) * 0.55 * y * y;
    float x = (vUv.x - 0.5 - sway) * 2.0;
    // Teardrop: rounded base, pointed tip; the core is a narrower, shorter drop.
    float halfWidth = smoothstep(-0.06, 0.24, y) * pow(max(1.0 - y, 0.0), 0.72);
    float n = fbm(vec2(x * 1.5 + seed, y * 2.4 - t * 2.3));
    float d = abs(x) / max(halfWidth, 1e-3) + (n - 0.5) * (0.5 + 1.3 * y);
    float mask = smoothstep(1.0, 0.7, d);
    // Tongues break away near the tip.
    mask *= smoothstep(0.0, 0.18, n + 0.62 - y * 0.9);
    mask *= smoothstep(0.0, 0.06, y);
    float heat = clamp((1.0 - d) * (1.15 - y) + (n - 0.5) * 0.3, 0.0, 1.0);
    vec3 color;
    float alpha;
    if (vLayer < 0.5) {
      color = mix(uColorOuter * 0.55, uColorInner * 0.95, smoothstep(0.15, 0.85, heat));
      alpha = mask * 0.55;
    } else {
      color = mix(uColorInner * 1.1, vec3(2.3, 1.75, 1.05), smoothstep(0.35, 0.95, heat));
      alpha = mask * 0.35;
    }
    mask *= uIntensity;
    if (mask < 0.004) discard;
    gl_FragColor = vec4(color * mask * (0.8 + 0.4 * uIntensity), alpha * uIntensity);
  }
`;

// Per flame, two quads standing on its foot: the body (layer 0) and the core (layer 1, 55 % wide, 62 %
// tall), which the shader turns to the camera.
function flamesGeometry(list) {
  const position = [], uv = [], layer = [], center = [], size = [], seed = [], index = [];
  const box = new THREE.Box3();
  const _c = new THREE.Vector3();
  list.forEach(({ position: at, width, height, seed: s = 0 }, k) => {
    [[1, 1, 0], [0.55, 0.62, 1]].forEach(([w, h, l], q) => {
      position.push(-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let v = 0; v < 4; v++) {
        layer.push(l);
        center.push(...at);
        size.push(width, height);
        seed.push(s);
      }
      const a = (k * 2 + q) * 4;
      index.push(a, a + 1, a + 2, a, a + 2, a + 3);
    });
    // The quads can turn any way about their foot: bound what they can reach (for frustum culling).
    const reach = 0.8 * Math.max(width, height);
    _c.set(at[0], at[1] + height / 2, at[2]);
    box.expandByPoint(_c.clone().addScalar(reach)).expandByPoint(_c.clone().addScalar(-reach));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aLayer', new THREE.Float32BufferAttribute(layer, 1));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  g.setIndex(index);
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

// Flames at `position`s ([x, y, z] feet in the object's frame), each `width` × `height` with its own
// flicker `seed`, drawn as one mesh; `seed` offsets them all.
export function createFlames(list, { seed = 0, outer = 0xff5a1a, inner = 0xffc35a } = {}) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1 },
      uSeed: { value: seed },
      uColorOuter: { value: new THREE.Color(outer) },
      uColorInner: { value: new THREE.Color(inner) },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(flamesGeometry(list), material);
  mesh.renderOrder = 10;
  const object = new THREE.Group();
  object.add(mesh);
  return {
    object,
    update(time) {
      material.uniforms.uTime.value = time;
    },
    setIntensity(v) {
      object.visible = v > 0.01;
      material.uniforms.uIntensity.value = v;
    },
    dispose() {
      object.removeFromParent();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

export const createFlame = ({ height = 1, width = 0.6, seed = 0, outer, inner } = {}) =>
  createFlames([{ position: [0, 0, 0], width, height }], { seed, outer, inner });
