// The big surfaces: table tops, floors and the eight different kinds of road.
// Some roads are laid on top (cloth, paper, a play mat). Others are only marked out, in chalk
// or flour or icing sugar, so the table itself shows through between the lines.
import { THREE } from './kit.js';
import { drawn, pixels, layers, noise, wood, rgb, blend, clamp01, ramp, mix } from './paint.js';

const fill = (g, w, h, colour) => { g.fillStyle = colour; g.fillRect(0, 0, w, h); };
const paint = (name, w, h, draw, repeat) => drawn(name, w, h, draw, { repeat });
const star = (g, x, y, r, colour, wide) => {                       // a woven snowflake
  g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = 'round';
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * r, y + s * r); for (const f of [0.45, 0.72]) for (const side of [-0.8, 0.8]) { g.moveTo(x + c * r * f, y + s * r * f); g.lineTo(x + c * r * f + Math.cos(a + side) * r * 0.3, y + s * r * f + Math.sin(a + side) * r * 0.3); } g.stroke(); }
};
// Threads going over and under, laid on top of whatever has been drawn.
const weave = (g, w, h, strength = 0.16, size = 2) => {
  const image = g.getImageData(0, 0, w, h), d = image.data, slub = noise(9, 200, 6), slub2 = noise(200, 9, 8);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const over = ((x / size) | 0) % 2 === ((y / size) | 0) % 2, k = 1 - strength * (over ? 0.15 : 1) - strength * 0.9 * (slub(x / w, y / h) + slub2(x / w, y / h) - 1); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
  g.putImageData(image, 0, 0);
};

// ---- things you race on top of. `dull` is 0 for a mirror, 1 for chalk; `wear` goes to realism.js.

export const SURFACE = {
  dinner: { dull: 0.92, wear: { grain: 0.09, bump: 0.02, scale: 1.4 }, map: () => paint('dinner', 1024, 1024, (g, w, h) => {
    fill(g, w, h, '#efe6d4'); const n = 4, s = w / n;
    for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(158,26,42,.30)'; g.fillRect(i * s + s * 0.1, 0, s * 0.3, h); g.fillRect(0, i * s + s * 0.1, w, s * 0.3); g.fillStyle = 'rgba(24,84,50,.42)'; g.fillRect(i * s + s * 0.62, 0, s * 0.07, h); g.fillRect(0, i * s + s * 0.62, w, s * 0.07); g.fillStyle = 'rgba(170,128,48,.45)'; g.fillRect(i * s + s * 0.84, 0, 5, h); g.fillRect(0, i * s + s * 0.84, w, 5); }
    weave(g, w, h, 0.17);
  }, 27) },
  candlelit: { dull: 0.88, wear: { grain: 0.16, bump: 0.025, scale: 1.4 }, map: () => paint('candlelit', 1024, 1024, (g, w, h) => {
    fill(g, w, h, '#1d4a35'); const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { star(g, i * s + (j % 2 ? s * 0.75 : s * 0.25), j * s + s / 2, (i + j) % 2 ? 46 : 25, 'rgba(226,188,104,.85)', 5); g.fillStyle = 'rgba(226,188,104,.5)'; g.beginPath(); g.arc(i * s + (j % 2 ? s * 0.25 : s * 0.75), j * s + s / 2, 5, 0, 7); g.fill(); }
    weave(g, w, h, 0.2);
  }, 32) },
  worktop: { dull: 0.2, wear: { grain: 0.03, bump: 0, rough: 0.12 }, map: () => pixels('worktop', 768, 768, (() => {
    const a = noise(90, 90, 2), b = noise(150, 150, 9), c = noise(44, 44, 5), vein = layers(3, 3, 11, 4), cloud = layers(4, 4, 7);
    return (u, v) => { let k = blend(rgb(0xcfcac0), rgb(0xb6afa3), cloud(u, v)); if (a(u, v) > 0.76) k = blend(k, rgb(0x5a5450), 0.75); else if (b(u, v) > 0.8) k = rgb(0xf4f0e8); else if (c(u, v) > 0.83) k = blend(k, rgb(0x9a6f4c), 0.65); const t = Math.abs(vein(u, v) - 0.5); return blend(rgb(0x8d857c), k, 0.55 + 0.45 * ramp(0.0, 0.03, t)); };
  })(), { repeat: 34 }) },
  breakfast: { dull: 0.56, wear: { grain: 0.1, bump: 0.003, rough: 0.3 }, map: () => pixels('breakfast', 1024, 1024, wood({ light: 0xc98a4e, mid: 0xa9672f, dark: 0x6b3a17, boards: 4, seed: 3 }), { repeat: 46 }) },
  fireside: { dull: 0.55, wear: { grain: 0.1, bump: 0.003, rough: 0.3 }, map: () => pixels('fireside', 1024, 1024, wood({ light: 0x8a5d3a, mid: 0x68422a, dark: 0x3a2214, boards: 8, seed: 14, knots: 2 }), { repeat: 52 }) },
  boards: { dull: 0.5, wear: { grain: 0.1, bump: 0.002, rough: 0.3 }, map: () => pixels('boards', 1024, 1024, wood({ light: 0xdda468, mid: 0xb87440, dark: 0x74401e, boards: 9, seed: 27, knots: 2 }), { repeat: 50 }) },
  tub: { dull: 0.1, wear: { grain: 0.03, bump: 0, rough: 0.06 }, map: () => pixels('tub', 256, 256, (() => { const n = layers(4, 4, 3); return (u, v) => blend(rgb(0xdfe7e8), rgb(0xc6d6da), n(u, v)); })(), { repeat: 40 }) },
  tiles: { dull: 0.13, wear: { grain: 0.04, bump: 0, rough: 0.12 }, map: () => pixels('tiles', 1024, 1024, (() => {
    const n = layers(9, 9, 4), s = noise(130, 130, 6), mottle = layers(16, 16, 8), tone = Array.from({ length: 16 }, (_, i) => noise(7, 7, i + 40)(0.3, 0.6));
    return (u, v) => { const x = u * 4, y = v * 4, i = x | 0, j = y | 0, e = Math.min(x - i, y - j, 1 - x + i, 1 - y + j); if (e < 0.016) { const k = 0.8 + s(u, v) * 0.24; return [176 * k, 176 * k, 168 * k]; } const t = tone[j * 4 + i], c = (i + j) % 2 ? blend(rgb(0x1f7f86), rgb(0x2f9ba0), mottle(u, v) * 0.8 + t * 0.4) : blend(rgb(0xf4f3ec), rgb(0xe4e6de), n(u, v) + t * 0.3); const k = 0.86 + 0.14 * ramp(0.016, 0.05, e); return c.map(p => p * k); };
  })(), { repeat: 42 }) },
  desk: { dull: 0.52, wear: { grain: 0.1, bump: 0.003, rough: 0.3 }, map: () => pixels('desk', 1024, 1024, wood({ light: 0x8c5836, mid: 0x6a3c20, dark: 0x3a1c0c, boards: 3, seed: 12 }), { repeat: 50 }) },
  lounge: { dull: 1, wear: { grain: 0.26, bump: 0.08, scale: 1.7 }, map: () => pixels('lounge', 512, 512, (() => { const f = noise(180, 180, 5), g = noise(96, 96, 9), n = layers(5, 5, 12), fleck = noise(140, 140, 17); return (u, v) => { const c = fleck(u, v) > 0.86 ? rgb(0x4f7a6a) : blend(rgb(0x2a4d44), rgb(0x446e62), clamp01(f(u, v) * 0.7 + n(u, v) * 0.5 - 0.1)); return c.map(x => x * (0.74 + g(u, v) * 0.42)); }; })(), { repeat: 24 }) },
  bedtime: { dull: 1, wear: { grain: 0.3, bump: 0.09, scale: 1.7 }, map: () => pixels('bedtime', 512, 512, (() => { const f = noise(170, 170, 2), g = noise(90, 90, 4), n = layers(5, 5, 6); return (u, v) => { const c = blend(rgb(0x3f5488), rgb(0x5c74ad), clamp01(f(u, v) * 0.7 + n(u, v) * 0.5 - 0.1)); return c.map(x => x * (0.72 + g(u, v) * 0.45)); }; })(), { repeat: 24 }) },
};

export const FLOOR = {
  christmas: () => pixels('floor-christmas', 512, 512, wood({ light: 0x7a5030, mid: 0x573320, dark: 0x2e180c, boards: 5, seed: 21 }), { repeat: 60 }),
  kitchen: () => pixels('floor-kitchen', 512, 512, (() => { const n = layers(7, 7, 3); return (u, v) => { const i = (u * 4) | 0, j = (v * 4) | 0, e = Math.min(u * 4 - i, v * 4 - j, 1 - u * 4 + i, 1 - v * 4 + j), c = blend(rgb((i + j) % 2 ? 0xd6cab2 : 0x6f857b), rgb(0x9a9484), n(u, v) * 0.3); return e < 0.014 ? [120, 114, 102] : c; }; })(), { repeat: 90 }),
  bathroom: () => pixels('floor-bathroom', 256, 256, (() => { const n = layers(6, 6, 3); return (u, v) => blend(rgb(0x9fbfc4), rgb(0x86a9af), n(u, v)); })(), { repeat: 60 }),
  bedroom: () => pixels('floor-bedroom', 512, 512, wood({ light: 0xb98d5e, mid: 0x95693e, dark: 0x5e3c20, boards: 6, seed: 33 }), { repeat: 50 }),
};

// ---- roads. Across the picture is across the road; up the picture is along it.

const W = 512, H = 1024;
// Two lines drawn in something powdery. `inside` is what lies between them: [colour, strength].
// lines: [distance from the edge, width, colour] as shares of the road's width.
const dusty = (name, { lines, inside, dust = 0.5, grit = 1 }) => pixels(name, W, H, (() => {
  const wander = noise(1, 9, 3), wander2 = noise(1, 11, 7), rough = noise(150, 300, 5), clump = layers(20, 40, 9, 3), spill = layers(9, 18, 4, 3), tracks = layers(3, 30, 6, 3);
  return (u, v) => {
    const right = u > 0.5, e = (right ? 1 - u : u) + ((right ? wander2 : wander)(0.5, v) - 0.5) * 0.012; let a = 0, colour = rgb(lines[0][2]);
    for (const [at, wide, c] of lines) {
      const d = Math.abs(e - at) / (wide / 2), body = 1 - ramp(0.55, 1.15, d), haze = (1 - ramp(0.5, 4.2, d)) * 0.2 * dust, k = clamp01(body * (0.52 + clump(u, v) * 0.75 - (rough(u, v) < 0.34 * grit ? 0.5 : 0)) + haze * (0.5 + spill(u, v)));
      if (k > a) { a = k; colour = rgb(c); }
    }
    const worn = ramp(0.1, 0.2, e) * inside[1] * (0.55 + spill(u, v) * 0.6), lane = Math.exp(-(((Math.abs(u - 0.5) - 0.13) / 0.055) ** 2)) * 0.13 * tracks(u, v);
    if (a < worn) { a = worn; colour = rgb(inside[0]); }
    if (lane > a) { a = lane; colour = [30, 22, 18]; }
    return [...colour, a * 255];
  };
})());

export const ROAD = {
  dinner: { dull: 0.8, wear: { grain: 0.1, bump: 0.015, scale: 1.5 }, map: () => paint('road-dinner', W, H, (g, w, h) => {      // a red damask runner
    fill(g, w, h, '#8f1526'); for (let y = 0; y < 4; y++) for (const [x, r] of [[0.3, 46], [0.7, 46], [0.5, 30]]) star(g, w * x, h * ((y + (x === 0.5 ? 0.5 : 0)) / 4 + 0.125), r, 'rgba(214,84,84,.38)', 7);
    for (const s of [0, 1]) { const X = v => (s ? w - v : v); const bar = (a, b, c) => { g.fillStyle = c; g.fillRect(Math.min(X(a), X(b)), 0, b - a, h); }; bar(0, 10, '#6d0f1c'); bar(12, 34, '#d2a349'); bar(38, 43, '#5c0c17'); bar(46, 52, '#d2a349'); g.fillStyle = '#6d0f1c'; for (let y = 0; y < h; y += 32) { g.beginPath(); g.arc(X(23), y + 16, 6, 0, 7); g.fill(); } }
    weave(g, w, h, 0.2);
  }) },
  candlelit: { dull: 0.9, see: true, wear: { grain: 0.06, bump: 0.01 }, map: () => dusty('road-candlelit', { lines: [[0.045, 0.06, 0xffffff]], inside: [0xf3efe8, 0.22], dust: 1.5 }) },            // icing sugar
  worktop: { dull: 0.85, see: true, wear: { grain: 0.06, bump: 0.01 }, map: () => dusty('road-worktop', { lines: [[0.04, 0.055, 0xd0402a], [0.095, 0.018, 0xd0402a]], inside: [0xfffaf0, 0.2], dust: 0.5 }) },   // paprika lines, floury middle
  breakfast: { dull: 0.8, see: true, wear: { grain: 0.05, bump: 0 }, map: () => dusty('road-breakfast', { lines: [[0.035, 0.036, 0xfaf6ec]], inside: [0xe9d3b0, 0.09], dust: 0.8 }) },                        // chalk
  tub: { dull: 0.4, see: true, wear: { grain: 0.04, bump: 0 }, map: () => dusty('road-tub', { lines: [[0.04, 0.052, 0x1f6fc4], [0.1, 0.022, 0xe23f4f]], inside: [0x5cc0d4, 0.3], dust: 0.15, grit: 0.6 }) },      // bath crayons
  tiles: { dull: 0.3, see: true, wear: { grain: 0.04, bump: 0 }, map: () => dusty('road-tiles', { lines: [[0.045, 0.07, 0xe0456e]], inside: [0xf7b9c6, 0.5], dust: 0.3, grit: 0.5 }) },                         // lipstick
  desk: { dull: 0.75, wear: { grain: 0.06, bump: 0.006 }, map: () => paint('road-desk', W, H, (g, w, h, random) => {               // lined homework paper
    fill(g, w, h, '#f4f0e2'); g.fillStyle = 'rgba(70,120,190,.42)'; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(205,50,60,.75)'; for (const x of [46, w - 50]) g.fillRect(x, 0, 4, h);
    g.fillStyle = 'rgba(110,90,60,.25)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.font = '600 30px Nunito, sans-serif'; g.fillStyle = 'rgba(40,60,140,.55)'; for (const [t, x, y] of [['7 × 8 = 56', 90, 118], ['must try harder', 200, 412], ['12 + 9 = 21', 110, 664], ['see me!', 300, 874]]) { g.save(); g.translate(x, y); g.rotate(-0.05); g.fillText(t, 0, 0); g.restore(); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(120,95,60,${random() * 0.08})`; g.fillRect(random() * w, random() * h, 4, 2); }
  }) },
  fireside: { dull: 0.85, see: true, wear: { grain: 0.05, bump: 0 }, map: () => dusty('road-fireside', { lines: [[0.04, 0.05, 0xfaf3e2]], inside: [0xf0dcb8, 0.1], dust: 0.7 }) },                              // chalk again, over the rug and all
  lounge: { dull: 0.75, see: true, wear: { grain: 0.05, bump: 0 }, map: () => dusty('road-lounge', { lines: [[0.04, 0.055, 0xf2f8ff]], inside: [0xe6f0fa, 0.11], dust: 1.2 }) },                                       // spray snow
  boards: { dull: 0.7, see: true, wear: { grain: 0.04, bump: 0 }, map: () => dusty('road-boards', { lines: [[0.03, 0.028, 0xfff6e4]], inside: [0xffe9c4, 0.06], dust: 0.5 }) },
  bedtime: { dull: 0.92, wear: { grain: 0.14, bump: 0.03, scale: 1.6 }, map: () => paint('road-bedtime', W, H, (g, w, h) => {        // a printed play mat
    fill(g, w, h, '#4d5260'); for (const s of [0, 1]) { g.fillStyle = '#d9d4c6'; g.fillRect(s ? w - 26 : 0, 0, 26, h); g.fillStyle = '#e8b93a'; g.fillRect(s ? w - 48 : 36, 0, 12, h); } g.fillStyle = '#efece2'; for (let y = 0; y < h; y += 256) g.fillRect(w / 2 - 9, y + 52, 18, 150); weave(g, w, h, 0.2, 3);
  }) },
};

// The raised parts of each road.
const alongRoad = shade => (u, v) => shade(v, u);
export const DECK = {
  dinner: { side: 0x8f5522, map: () => pixels('deck-dinner', 512, 512, (() => { const n = layers(6, 6, 3), p = noise(80, 80, 8); return (u, v) => { const e = Math.min(u, 1 - u), wave = 0.055 + Math.sin(v * 37.7) * 0.018; if (Math.abs(e - wave) < 0.014) return [250, 246, 236]; const c = blend(rgb(0xb87334), rgb(0x8a4e1e), n(u, v)); return c.map(x => x * (p(u, v) > 0.78 ? 0.84 : 1)); }; })()) },                                       // gingerbread and icing
  candlelit: { side: 0x3a1c0f, map: () => pixels('deck-candlelit', 512, 512, (() => { const n = layers(6, 6, 5); return (u, v) => { const x = (u * 4) % 1, y = (v * 4) % 1, e = Math.min(x, y, 1 - x, 1 - y), k = e < 0.05 ? 0.55 : e < 0.11 ? (x < 0.11 || y < 0.11 ? 1.28 : 0.74) : 1; return blend(rgb(0x5a2e17), rgb(0x47220f), n(u, v)).map(c => c * k); }; })()) },           // a chocolate bar
  worktop: { side: 0x9c6a36, map: () => pixels('deck-worktop', 512, 512, alongRoad(wood({ light: 0xe0b679, mid: 0xc18d50, dark: 0x8a5c2c, boards: 3, seed: 8 }))) },                                    // a chopping board
  breakfast: { side: 0x7c1a26, map: () => rulerMap('deck-breakfast') },                                                                                                                             // a ruler across two books
  tub: { side: 0xb98a58, map: () => pixels('deck-tub', 512, 512, (() => { const board = wood({ light: 0xe2b98a, mid: 0xc79763, dark: 0x9a6a3c, boards: 4, seed: 15 }); return (u, v) => { const y = (v * 5) % 1; return y < 0.09 ? [38, 26, 18] : board(u, v).map(c => c * (y < 0.16 ? 1.12 : y > 0.94 ? 0.75 : 1)); }; })()) },               // slats of a bath rack
  tiles: { side: 0xffffff, map: () => ROAD.tiles.map() },
  desk: { side: 0xb98f3e, map: () => rulerMap('deck-desk') },
  fireside: { side: 0x3b3d42, map: () => pixels('deck-fireside', 512, 512, (() => { const n = layers(5, 5, 6, 4), f = noise(90, 90, 3); return (u, v) => { const row = Math.floor(v * 2), x = (u * 1.5 + row * 0.5) % 1, y = (v * 2) % 1, e = Math.min(x / 1.5, y / 2, (1 - x) / 1.5, (1 - y) / 2); const c = blend(rgb(0x62666c), rgb(0x3f4349), n(u, v) + (f(u, v) - 0.5) * 0.3); return e < 0.012 ? [36, 34, 32] : c; }; })()) },              // slate
  lounge: { side: 0xb3172a, map: () => paint('deck-lounge', 512, 512, (g, w, h) => { fill(g, w, h, '#c21f33'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) star(g, i * 128 + (j % 2 ? 96 : 32), j * 128 + 64, (i + j) % 2 ? 34 : 20, 'rgba(255,248,236,.92)', 5); g.fillStyle = '#e8c56a'; g.fillRect(0, 0, 20, h); g.fillRect(w - 20, 0, 20, h); }) },      // Christmas paper
  boards: { side: 0xb98f3e, map: () => rulerMap('deck-boards') },
  bedtime: { side: 0xa9332c, map: () => paint('deck-bedtime', 512, 512, (g, w, h, random) => { fill(g, w, h, '#24262c'); for (let i = 0; i < 26000; i++) { g.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.25)'; g.fillRect(random() * w, random() * h, 2, 2); } g.fillStyle = '#e8a92c'; for (const y of [0, 256]) { g.beginPath(); g.moveTo(256, y + 30); g.lineTo(376, y + 140); g.lineTo(376, y + 206); g.lineTo(256, y + 100); g.lineTo(136, y + 206); g.lineTo(136, y + 140); g.fill(); } }) },     // skateboard grip
};
function rulerMap(name) {
  const board = alongRoad(wood({ light: 0xe6c283, mid: 0xcfa25c, dark: 0xa3743a, boards: 1, seed: 5 }));
  return pixels(name, 512, 1024, board, { over: (g, w, h) => {
    g.fillStyle = '#3a2410'; for (let i = 0; i < 40; i++) { const long = i % 10 === 0 ? 96 : i % 5 === 0 ? 70 : 42, y = (i * h) / 40; g.fillRect(8, y, long, 4); g.fillRect(w - 8 - long, y, long, 4); }
    g.font = '700 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { g.save(); g.translate(150, (i * h) / 4 + 34); g.rotate(-Math.PI / 2); g.fillText(String(i + 1), 0, 0); g.restore(); }
    g.fillStyle = 'rgba(60,34,12,.7)'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
  } });
}

export const chequers = () => paint('chequers', 256, 64, (g, w, h) => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#15151a' : '#ffffff'; g.fillRect(x * 32, y * 32, 32, 32); }
});
export const chevrons = () => paint('chevrons', 128, 128, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = '#ff8a1c'; g.strokeStyle = '#fff4d8'; g.lineWidth = 5; g.lineJoin = 'round';
  for (const y of [0, 64]) { g.beginPath(); g.moveTo(w / 2, y + 4); g.lineTo(w - 6, y + 36); g.lineTo(w - 6, y + 58); g.lineTo(w / 2, y + 28); g.lineTo(6, y + 58); g.lineTo(6, y + 36); g.closePath(); g.stroke(); g.fill(); }
});
export const softSpot = () => paint('soft', 64, 64, (g, w, h) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});

export function nameTag(text, colour) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const g = canvas.getContext('2d');
  g.font = '700 34px "Trebuchet MS", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(244, g.measureText(text).width + 30);
  g.fillStyle = 'rgba(20,18,24,.72)'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 48, 24); g.fill();
  g.strokeStyle = colour; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#fff'; g.fillText(text, 128, 34, 216);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
