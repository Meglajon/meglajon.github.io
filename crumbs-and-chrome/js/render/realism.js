// What makes plain shapes look real: a fine grain on every surface, darkening where things
// meet the table, and sunlight that comes through a window rather than from nowhere.
// enrich() adds all three to an ordinary three.js material.
import { THREE } from './kit.js';
import { seeded } from '../engine/maths.js';

// Shared by every material, so one change here moves the light everywhere.
export const daylight = {
  uSun: { value: new THREE.Vector3(0.5, 0.7, 0.4) },
  uWindow: { value: 1 },                         // 0 no window, 1 crisp bars of light
  uShade: { value: 0.3 },                        // how much sun still reaches the shaded parts
  uPane: { value: new THREE.Vector2(30, 21) },
  tGrain: { value: null },
};

// Four kinds of roughness in one repeating picture: fine speckle, soft blotches, scratches, pores.
function grain() {
  const n = 256, random = seeded(77), data = new Uint8Array(n * n * 4);
  const smoothNoise = cells => {
    const grid = Float32Array.from({ length: cells * cells }, random), out = new Float32Array(n * n), ease = t => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j), g = (p, q) => grid[((q % cells) * cells) + (p % cells)];
      out[y * n + x] = (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
    }
    return out;
  };
  const mix = (...parts) => { const out = new Float32Array(n * n); for (const [cells, k] of parts) { const s = smoothNoise(cells); for (let i = 0; i < out.length; i++) out[i] += s[i] * k; } return out; };
  const fine = mix([128, 0.5], [64, 0.3], [32, 0.2]), blotch = mix([4, 0.5], [8, 0.28], [16, 0.22]), pores = mix([48, 0.6], [96, 0.4]);
  const scratch = new Float32Array(n * n).fill(0.5);
  for (let k = 0; k < 90; k++) {
    let x = random() * n, y = random() * n; const a = random() * 6.28, long = 20 + random() * 70, deep = (random() - 0.5) * 0.5;
    for (let i = 0; i < long; i++) { scratch[(Math.floor(y) & 255) * n + (Math.floor(x) & 255)] += deep; x += Math.cos(a); y += Math.sin(a); }
  }
  for (let i = 0; i < n * n; i++) data.set([fine[i] * 255, blotch[i] * 255, Math.max(0, Math.min(1, scratch[i])) * 255, (pores[i] > 0.62 ? 1 - (pores[i] - 0.62) * 2.6 : 1) * 255], i * 4);
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const SHARED = /* glsl */`
uniform vec3 uSun; uniform float uWindow, uShade, uGrain, uBump, uRough, uFoot, uScale; uniform vec2 uPane; uniform sampler2D tGrain;
varying vec3 vWorldAt, vOwnAt, vOwnNormal;
// Follow the sunbeam down from this point to the table and see which bit of window it came through.
float windowLight(vec3 p) {
  vec2 q = p.xz - uSun.xz / uSun.y * p.y;
  vec2 along = normalize(uSun.xz);
  q = vec2(dot(q, along), dot(q, vec2(-along.y, along.x))) / uPane + vec2(0.18, 0.31);
  vec2 bar = abs(fract(q) - 0.5);
  float open = smoothstep(0.5, 0.437, bar.x) * smoothstep(0.5, 0.43, bar.y);
  vec2 wall = abs(fract(q / vec2(3.0, 2.0)) - 0.5);
  open *= smoothstep(0.5, 0.40, wall.x) * smoothstep(0.5, 0.41, wall.y);
  float leaves = texture2D(tGrain, q * 0.21).g * 0.65 + texture2D(tGrain, q * 0.63 + 0.3).g * 0.35;
  open *= mix(0.62, 1.0, smoothstep(0.36, 0.5, leaves));
  return mix(1.0, mix(uShade, 1.0, open), uWindow);
}
vec3 bumped(vec3 at, vec3 n, float h, float facing) {
  vec3 sx = dFdx(at), sy = dFdy(at), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * facing;
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}
`;

// grain: how much the colour varies  bump: how rough to the touch  rough: patchy shine
// foot: darkening near the table      scale: size of the texture (bigger number, finer)
export function enrich(material, { grain: g = 0.16, bump = 0.012, rough = 0.18, foot = 0.4, scale = 1 } = {}) {
  daylight.tGrain.value ||= grain();
  const own = { uGrain: { value: g }, uBump: { value: bump }, uRough: { value: rough }, uFoot: { value: foot }, uScale: { value: scale } };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, daylight, own);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt, vOwnAt, vOwnNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 placed = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          placed = instanceMatrix * placed;
        #endif
        vWorldAt = (modelMatrix * placed).xyz; vOwnAt = transformed; vOwnNormal = normal;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${SHARED}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 side = abs(vOwnNormal);
        vec2 flatAt = (side.y > side.x && side.y > side.z ? vOwnAt.xz : side.x > side.z ? vOwnAt.zy : vOwnAt.xy) * uScale;
        vec4 near = texture2D(tGrain, flatAt * 0.31), wide = texture2D(tGrain, flatAt * 0.043 + 0.37);
        float worn = near.r * 0.55 + wide.g * 0.75 - 0.65;
        diffuseColor.rgb *= 1.0 + worn * uGrain * 2.0;
        diffuseColor.rgb *= mix(1.0 - uFoot, 1.0, smoothstep(0.0, 1.5, vWorldAt.y) + step(vWorldAt.y, -0.3));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (worn + (near.b - 0.5) * 0.7) * uRough, 0.035, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uBump > 0.0) normal = bumped(-vViewPosition, normal, (near.r + (near.b - 0.5) * 0.8) * uBump, faceDirection);`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= windowLight(vWorldAt);'));
  };
  material.customProgramCacheKey = () => 'enriched';
  material.userData.own = own;
  return material;
}
