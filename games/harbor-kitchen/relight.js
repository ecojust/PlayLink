// Add the reflection of a passing dock lamp to the fixed environment bake.
// The surface texture stores view-space normal XY and tagged perceptual roughness.
const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * vec2(.5, -.5) + .5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D ship;
uniform sampler2D surface;
uniform float lampX;
uniform bool highlightsOnly;
varying vec2 uv;
const float pi = 3.14159265;
const vec3 viewUp = vec3(0.0, .7375, .675347);
const vec3 toCamera = vec3(0.0, -.675347, .7375);

vec3 linearRGB(vec3 srgb) {
  return mix(srgb / 12.92, pow((srgb + .055) / 1.055, vec3(2.4)),
             step(vec3(.04045), srgb));
}
vec3 displayRGB(vec3 rgb) {
  return mix(12.92 * rgb, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - .055,
             step(vec3(.0031308), rgb));
}

void main() {
  vec4 base = texture2D(ship, uv);
  vec4 properties = texture2D(surface, uv);
  if (base.a < .001 || properties.a < .001) {
    gl_FragColor = highlightsOnly ? vec4(0.0) : vec4(base.rgb * base.a, base.a);
    return;
  }

  vec2 xy = 2.0 * properties.rg - 1.0;
  vec3 n = normalize(vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))));
  float metal = step(.5, properties.b);
  float rough = clamp((properties.b - .02 - .5 * metal) / .47, .15, 1.0);
  vec2 pixel = uv * vec2(1100.0, 680.0);
  vec3 deckPoint = vec3((pixel.x - 550.0) / 80.0, (381.0 - pixel.y) / 59.0, 0.0);
  vec3 toLamp = vec3(lampX, -5.7, 3.1) - deckPoint;
  float distanceSquared = dot(toLamp, toLamp);
  vec3 worldLight = toLamp * inversesqrt(distanceSquared);
  vec3 light = vec3(worldLight.x, dot(worldLight, viewUp), dot(worldLight, toCamera));
  vec3 halfVector = normalize(light + vec3(0.0, 0.0, 1.0));

  // GGX distribution, height-correlated Smith visibility and Schlick Fresnel.
  float nl = max(dot(n, light), 0.0);
  float nv = max(n.z, .001);
  float nh = max(dot(n, halfVector), 0.0);
  float alpha2 = pow(rough, 4.0);
  float denom = nh * nh * (alpha2 - 1.0) + 1.0;
  float distribution = alpha2 / (pi * denom * denom);
  float visibility = .5 / max(.001,
      nl * sqrt(nv * nv * (1.0 - alpha2) + alpha2) +
      nv * sqrt(nl * nl * (1.0 - alpha2) + alpha2));
  vec3 f0 = mix(vec3(.04), vec3(.62,.66,.70), metal);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - max(halfVector.z, 0.0), 5.0);
  vec3 highlight = distribution * visibility * fresnel * nl *
                   vec3(8.0, 5.8, 3.6) / distanceSquared;
  // The bake has already been tone mapped. Compress only the additional light.
  vec3 baseLinear = linearRGB(base.rgb);
  vec3 lit = baseLinear + (1.0 - baseLinear) * properties.a * highlight / (1.0 + highlight);
  vec3 result = displayRGB(lit);
  if (highlightsOnly) {
    // Encode the light increment for source-atop blending onto the full-size bake.
    vec3 increment = max(result - base.rgb, vec3(0.0));
    vec3 opacity = increment / max(1.0 - base.rgb, vec3(.0001));
    float weight = min(1.0, max(max(opacity.r, opacity.g), opacity.b));
    gl_FragColor = vec4(base.rgb * weight + increment, weight);
  } else {
    gl_FragColor = vec4(result * base.a, base.a);
  }
}`;

export function createHullLighting(shipImage, surfaceImage) {
  if (shipImage.naturalWidth !== surfaceImage.naturalWidth ||
      shipImage.naturalHeight !== surfaceImage.naturalHeight || !shipImage.naturalWidth) return null;
  const canvas = document.createElement('canvas');
  canvas.width = shipImage.naturalWidth;
  canvas.height = shipImage.naturalHeight;
  let gl;
  try {
    // Canvas 2D reuses this frame between lighting updates.
    gl = canvas.getContext('webgl', {antialias:false, depth:false, stencil:false, preserveDrawingBuffer:true});
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    const lowResolution = /swiftshader|llvmpipe|software|lavapipe|swrast|warp/i.test(renderer) && canvas.width > 400;
    let composite;
    if (lowResolution) {
      composite = document.createElement('canvas').getContext('2d');
      if (!composite) return null;
      composite.canvas.width = canvas.width;
      composite.canvas.height = canvas.height;
      canvas.width = Math.ceil(canvas.width / 4);
      canvas.height = Math.ceil(canvas.height / 4);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertexSource], [gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'position');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    for (const [index, name, image] of [[0,'ship',shipImage], [1,'surface',surfaceImage]]) {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, index ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program, name), index);
    }
    if (gl.getError() !== gl.NO_ERROR) throw Error('Hull texture upload failed');
    gl.uniform1i(gl.getUniformLocation(program, 'highlightsOnly'), Number(lowResolution));
    const lamp = gl.getUniformLocation(program, 'lampX');
    let previous = -Infinity;
    return function hullFrame(now) {
      if (gl.isContextLost()) return shipImage;
      if (now - previous >= (lowResolution ? 160 : 80) || now < previous) {
        previous = now;
        gl.uniform1f(lamp, 7.7 * Math.sin(now * .00019));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (composite) {
          composite.globalCompositeOperation = 'copy';
          composite.drawImage(shipImage, 0, 0);
          composite.globalCompositeOperation = 'source-atop';
          composite.drawImage(canvas, 0, 0, shipImage.naturalWidth, shipImage.naturalHeight);
        }
      }
      return composite ? composite.canvas : canvas;
    };
  } catch {
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
}
