import{U as e,io as t,ro as n}from"./three.core-BF58tRDi.js";var r={uTime:{value:0},uSunDir:{value:new n(.4,.6,.3).normalize()},uSunColor:{value:new e(1,.93,.82)},uFogColor:{value:new e(.33,.46,.7)},uFogSunColor:{value:new e(1,.9,.74)},uHaze:{value:new n(125e-6,1/1200,0)},uMist:{value:new n(.0012,1/5,-2)},uCloudMap:{value:null},uCloudRect:{value:new t(0,0,24e3,3300)},uCloudShadowMin:{value:.05},uCloudRot:{value:0},uWind:{value:new t(.8,.6,1,.5)},uNoiseTex:{value:null},uAmbSky:{value:new e(.2,.22,.25)},uAmbGround:{value:new e(.05,.055,.04)}},i=`
#ifndef VM_COMMON
#define VM_COMMON
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform vec3 uFogSunColor;
uniform vec3 uHaze;
uniform vec3 uMist;
uniform sampler2D uCloudMap;
uniform vec4 uCloudRect;
uniform float uCloudShadowMin;
uniform float uCloudRot;
uniform vec4 uWind;
uniform sampler2D uNoiseTex;
uniform vec3 uAmbSky;
uniform vec3 uAmbGround;
// hemispherical ambient radiance for a world-space normal
vec3 vmAmbient(vec3 n) { return mix(uAmbGround, uAmbSky, n.y * 0.5 + 0.5); }

float vmFogIntegral(vec3 layer, float camY, float dy, float dist) {
  // (exp(-h0) - exp(-h1)) / (h1 - h0): stays finite for a shallow layer seen from high above
  float b = layer.y;
  float h0 = b * (camY - layer.z), t = b * dy;
  float e0 = exp(-max(h0, -8.0));
  float f = abs(t) > 1e-3 ? (e0 - exp(-max(h0 + t, -8.0))) / t : e0 * (1.0 - 0.5 * t);
  return layer.x * dist * f;
}
// transmittance of the atmosphere between the camera and a world position
float vmFogTransmittance(vec3 camPos, vec3 worldPos) {
  vec3 v = worldPos - camPos;
  float dist = length(v);
  float od = vmFogIntegral(uHaze, camPos.y, v.y, dist) + vmFogIntegral(uMist, camPos.y, v.y, dist);
  return exp(-od);
}
vec3 vmFogColor(vec3 viewDir) {
  float s = max(dot(viewDir, uSunDir), 0.0);
  float fwd = 0.5 * pow(s, 3.0) + 0.3 * pow(s, 12.0) + 0.2 * pow(s, 48.0);
  // slightly darker / bluer towards the ground, brighter towards the zenith; away from the sun the
  // haze turns cool and dim, towards it a warm glow (separates the ridges against the light)
  float up = clamp(viewDir.y * 2.0 + 0.5, 0.0, 1.0);
  float away = clamp(-dot(viewDir.xz, normalize(uSunDir.xz + 1e-4)), 0.0, 1.0);
  vec3 cool = uFogColor * (0.82 + 0.18 * up) * mix(vec3(1.0), vec3(0.9, 0.96, 1.08), away);
  return mix(cool, uFogSunColor * 1.15, fwd * 0.5);
}
vec3 vmApplyFog(vec3 color, vec3 camPos, vec3 worldPos) {
  float T = vmFogTransmittance(camPos, worldPos);
  return color * T + vmFogColor(normalize(worldPos - camPos)) * (1.0 - T);
}
// sun visibility through the cloud layer at a world position (0..1)
float vmCloudShadow(vec3 worldPos) {
  vec2 p = worldPos.xz + uSunDir.xz / max(uSunDir.y, 0.05) * (uCloudRect.w - worldPos.y);
  float c = cos(uCloudRot), s = sin(uCloudRot);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
  vec2 uv = (p - uCloudRect.xy) / uCloudRect.z + 0.5;
  float t = texture2D(uCloudMap, uv).r;
  return mix(uCloudShadowMin, 1.0, t);
}
// same with an explicit mip level: a prefiltered shadow for coarse ray-march steps
float vmCloudShadowLod(vec3 worldPos, float lod) {
  vec2 p = worldPos.xz + uSunDir.xz / max(uSunDir.y, 0.05) * (uCloudRect.w - worldPos.y);
  float c = cos(uCloudRot), s = sin(uCloudRot);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
  vec2 uv = (p - uCloudRect.xy) / uCloudRect.z + 0.5;
  return mix(uCloudShadowMin, 1.0, textureLod(uCloudMap, uv, lod).r);
}
#endif
`;function a(e){for(let t in r)e[t]=r[t];return e}export{i as n,a as r,r as t};