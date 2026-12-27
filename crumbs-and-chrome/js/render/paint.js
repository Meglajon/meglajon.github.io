// Tools for painting textures pixel by pixel, and the noise that wood, stone and cloth are
// made from. Everything repeats without a seam.
import { THREE } from './kit.js';
import { seeded } from '../engine/maths.js';

const cache = new Map();
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = hex => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
export const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// noise(across, down, seed) gives a function of (u, v), both 0 to 1, returning 0 to 1.
export function noise(across, down, seed = 1) {
  const random = seeded(seed * 9176 + across * 31 + down), grid = Float32Array.from({ length: across * down }, random);
  return (u, v) => {
    const x = (u - Math.floor(u)) * across, y = (v - Math.floor(v)) * down, i = Math.floor(x), j = Math.floor(y), p = (i + 1) % across, q = (j + 1) % down;
    let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const t = grid[(j % down) * across + (i % across)], r = grid[(j % down) * across + p], c = grid[q * across + (i % across)], d = grid[q * across + p];
    return (t + (r - t) * a) * (1 - b) + (c + (d - c) * a) * b;
  };
}
export function layers(across, down, seed, count = 4) {
  const all = Array.from({ length: count }, (_, i) => noise(across << i, down << i, seed + i)); let total = 0; all.forEach((_, i) => { total += 0.5 ** i; });
  return (u, v) => { let sum = 0; for (let i = 0; i < count; i++) sum += all[i](u, v) * 0.5 ** i; return sum / total; };
}

export function finish(canvas, { repeat, times, clampY } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = clampY ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8;
  if (repeat) t.repeat.set(1 / repeat, 1 / repeat); if (times) t.repeat.set(...times);
  return t;
}
export function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Painted with strokes and shapes: draw(context, width, height, random).
export function drawn(name, w, h, draw, options) {
  if (!cache.has(name)) { const c = canvasOf(w, h); draw(c.getContext('2d'), w, h, seeded(name.length * 131 + name.charCodeAt(0) + name.charCodeAt(name.length - 1) * 7)); cache.set(name, finish(c, options)); }
  return cache.get(name);
}
// Painted a pixel at a time: shade(u, v) returns [red, green, blue] or [red, green, blue, alpha].
// That is slow, so the finished pictures are kept in images/textures and simply loaded. Run
// tools/bake-textures.py after changing a recipe. A missing picture is painted on the spot.
const BAKED = new URL('../../images/textures/', import.meta.url).href, BLANK = '#8d7a64';
export const recipes = new Map();
export function pixels(name, w, h, shade, options = {}) {
  if (cache.has(name)) return cache.get(name);
  const paint = () => { const c = canvasOf(w, h), g = c.getContext('2d'); dots(g, w, h, shade); options.over?.(g, w, h, seeded(name.length * 77)); return c; };
  const blank = canvasOf(4, 4), g = blank.getContext('2d'); if (!name.startsWith('road-')) { g.fillStyle = BLANK; g.fillRect(0, 0, 4, 4); }
  const texture = finish(blank, options), show = image => { texture.dispose(); texture.image = image; texture.needsUpdate = true; };
  recipes.set(name, paint); cache.set(name, texture);
  const picture = new Image(); picture.src = `${BAKED}${name}.webp`;
  picture.decode().then(() => show(picture), () => show(paint()));
  return texture;
}
export function dots(g, w, h, shade) {
  const image = g.createImageData(w, h), d = image.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = shade((x + 0.5) / w, (y + 0.5) / h); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255; }
  g.putImageData(image, 0, 0);
}

// Boards of real-looking wood. The grain runs across the picture.
export function wood({ light, mid, dark, boards = 4, seed = 1, gloss = 0, knots = 0 }) {
  // Each knot pushes the grain aside, the way it does in pine.
  const knot = Array.from({ length: boards }, (_, i) => { const r = seeded(seed * 53 + i * 11); return Array.from({ length: knots }, () => [r(), 0.25 + r() * 0.5, 0.28 + r() * 0.4]); });
  const wave = layers(3, 5, seed, 3), streak = layers(5, 90, seed + 9, 3), fine = noise(24, 420, seed + 5), pore = noise(60, 380, seed + 7), a = rgb(light), b = rgb(mid), c = rgb(dark);
  const tone = Array.from({ length: boards }, (_, i) => seeded(seed * 31 + i * 7)()), slide = Array.from({ length: boards }, (_, i) => seeded(seed * 17 + i * 3)());
  return (u, v) => {
    const at = v * boards, n = Math.floor(at) % boards, edge = Math.min(at - Math.floor(at), 1 - (at - Math.floor(at)));
    const x = u + slide[n], bend = wave(x, v) * 0.16, rings = 0.5 + 0.5 * Math.sin((v * boards * 1.7 + bend * 11 + slide[n] * 9) * 6.283);
    let push = 0, eye = 0;
    for (const [kx, ky, size] of knot[n]) { let dx = Math.abs(u - kx); dx = Math.min(dx, 1 - dx); const dy = (at - Math.floor(at) - ky) / boards, d = Math.sqrt((dx * dx) / 3 + dy * dy) * boards / (size * 0.2); push += Math.exp(-d * 0.7) * Math.sign(dy) * 0.05; if (d < 1) eye = Math.max(eye, 0.75 * (1 - d * d)); else eye = Math.max(eye, 0.22 * Math.max(0, Math.sin(d * 7)) * Math.exp(-(d - 1) * 1.1)); }
    const s = streak(x, v + bend * 0.12 + push), f = fine(x, v + bend * 0.12 + push);
    let t = eye + clamp01(s * 1.25 - 0.22 + rings * 0.22 + (f - 0.5) * 0.4 + (tone[n] - 0.5) * 0.34);
    t = clamp01(t);
    let col = t < 0.5 ? blend(a, b, t * 2) : blend(b, c, t * 2 - 1);
    if (pore(x, v) > 0.8) col = blend(col, c, 0.35);
    const seam = ramp(0.0, 0.016, edge), k = mix(0.22, 1, seam) * (1 + gloss * (1 - ramp(0.016, 0.05, edge)) * 0.12);
    return [col[0] * k, col[1] * k, col[2] * k];
  };
}
