import{c as z,r as D,C as d,aj as F,U as M,b as k,ac as x,M as W,ao as N,B as C,av as L,S as H}from"./index-C-zXCmzN.js";const _=`
#include <wb_common>
uniform vec3 uLake;        // x, z, radius
uniform float uWaveHeight;
varying vec3 vWPos;
varying float vCalm;

float wbwDepthAt(vec2 xz) {
  vec2 uv = (xz - uHeightBounds.xy) / uHeightBounds.zw;
  float h = texture2D(uHeightMap, clamp(uv, vec2(0.0), vec2(1.0))).r;
  vec2 o = max(abs(uv - 0.5) - 0.5, 0.0) * uHeightBounds.zw;
  float outside = length(o);
  return mix(uWaterLevel - h, 30.0, smoothstep(0.0, 60.0, outside));
}
float wbwCalm(vec2 xz) {
  return 1.0 - smoothstep(uLake.z * 0.95, uLake.z * 1.35, length(xz - uLake.xy));
}
vec2 wbwRot(vec2 d, float a) { float c = cos(a), s = sin(a); return vec2(c * d.x - s * d.y, s * d.x + c * d.y); }
// Sum of wind-aligned sines. Returns (height, dh/dx, dh/dz).
vec3 wbwWaves(vec2 p, float t) {
  vec2 w = normalize(uWindDir + vec2(1e-4));
  vec3 acc = vec3(0.0);
  vec2 d; float k; float a; float ph;
  d = w;                   k = 0.16; a = 0.34; ph = dot(d, p) * k + t * 1.25;
  acc += vec3(sin(ph) * a, cos(ph) * a * k * d);
  d = wbwRot(w, 0.55);     k = 0.29; a = 0.2;  ph = dot(d, p) * k + t * 1.69 + 1.7;
  acc += vec3(sin(ph) * a, cos(ph) * a * k * d);
  d = wbwRot(w, -0.8);     k = 0.47; a = 0.11; ph = dot(d, p) * k + t * 2.15 + 4.1;
  acc += vec3(sin(ph) * a, cos(ph) * a * k * d);
  d = wbwRot(w, 1.9);      k = 0.83; a = 0.05; ph = dot(d, p) * k + t * 2.85 + 0.6;
  acc += vec3(sin(ph) * a, cos(ph) * a * k * d);
  return acc;
}
float wbwWaveAmp(vec2 xz, float depth, float calm) {
  float fadeFar = 1.0 - smoothstep(240.0, 360.0, length(xz));
  return uWaveHeight * smoothstep(0.15, 4.5, depth) * mix(1.0, 0.18, calm) * fadeFar;
}
`,R=`
#include <common>
#include <fog_pars_vertex>
${_}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float depth = wbwDepthAt(wp.xz);
  float calm = wbwCalm(wp.xz);
  float amp = wbwWaveAmp(wp.xz, depth, calm);
  wp.y += wbwWaves(wp.xz, uTime).x * amp;
  vWPos = wp.xyz;
  vCalm = calm;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,U=`
#include <common>
#include <fog_pars_fragment>
${_}
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uLakeShallow;
uniform vec3 uLakeDeep;
uniform vec3 uFoam;
uniform vec3 uHorizon;

vec2 wbwNoiseGrad(vec2 p) {
  const float e = 0.12;
  float c = wbNoise2(p);
  return vec2(wbNoise2(p + vec2(e, 0.0)) - c, wbNoise2(p + vec2(0.0, e)) - c) / e;
}

void main() {
  vec3 toCam = cameraPosition - vWPos;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-4);
  vec2 xz = vWPos.xz;
  float t = uTime;
  float terrainH = uWaterLevel - wbwDepthAt(xz);
  float depth = max(vWPos.y - terrainH, 0.0);
  float calm = vCalm;

  // ── Normal: analytic waves + scrolling ripples, flattened with distance
  float amp = wbwWaveAmp(xz, depth, calm);
  vec2 grad = wbwWaves(xz, t).yz * amp;
  float near = 1.0 - smoothstep(30.0, 280.0, dist);
  vec2 wdir = normalize(uWindDir + vec2(1e-4));
#ifndef WBW_LOW
  if (dist < 900.0) {
    vec2 r = wbwNoiseGrad(xz * 0.32 + wdir * t * 0.32) * 0.16;
    if (near > 0.01) r += wbwNoiseGrad(xz * 0.95 - vec2(wdir.y, -wdir.x) * t * 0.45 + 3.0) * 0.075 * near;
    grad += r * mix(0.35, 1.0, near) * mix(1.0, 0.45, calm) * (1.0 - smoothstep(500.0, 900.0, dist));
  }
#endif
  grad *= 1.0 - smoothstep(200.0, 1400.0, dist) * 0.8;
  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));
  if (!gl_FrontFacing) N = -N;

  // ── Body colour by optical depth
  float vy = max(abs(V.y), 0.06);
  float optical = depth * (1.0 + 1.8 * (1.0 - vy));
  float dShade = 1.0 - exp(-optical * 0.26);
  vec3 shallow = mix(uShallow, uLakeShallow, calm);
  vec3 deep = mix(uDeep, uLakeDeep, calm);
  vec3 body = mix(shallow, deep, smoothstep(0.0, 1.0, dShade));
  // Brighter turquoise band over sand shallows
  body = mix(body, shallow * 1.25, (1.0 - smoothstep(0.3, 2.5, depth)) * 0.5);

  vec3 L = normalize(uSunDir);
  float sunUp = clamp(L.y * 2.5 + 0.1, 0.0, 1.0);
  vec3 ambient = uSkyColor * 0.62;
  vec3 light = ambient + uSunColor * (0.5 * sunUp);
  body *= light;
  // Light scattering through wave crests facing away from the sun
  float sss = pow(max(dot(V, -L + vec3(0.0, 0.3, 0.0)), 0.0), 4.0) * clamp(dot(grad, -L.xz) * 2.0 + 0.3, 0.0, 1.0);
  body += shallow * uSunColor * sss * 0.35 * sunUp * (1.0 - calm * 0.6);

  // ── Fresnel sky reflection
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 sky = mix(uHorizon, uSkyColor * 1.08, smoothstep(0.0, 0.5, R.y));
  float ndv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  fres = clamp(fres * 1.15, 0.0, 0.95);
  vec3 col = mix(body, sky, fres);

  // ── Sun glints
  vec3 Hs = normalize(L + V);
  float nh = max(dot(N, Hs), 0.0);
  float spec = pow(nh, 420.0) * 7.0 + pow(nh, 70.0) * 0.22;
  col += uSunColor * spec * sunUp;

  // ── Shoreline foam
  float fn = 0.5;
  float fn2 = 0.5;
  if (depth < 3.0) {
    fn = wbNoise2(xz * 0.22 + t * 0.04);
    fn2 = wbNoise2(xz * 0.8 - t * 0.12);
  }
  float edgeW = 0.22 + 0.25 * fn;
  float foamEdge = 1.0 - smoothstep(edgeW * 0.35, edgeW, depth);
  foamEdge *= smoothstep(0.25, 0.55, fn2 + foamEdge * 0.35);
  float ph = depth * 1.25 - t * 0.42 + fn * 1.1;
  float f = fract(ph);
  float band = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.08, 0.26, f));
  float bandFade = 1.0 - smoothstep(0.2, mix(2.4, 1.2, calm), depth);
  band *= bandFade * smoothstep(0.32, 0.62, fn2 + 0.25 * bandFade);
  float foam = clamp(max(foamEdge, band * 0.85), 0.0, 1.0);
  foam *= 1.0 - smoothstep(120.0, 400.0, dist) * 0.7;
  col = mix(col, uFoam * (ambient + uSunColor * 0.8 * sunUp) * 0.92, foam);

  // ── Alpha: soft shore transparency, more opaque with optical depth & fresnel
  float alpha = smoothstep(0.0, 0.1, depth) * mix(0.28, 1.0, smoothstep(0.0, 3.2, optical));
  alpha = max(alpha, fres * smoothstep(0.0, 0.2, depth));
  alpha = max(alpha, foam * smoothstep(0.0, 0.03, depth) * 0.95);

  // ── Seen from below: dim teal with a bright window toward the sky
  if (!gl_FrontFacing) {
    float win = smoothstep(0.55, 0.95, V.y * -1.0);
    col = mix(uDeep * light * 1.3, uSkyColor * 0.9, win * 0.6);
    alpha = 0.92;
  }

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;function E(e,s){const a=new z({name:"water",uniforms:{...e.globals,...F.clone(M.fog),uLake:{value:s},uWaveHeight:{value:1},uShallow:{value:new d("#3fc1c9")},uDeep:{value:new d("#135a7a")},uLakeShallow:{value:new d("#58c2a8")},uLakeDeep:{value:new d("#1d5a6a")},uFoam:{value:new d("#ffffff")},uHorizon:{value:new d("#dfe9ef")}},vertexShader:R,fragmentShader:U,transparent:!0,depthWrite:!0,fog:!0,side:D});return e.settings.quality==="low"&&(a.defines={WBW_LOW:""}),a}function P(){const e=new C;e.setAttribute("position",new L([-1,-1,0,3,-1,0,-1,3,0],3));const s=new z({name:"underwater-overlay",uniforms:{uTint:{value:new d("#1b6f86")},uStrength:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,fragmentShader:`
      uniform vec3 uTint;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        float v = smoothstep(1.2, 0.2, length(vUv - 0.5));
        float a = uStrength * mix(0.75, 0.5, v);
        gl_FragColor = vec4(uTint * mix(0.6, 1.0, vUv.y), a);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),a=new W(e,s);return a.name="underwater-overlay",a.frustumCulled=!1,a.renderOrder=1e4,a.visible=!1,a}const T=720,S=6e3;function B(e){const s=[],a=[],o=e,f=T/o;for(let i=0;i<=o;i++)for(let c=0;c<=o;c++)s.push(-360+c*f,0,-360+i*f);for(let i=0;i<o;i++)for(let c=0;c<o;c++){const g=i*(o+1)+c,y=g+1,b=g+o+1,A=b+1;a.push(g,b,y,b,A,y)}const p=S/2,r=s.length/3;s.push(-3e3,0,-3e3,p,0,-3e3,p,0,p,-3e3,0,p);const v=o,h=(o+1)*(o+1)-1,u=o*(o+1),w=r,m=r+1,t=r+2,n=r+3;a.push(w,0,m,0,v,m),a.push(m,v,t,v,h,t),a.push(t,h,n,h,u,n),a.push(n,u,w,u,0,w);const l=new C;return l.setAttribute("position",new L(s,3)),l.setIndex(a),l.boundingSphere=new H(new k,S),l}async function V(e){const s=E(e,new k(x.lake.x,x.lake.z,36)),a=e.settings.quality==="low"?144:e.settings.quality==="medium"?220:288,o=new W(B(a),s);o.name="water",o.position.y=0,o.frustumCulled=!1,o.receiveShadow=!1,o.castShadow=!1,o.renderOrder=1;const f=P(),p=f.material,r=new N;r.name="water-root",r.add(o,f),e.scene.add(r);const v=(t,n)=>{try{return e.terrain.heightAt(t,n)}catch{return-10}},h=(t,n)=>{const l=0-v(t,n);return l>0?l:0},u=new d,w=s.uniforms.uHorizon.value;let m=0;if(e.debug){const t=e.debug.addFolder("Water");t.add(s.uniforms.uWaveHeight,"value",0,3,.01).name("wave height"),t.addColor({c:"#3fc1c9"},"c").name("shallow").onChange(n=>s.uniforms.uShallow.value.set(n)),t.addColor({c:"#135a7a"},"c").name("deep").onChange(n=>s.uniforms.uDeep.value.set(n)),t.close()}return{level:0,depthAt:h,object:r,update(){const t=e.scene.fog;t&&t.color?u.copy(t.color):e.scene.background instanceof d?u.copy(e.scene.background):u.set("#dfe9ef"),w.lerp(u,.2);const n=e.globals.uCameraPos.value,l=e.time.elapsed,i=0+Math.sin(l*1.3+n.x*.16)*.06,c=+(n.y<i-.05&&h(n.x,n.z)>.1);m+=(c-m)*Math.min(1,Math.max(e.time.realDt,1/120)*10),f.visible=m>.01,p.uniforms.uStrength.value=m},dispose(){e.scene.remove(r),o.geometry.dispose(),s.dispose(),f.geometry.dispose(),p.dispose()}}}export{V as create};
