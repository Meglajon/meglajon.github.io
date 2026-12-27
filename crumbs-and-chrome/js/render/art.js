// Pictures painted onto scenery: china patterns, labels, toast, book covers.
import { THREE } from './kit.js';
import { enrich } from './realism.js';
import { drawn, pixels, layers, noise, rgb, blend, clamp01, ramp, wood } from './paint.js';

const BLUE = '#2b4d96', fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const speckle = (g, w, h, random, n, colours, size) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(random() * colours.length)]; g.beginPath(); g.ellipse(random() * w, random() * h, size * (0.4 + random()), size * (0.3 + random() * 0.7), random() * 3, 0, 7); g.fill(); } };
const china = (g, w, h) => { fill(g, w, h, '#f6f3ea'); };

// A little blue landscape: trees, a pagoda-ish house, a bridge and birds.
function landscape(g, x, y, k, random) {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = g.strokeStyle = BLUE; g.lineCap = 'round';
  g.globalAlpha = 0.5; g.fillRect(-52, 16, 104, 2); for (let i = 0; i < 9; i++) g.fillRect(-50 + random() * 90, 20 + random() * 10, 8 + random() * 14, 1.4); g.globalAlpha = 0.9;
  g.fillRect(-14, -6, 28, 22); g.beginPath(); g.moveTo(-20, -6); g.quadraticCurveTo(0, -14, 20, -6); g.lineTo(9, -18); g.lineTo(-9, -18); g.fill(); g.fillRect(-7, -30, 14, 12); g.beginPath(); g.moveTo(-13, -30); g.quadraticCurveTo(0, -37, 13, -30); g.lineTo(0, -44); g.fill();
  g.fillStyle = '#f6f3ea'; for (const [a, b] of [[-9, 0], [-2, 0], [5, 0], [-2, -27]]) g.fillRect(a, b, 4, 7); g.fillStyle = BLUE;
  for (const [tx, s] of [[-38, 1], [34, 0.85], [48, 0.6]]) { g.lineWidth = 2.6 * s; g.beginPath(); g.moveTo(tx, 16); g.quadraticCurveTo(tx + 3, 0, tx - 2, -14 * s); g.stroke(); for (let i = 0; i < 26; i++) { g.globalAlpha = 0.45 + random() * 0.5; g.beginPath(); g.arc(tx - 2 + (random() - 0.5) * 24 * s, -18 * s + (random() - 0.5) * 20 * s, (1.4 + random() * 2.8) * s, 0, 7); g.fill(); } g.globalAlpha = 0.9; }
  g.lineWidth = 1.3; for (const [bx, by] of [[-14, -48], [24, -40]]) { g.beginPath(); g.moveTo(bx - 5, by - 2); g.quadraticCurveTo(bx - 1, by - 5, bx, by); g.quadraticCurveTo(bx + 1, by - 5, bx + 5, by - 2); g.stroke(); }
  g.restore();
}
const words = (g, text, x, y, size, colour, font = 'Lilita, "Arial Black", sans-serif', weight = 400) => { g.fillStyle = colour; g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); };

function plaster(g, w, h, random) { fill(g, w, h, '#efe0c0'); for (let i = 0; i < 500; i++) { g.fillStyle = random() > 0.5 ? 'rgba(255,250,225,.10)' : 'rgba(150,110,60,.05)'; g.beginPath(); g.ellipse(random() * w, random() * h, 20 + random() * 60, 10 + random() * 30, random() * 3, 0, 7); g.fill(); } }

const lilac = (g, w, h) => { fill(g, w, h, '#cfc8d2'); const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(150,140,170,.25)'); s.addColorStop(0.6, 'rgba(255,240,220,0)'); s.addColorStop(1, 'rgba(255,232,196,.5)'); g.fillStyle = s; g.fillRect(0, 0, w, h); };
// A sprig of leaves, for china, curtains and rugs.
const sprig = (g, x, y, size, turn, stem, leaves, n = 5) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.strokeStyle = stem; g.lineWidth = 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(0.25, 0, 0, -1); g.stroke(); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { g.fillStyle = leaves[(i + (s > 0 ? 1 : 0)) % leaves.length]; g.beginPath(); g.ellipse(0.12 + s * 0.3, 0.75 - i * (1.7 / n), 0.28, 0.12, s * -0.6, 0, 7); g.fill(); } g.restore(); };
const rose = (g, x, y, r, a, b) => { for (let i = 0; i < 5; i++) { g.fillStyle = a; g.beginPath(); g.arc(x + Math.cos(i * 1.257) * r * 0.5, y + Math.sin(i * 1.257) * r * 0.5, r * 0.52, 0, 7); g.fill(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.fill(); };

export const PICTURES = {
  // Wrapped round pots and cups. The picture's width goes right round, its height from bottom to top.
  willow: () => drawn('willow', 1024, 256, (g, w, h, random) => { china(g, w, h); for (let i = 0; i < 5; i++) landscape(g, (i + 0.5) * (w / 5), h * 0.54, 1.35, random); g.fillStyle = BLUE; for (const [y, t] of [[14, 9], [28, 3], [h - 26, 9], [h - 34, 3]]) g.fillRect(0, y, w, t); }),
  bands: () => drawn('bands', 64, 256, (g, w, h) => { china(g, w, h); g.fillStyle = BLUE; g.fillRect(0, 26, w, 17); g.fillRect(0, 60, w, 7); g.fillRect(0, 156, w, 13); g.fillRect(0, 180, w, 5); }),
  flag: () => drawn('flag', 1024, 512, (g, w, h) => {
    china(g, w, h); const W = w / 2;
    for (let n = 0; n < 2; n++) {
      g.save(); g.translate(n * W, 0); g.beginPath(); g.rect(16, 34, W - 32, h - 68); g.clip(); fill(g, W, h, '#23407f');
      const line = (a, b, c, d, t, colour) => { g.strokeStyle = colour; g.lineWidth = t; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
      line(0, 0, W, h, 84, '#f3efe6'); line(W, 0, 0, h, 84, '#f3efe6'); line(-14, 14, W / 2 - 14, h / 2 + 14, 26, '#bf2434'); line(W / 2 + 14, h / 2 - 14, W + 14, h - 14, 26, '#bf2434'); line(W + 14, 14, W / 2 + 14, h / 2 + 14, 26, '#bf2434'); line(W / 2 - 14, h / 2 - 14, -14, h - 14, 26, '#bf2434');
      line(W / 2, 0, W / 2, h, 140, '#f3efe6'); line(0, h / 2, W, h / 2, 140, '#f3efe6'); line(W / 2, 0, W / 2, h, 84, '#bf2434'); line(0, h / 2, W, h / 2, 84, '#bf2434'); g.restore();
    }
  }),
  gingham: () => drawn('gingham', 256, 256, (g, w, h) => { fill(g, w, h, '#fbf6ee'); g.fillStyle = 'rgba(196,30,46,.55)'; for (let i = 0; i < 6; i++) { g.fillRect(i * 43, 0, 21, h); g.fillRect(0, i * 43, w, 21); } g.fillStyle = 'rgba(120,20,30,.10)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); }),
  gingerbread: () => pixels('gingerbread', 128, 128, (() => { const n = layers(6, 6, 3), p = noise(60, 60, 8); return (u, v) => { const c = blend(rgb(0xc47c38), rgb(0x8f5220), n(u, v)); const k = p(u, v) > 0.78 ? 0.82 : 1; return c.map(x => x * k); }; })()),
  // A slice seen from above: crust round the edge, uneven browning, butter soaked in.
  toast: () => pixels('toast', 512, 512, (() => {
    const big = layers(4, 4, 21, 3), mid = layers(14, 14, 5, 4), hole = noise(46, 46, 9), tiny = noise(120, 120, 4);
    return (u, v) => {
      const e = Math.min(u, v, 1 - u, 1 - v), brown = clamp01(big(u, v) * 1.0 + mid(u, v) * 0.55 - 0.42 + (1 - ramp(0.02, 0.16, e)) * 0.55);
      let c = brown < 0.5 ? blend(rgb(0xf0c47a), rgb(0xcb8434), brown * 2) : blend(rgb(0xcb8434), rgb(0x6d3a12), (brown - 0.5) * 2);
      const h = hole(u, v), k = (h > 0.74 ? 0.74 : 1) * (0.9 + tiny(u, v) * 0.2); return c.map(x => x * k);
    };
  })()),
  crust: () => pixels('crust', 256, 64, (() => { const n = layers(10, 4, 2, 4), h = noise(70, 20, 6); return (u, v) => { const c = blend(rgb(0xa8662a), rgb(0x5e3212), clamp01(n(u, v) * 1.3 - 0.2)); const pale = ramp(0.25, 0.45, v) * (1 - ramp(0.55, 0.75, v)); return blend(c, rgb(0xe3b36c), pale * 0.75).map(x => x * (h(u, v) > 0.7 ? 0.82 : 1)); }; })()),
  egg: () => pixels('egg', 256, 256, (() => { const n = layers(5, 5, 8), s = noise(90, 90, 3); return (u, v) => { const c = blend(rgb(0xc98a5e), rgb(0xb06f45), n(u, v)); return c.map(x => x * (s(u, v) > 0.8 ? 0.88 : 1)); }; })()),
  crumpet: () => pixels('crumpet', 256, 256, (() => { const n = layers(5, 5, 31), h = noise(26, 26, 12); return (u, v) => { const c = blend(rgb(0xe9b45e), rgb(0xb06a24), clamp01(n(u, v) * 1.3 - 0.15)); return c.map(x => x * (0.72 + 0.28 * ramp(0.2, 0.4, h(u, v)))); }; })()),
  sugar: () => pixels('sugar', 256, 256, (() => { const f = noise(110, 110, 2), g = noise(54, 54, 7); return (u, v) => { const k = 205 + f(u, v) * 50 - (g(u, v) < 0.24 ? 30 : 0); return [k, k * 0.99, k * 0.97]; }; })()),
  hoop: () => pixels('hoop', 128, 64, (() => { const n = layers(8, 4, 3), p = noise(50, 26, 5); return (u, v) => { const k = 0.78 + n(u, v) * 0.34 - (p(u, v) > 0.76 ? 0.16 : 0); return [255 * k, 255 * k, 255 * k]; }; })()),
  bark: () => pixels('bark', 256, 256, (() => { const n = layers(18, 4, 4, 4); return (u, v) => { const t = n(u, v), c = blend(rgb(0x3c1d0e), rgb(0x7a4422), ramp(0.3, 0.7, t)); return t > 0.68 ? blend(c, rgb(0xf6efe6), 0.6) : c; }; })()),
  board: () => pixels('board', 512, 512, wood({ light: 0xe0b47a, mid: 0xc08a4c, dark: 0x8a5a2a, boards: 3, seed: 6 })),
  roast: () => pixels('roast', 256, 256, (() => { const n = layers(4, 4, 14, 4), s = noise(70, 70, 5); return (u, v) => { const t = clamp01(n(u, v) * 1.5 - 0.28), c = t < 0.5 ? blend(rgb(0xd98a34), rgb(0xa8551a), t * 2) : blend(rgb(0xa8551a), rgb(0x5e2a0c), t * 2 - 1); return c.map(x => x * (s(u, v) > 0.8 ? 1.12 : 1)); }; })()),
  pudding: () => pixels('pudding', 256, 256, (() => { const n = layers(5, 5, 24, 3), s = noise(38, 38, 5), r = noise(24, 24, 9); return (u, v) => { let c = blend(rgb(0x4a230f), rgb(0x2a1108), n(u, v)); if (s(u, v) > 0.76) c = rgb(0x140805); if (r(u, v) > 0.8) c = rgb(0x8c4a1c); return c; }; })()),
  knit: () => drawn('knit', 128, 128, (g, w, h) => { fill(g, w, h, '#ffffff'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x * 16, y * 16); g.lineTo(x * 16 + 8, y * 16 + 12); g.lineTo(x * 16 + 16, y * 16); g.stroke(); } }),
  terry: () => pixels('terry', 256, 256, (() => { const f = noise(100, 100, 2), n = layers(6, 6, 3); return (u, v) => { const k = 255 * (0.72 + f(u, v) * 0.2 + n(u, v) * 0.12); return [k, k, k]; }; })()),
  paper: () => pixels('paper', 128, 128, (() => { const n = layers(10, 10, 3); return (u, v) => { const k = 238 + n(u, v) * 14; return [k, k * 0.985, k * 0.94]; }; })()),
  pages: () => drawn('pages', 64, 128, (g, w, h, random) => { fill(g, w, h, '#efe4c8'); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(90,60,30,${0.08 + random() * 0.2})`; g.fillRect(0, y, w, 1); } }),
  tin: () => drawn('tin', 1024, 384, (g, w, h, random) => {
    fill(g, w, h, '#f1ead8'); g.fillStyle = '#a92231'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
    g.fillStyle = '#41639c'; let x = 0; while (x < w) { const b = 14 + random() * 34, t = 30 + random() * 74; g.globalAlpha = 0.55 + random() * 0.4; g.fillRect(x, h - 26 - t, b, t); if (random() > 0.6) { g.beginPath(); g.moveTo(x, h - 26 - t); g.lineTo(x + b / 2, h - 52 - t); g.lineTo(x + b, h - 26 - t); g.fill(); } x += b + random() * 5; }
    g.globalAlpha = 1; for (const cx of [230, 742]) { g.fillStyle = '#35558c'; g.fillRect(cx - 15, 92, 30, 266); g.fillRect(cx - 20, 100, 40, 46); g.beginPath(); g.moveTo(cx - 20, 92); g.lineTo(cx, 40); g.lineTo(cx + 20, 92); g.fill(); g.fillStyle = '#f6f0e0'; g.beginPath(); g.arc(cx, 122, 14, 0, 7); g.fill(); g.strokeStyle = '#26406e'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 122); g.lineTo(cx, 112); g.moveTo(cx, 122); g.lineTo(cx + 8, 126); g.stroke(); }
    for (const bx of [420, 930]) { g.fillStyle = '#c4202e'; g.beginPath(); g.roundRect(bx - 80, h - 134, 160, 96, 12); g.fill(); g.fillStyle = '#f6e9d2'; for (let i = 0; i < 6; i++) { g.fillRect(bx - 70 + i * 24, h - 124, 18, 22); if (i < 5) g.fillRect(bx - 70 + i * 24, h - 84, 18, 20); } g.fillStyle = '#22222a'; for (const k of [-46, 46]) { g.beginPath(); g.arc(bx + k, h - 36, 15, 0, 7); g.fill(); } }
    g.strokeStyle = '#41639c'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const bx = random() * w, by = 50 + random() * 70; g.beginPath(); g.moveTo(bx - 9, by - 4); g.quadraticCurveTo(bx - 2, by - 8, bx, by); g.quadraticCurveTo(bx + 2, by - 8, bx + 9, by - 4); g.stroke(); }
  }),
  cereal: () => drawn('cereal', 512, 700, (g, w, h, random) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#d8301f'); s.addColorStop(0.55, '#f08a1c'); s.addColorStop(1, '#ffc93a'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h * 0.62); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = 'rgba(255,240,190,.16)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -600); g.lineTo(60, -600); g.fill(); } g.restore();
    words(g, 'CRUMB', w / 2, 92, 128, '#fff6e0'); words(g, 'HOOPS', w / 2, 200, 128, '#ffd23f'); g.fillStyle = '#f7f3ea'; g.beginPath(); g.ellipse(w / 2, h * 0.7, 190, 74, 0, 0, 7); g.fill(); g.fillStyle = '#2b5aa8'; g.beginPath(); g.moveTo(w / 2 - 190, h * 0.7); g.quadraticCurveTo(w / 2, h * 1.08, w / 2 + 190, h * 0.7); g.fill();
    for (let i = 0; i < 60; i++) { const a = random() * 6.28, r = Math.sqrt(random()); g.strokeStyle = ['#d99a3e', '#c98328', '#e8b65c', '#d2606a'][i % 4]; g.lineWidth = 10; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * r * 160, h * 0.69 + Math.sin(a) * r * 54, 14, 10, 0, 0, 7); g.stroke(); } words(g, 'crunchy oat rings', w / 2, 282, 34, '#fff6e0', 'Nunito, sans-serif', 800);
  }),
  marmalade: () => drawn('marmalade', 1024, 256, (g, w, h) => { fill(g, w, h, '#fbf3de'); for (let i = 0; i < 2; i++) { const x = w * (0.25 + i * 0.5); g.strokeStyle = '#b5541a'; g.lineWidth = 6; g.strokeRect(x - 170, 22, 340, h - 44); words(g, 'Thick Cut', x, 78, 40, '#8a3d12', 'Georgia, serif', 700); words(g, 'MARMALADE', x, 138, 54, '#c0561a', 'Georgia, serif', 700); words(g, 'made on a Sunday', x, 196, 30, '#6a4a2a', 'Georgia, serif', 400); } }),
  jam: () => drawn('jam', 1024, 256, (g, w, h) => { fill(g, w, h, '#fbf3e4'); for (let i = 0; i < 2; i++) { const x = w * (0.25 + i * 0.5); g.strokeStyle = '#a3142c'; g.lineWidth = 6; g.strokeRect(x - 170, 22, 340, h - 44); words(g, 'Strawberry', x, 92, 60, '#a3142c', 'Georgia, serif', 700); words(g, 'JAM', x, 164, 70, '#a3142c', 'Georgia, serif', 700); } }),
  recipes: () => drawn('recipes', 512, 700, (g, w, h, random) => { fill(g, w, h, '#7c1a26'); for (let i = 0; i < 5000; i++) { g.fillStyle = random() > 0.5 ? 'rgba(255,200,190,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(random() * w, random() * h, 3, 2); } g.strokeStyle = '#d9ae5a'; g.lineWidth = 7; g.strokeRect(30, 30, w - 60, h - 60); g.lineWidth = 2; g.strokeRect(44, 44, w - 88, h - 88); ['FAVOURITE', 'TEATIME', 'RECIPES'].forEach((t, i) => words(g, t, w / 2, 170 + i * 82, [50, 72, 72][i], '#e2b964', 'Georgia, serif', 700)); g.fillStyle = '#e2b964'; g.beginPath(); g.ellipse(w / 2, 520, 64, 50, 0, 0, 7); g.fill(); g.lineWidth = 11; g.beginPath(); g.arc(w / 2 - 74, 514, 24, 1.2, 5); g.stroke(); g.beginPath(); g.moveTo(w / 2 + 50, 524); g.quadraticCurveTo(w / 2 + 92, 514, w / 2 + 98, 478); g.stroke(); g.fillRect(w / 2 - 26, 460, 52, 9); g.beginPath(); g.arc(w / 2, 454, 9, 0, 7); g.fill(); }),
  atlas: () => drawn('atlas', 512, 700, (g, w, h, random) => { fill(g, w, h, '#1f4f7c'); for (let i = 0; i < 4000; i++) { g.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(random() * w, random() * h, 3, 2); } g.strokeStyle = '#e8d8a8'; g.lineWidth = 6; g.strokeRect(34, 34, w - 68, h - 68); words(g, 'WORLD', w / 2, 130, 84, '#f1e2b4', 'Georgia, serif', 700); words(g, 'ATLAS', w / 2, 214, 84, '#f1e2b4', 'Georgia, serif', 700); g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 460, 140, 0, 7); g.stroke(); for (const k of [0.35, 0.75]) { g.beginPath(); g.ellipse(w / 2, 460, 140 * k, 140, 0, 0, 7); g.stroke(); } for (const y of [-70, 0, 70]) { g.beginPath(); g.moveTo(w / 2 - Math.sqrt(19600 - y * y), 460 + y); g.lineTo(w / 2 + Math.sqrt(19600 - y * y), 460 + y); g.stroke(); } }),
  maths: () => drawn('maths', 512, 700, (g, w, h) => { fill(g, w, h, '#2f7d4f'); g.fillStyle = '#f6f1e2'; g.fillRect(70, 90, w - 140, 210); words(g, 'MATHS', w / 2, 160, 88, '#1f3a2a'); words(g, 'homework', w / 2, 242, 46, '#2f7d4f', 'Georgia, serif', 700); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(60, 380 + i * 48); g.lineTo(w - 60, 380 + i * 48); g.stroke(); } words(g, '7 × 8 = 54 ?', w / 2, 470, 60, '#ffe08a', 'Nunito, sans-serif', 800); }),
  washing: () => drawn('washing', 1024, 256, (g, w, h) => { fill(g, w, h, '#ffffff'); for (let i = 0; i < 2; i++) { const x = w * (0.25 + i * 0.5); words(g, 'SUDSY', x, 96, 88, '#ffffff'); g.fillStyle = '#1b7fb8'; g.beginPath(); g.ellipse(x, 128, 210, 96, 0, 0, 7); g.fill(); words(g, 'SUDSY', x, 112, 86, '#ffffff'); words(g, 'lots of bubbles', x, 172, 30, '#d9f2ff', 'Nunito, sans-serif', 800); } }),
  flour: () => drawn('flourbag', 512, 640, (g, w, h, random) => { fill(g, w, h, '#ece2cd'); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(120,90,50,${random() * 0.09})`; g.fillRect(random() * w, random() * h, 5, 1); } g.fillStyle = '#28567f'; g.fillRect(0, 190, w, 260); words(g, 'PLAIN', w / 2, 264, 92, '#f6eedb'); words(g, 'FLOUR', w / 2, 364, 92, '#f6eedb'); words(g, '1.5 kg', w / 2, 520, 48, '#28567f'); g.strokeStyle = '#c99a3a'; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 100, 52, 0, 7); g.stroke(); }),
  milk: () => drawn('milklabel', 1024, 256, (g, w, h) => { fill(g, w, h, '#2a62ad'); for (let i = 0; i < 2; i++) { const x = w * (0.25 + i * 0.5); words(g, 'MILK', x, 104, 124, '#ffffff'); words(g, 'fresh this morning', x, 196, 34, '#cfe4ff', 'Nunito, sans-serif', 800); } }),
  // A rug of diamonds and flowers with a border of coloured blocks.
  loungerug: () => drawn('loungerug', 1536, 1060, (g, w, h, random) => {
    const rust = '#a4553c', gold = '#b8904e', green = '#4f6a58', blue = '#5a7080', cream = '#d9caa4', ink = '#22332f', pink = '#cf9a88'; fill(g, w, h, blue);
    const blocks = [rust, gold, green, rust, gold, blue], border = 190;
    const strip = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); for (let i = 0; i < 5; i++) rose(g, x + 24 + random() * (a - 48), y + 24 + random() * (b - 48), 19, [pink, cream][i % 2], rust); sprig(g, x + a / 2, y + b / 2, Math.min(a, b) * 0.36, random() * 3, ink, [ink, cream, green]); g.restore(); };
    for (let i = 0; i < 12; i++) for (const y of [34, h - border + 10]) strip((i * w) / 12, y, w / 12 + 1, border - 44, blocks[(i * 5 + (y > 99 ? 2 : 0)) % 6]);
    for (let i = 0; i < 6; i++) for (const x of [34, w - border + 10]) strip(x, border - 10 + (i * (h - border * 2 + 20)) / 6, border - 44, (h - border * 2 + 20) / 6 + 1, blocks[(i * 5 + (x > 99 ? 3 : 1)) % 6]);
    const line = (inset, t, c, dash = []) => { g.strokeStyle = c; g.lineWidth = t; g.setLineDash(dash); g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); g.setLineDash([]); };
    line(13, 26, '#3c5650'); line(30, 7, gold, [12, 9]); line(border + 16, 44, cream); line(border + 16, 30, '#7c8c86'); line(border + 16, 12, rust, [20, 22]); line(border + 40, 5, ink);
    g.save(); g.beginPath(); g.rect(border + 42, border + 42, w - (border + 42) * 2, h - (border + 42) * 2); g.clip();
    const diamond = (x, y, rx, ry, c, edge) => { g.beginPath(); g.moveTo(x - rx, y); g.lineTo(x, y - ry); g.lineTo(x + rx, y); g.lineTo(x, y + ry); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = edge; g.lineWidth = 9; g.setLineDash([10, 6]); g.stroke(); g.setLineDash([]); };
    const inner = w - (border + 42) * 2, step = inner / 6, x0 = border + 42, my = h / 2;
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = x0 + i * step, y = my + s * 206; diamond(x, y, step / 2, 103, [rust, green, '#b5673f', green][i % 4], cream); sprig(g, x, y, 52, i + s, cream, [pink, cream]); rose(g, x, y, 21, cream, rust); const y2 = my + s * 103; if (i < 6) { diamond(x + step / 2, y2, step / 2, 103, ['#8c94a4', '#7a8a86'][i % 2], cream); sprig(g, x + step / 2, y2, 46, i * 2, ink, [green, cream]); rose(g, x + step / 2, y2, 18, pink, gold); } }
    for (let i = 0; i < 3; i++) { const x = x0 + step * (1 + i * 2); diamond(x, my, step * 0.98, 200, cream, rust); sprig(g, x, my, 128, i * 0.7 - 0.6, ink, [ink, '#5f7a5a', '#8a5a3c'], 7); for (let j = 0; j < 5; j++) rose(g, x + Math.cos(j * 1.3 + i) * 58, my + Math.sin(j * 1.3 + i) * 62, 22, j % 2 ? pink : rust, gold); }
    g.restore(); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(20,14,8,${0.04 + random() * 0.12})`; g.fillRect(0, y, w, 1); }
  }),
  floral: () => drawn('floral', 512, 512, (g, w, h, random) => { fill(g, w, h, '#e6d8be'); for (let i = 0; i < 46; i++) { const x = random() * w, y = random() * h; sprig(g, x, y, 34 + random() * 24, random() * 6.3, '#7a6a4a', [['#8a5560', '#a87a80'], ['#7d7a50', '#a39a68'], ['#9a6a4a', '#c09a78']][i % 3], 6); if (i % 3 === 0) rose(g, x + 20, y, 17, '#b0808a', '#7a3f4c'); } }),
  twig: () => drawn('twig', 512, 512, (g, w, h, random) => { fill(g, w, h, '#d8cebd'); for (let i = 0; i < 15; i++) { let x = random() * w, y = h + 20 - random() * 120, a = -1.9 + random() * 0.8; g.strokeStyle = '#8f8377'; g.lineCap = 'round'; for (let j = 0; j < 15; j++) { g.lineWidth = 4.4 - j * 0.24; g.beginPath(); g.moveTo(x, y); x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); g.stroke(); a += (random() - 0.5) * 0.3; if (j > 3) { g.fillStyle = j % 2 ? '#f3eee4' : '#b9ada0'; g.beginPath(); g.ellipse(x + (j % 2 ? 9 : -9), y - 4, 9, 5, a, 0, 7); g.fill(); } } } }),
  stripes: () => drawn('stripes', 128, 128, (g, w, h) => { fill(g, w, h, '#efe5d2'); g.fillStyle = '#b9a896'; g.fillRect(0, 0, w, 30); g.fillRect(0, 64, w, 30); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(60,40,20,.07)'; g.fillRect(0, y, w, 1); } }),
  leather: () => pixels('leather', 256, 256, (() => { const n = layers(6, 6, 8, 3), f = noise(70, 70, 4), g = noise(120, 120, 11); return (u, v) => { const k = 255 * (0.74 + n(u, v) * 0.22 + f(u, v) * 0.06 - (g(u, v) < 0.2 ? 0.08 : 0)); return [k, k, k]; }; })()),
  lilac: () => drawn('lilacwall', 512, 256, g => lilac(g, 512, 256)),
  // The far wall: a big oak mirror over the Christmas table.
  mirror: () => drawn('mirrorwall', 2048, 768, (g, w, h) => {
    lilac(g, w, h); const x = 930, y = 40, a = 560, b = 270; g.fillStyle = 'rgba(60,40,60,.28)'; g.fillRect(x - 24, y + 14, a + 60, b + 44); g.fillStyle = '#c08a48'; g.fillRect(x - 30, y - 30, a + 60, b + 60); g.fillStyle = '#a8743a'; g.fillRect(x - 30, y + b + 18, a + 60, 12);
    const s = g.createLinearGradient(x, y, x + a, y + b); s.addColorStop(0, '#8f8894'); s.addColorStop(0.6, '#b9b0b4'); s.addColorStop(1, '#ded2c6'); g.fillStyle = s; g.fillRect(x, y, a, b); g.fillStyle = '#4a2a20'; g.fillRect(x + 190, y + 30, 120, b - 30); g.fillStyle = '#6a5648'; g.fillRect(x + 10, y + 190, 150, 80); g.fillStyle = '#3a3438'; g.fillRect(x + 380, y + 60, 60, b - 60); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x + 60, y); g.lineTo(x + 170, y); g.lineTo(x + 40, y + b); g.lineTo(x, y + b); g.lineTo(x, y + 130); g.fill();
    g.strokeStyle = '#b8b4ae'; g.lineWidth = 9; g.beginPath(); g.moveTo(1830, 420); g.lineTo(1860, 210); g.lineTo(1760, 120); g.stroke();
  }),
  // The left wall: green curtains and white vertical blinds.
  blinds: () => drawn('blindswall', 1536, 768, (g, w, h) => {
    lilac(g, w, h); const x = 520, wide = 560; g.fillStyle = '#4a5262'; g.fillRect(x, 60, wide, 480); for (let i = 0; i < 20; i++) { const s = g.createLinearGradient(x + i * 28, 0, x + i * 28 + 27, 0); s.addColorStop(0, '#c9c6c2'); s.addColorStop(0.5, '#f1eee8'); s.addColorStop(1, '#a9a6a4'); g.fillStyle = s; g.fillRect(x + i * 28, 60, 25, 480); }
    for (const cx of [x - 150, x + wide - 20]) for (let i = 0; i < 7; i++) { const s = g.createLinearGradient(cx + i * 25, 0, cx + i * 25 + 25, 0); s.addColorStop(0, '#24403a'); s.addColorStop(0.5, '#4f7a6a'); s.addColorStop(1, '#24403a'); g.fillStyle = s; g.fillRect(cx + i * 25, 30, 26, 640); }
    g.fillStyle = '#ece8e2'; g.fillRect(x - 170, 24, wide + 340, 26);
  }),
  // A red rug with a star in the middle and borders of little flowers.
  persian: () => drawn('persian', 1536, 928, (g, w, h, random) => {
    const deep = '#4a0f1c', red = '#7a1a2a', cream = '#d9c49c', navy = '#1c2038', rust = '#a8422e'; fill(g, w, h, deep);
    const frame = (inset, t, colour) => { g.strokeStyle = colour; g.lineWidth = t; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
    frame(14, 10, navy); frame(26, 4, cream); frame(66, 66, '#5c1422'); frame(104, 4, cream); frame(116, 12, navy); frame(128, 3, rust);
    const flower = (x, y, r, a, b) => { for (let i = 0; i < 6; i++) { g.fillStyle = a; g.beginPath(); g.ellipse(x + Math.cos(i * 1.047) * r * 0.6, y + Math.sin(i * 1.047) * r * 0.6, r * 0.45, r * 0.28, i * 1.047, 0, 7); g.fill(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 0.28, 0, 7); g.fill(); };
    for (let x = 66; x < w - 40; x += 58) for (const y of [66, h - 66]) flower(x, y, 20, (x / 58) % 2 > 1 ? cream : rust, navy); for (let y = 124; y < h - 100; y += 58) for (const x of [66, w - 66]) flower(x, y, 20, (y / 58) % 2 > 1 ? cream : rust, navy);
    g.fillStyle = red; g.fillRect(134, 134, w - 268, h - 268); for (let i = 0; i < 230; i++) flower(150 + random() * (w - 300), 150 + random() * (h - 300), 7 + random() * 9, [deep, navy, rust, '#c49a6a'][i % 4], cream);
    const star = (rx, ry, n, dip, colour) => { g.fillStyle = colour; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? dip : 1; g.lineTo(w / 2 + Math.cos(a) * rx * k, h / 2 + Math.sin(a) * ry * k); } g.fill(); };
    star(400, 268, 8, 0.8, cream); star(388, 258, 8, 0.8, navy); star(330, 214, 8, 0.74, rust); star(312, 200, 8, 0.74, deep); for (let i = 0; i < 16; i++) flower(w / 2 + Math.cos(i * 0.393) * 200, h / 2 + Math.sin(i * 0.393) * 128, 17, cream, rust); star(120, 84, 6, 0.6, cream); star(98, 68, 6, 0.6, red); flower(w / 2, h / 2, 36, navy, cream);
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${0.06 + random() * 0.12})`; g.fillRect(0, y, w, 1); }
  }),
  // The far wall: two windows on to the garden, flowery curtains, and a lamp between them.
  windows: () => drawn('windows', 2048, 768, (g, w, h, random) => {
    plaster(g, w, h, random); const lampX = 1160;
    const glow = g.createRadialGradient(lampX, 250, 10, lampX, 250, 360); glow.addColorStop(0, 'rgba(255,238,180,.95)'); glow.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = glow; g.fillRect(lampX - 380, 0, 760, 640);
    for (const [x, wide] of [[690, 330], [1500, 280]]) {
      const top = 70, tall = 470; g.fillStyle = '#eef0ee'; g.fillRect(x - 24, top - 24, wide + 48, tall + 62); const sky = g.createLinearGradient(0, top, 0, top + tall); sky.addColorStop(0, '#dcebd8'); sky.addColorStop(0.5, '#a9c69a'); sky.addColorStop(1, '#b9b8a8'); g.fillStyle = sky; g.fillRect(x, top, wide, tall);
      for (let i = 0; i < 900; i++) { g.globalAlpha = 0.35; g.fillStyle = ['#5f8a4a', '#86ab62', '#3f6a3a', '#c2d6a0'][i % 4]; g.beginPath(); g.arc(x + random() * wide, top + 30 + random() * (tall - 110), 3 + random() * 9, 0, 7); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = '#f6f6f2'; for (const f of [0, 0.5, 1]) g.fillRect(x + wide * f - 7, top, 14, tall); for (const f of [0, 0.5, 1]) g.fillRect(x, top + tall * f - 8, wide, 16);
      for (const s of [-1, 1]) { const cx = s < 0 ? x - 120 : x + wide - 10, cw = 130; g.save(); g.beginPath(); g.rect(cx, 24, cw, tall + 130); g.clip(); g.fillStyle = '#e9dcc0'; g.fillRect(cx, 0, cw, h); for (let i = 0; i < 90; i++) { const a = cx + random() * cw, b = 24 + random() * (tall + 130); g.fillStyle = i % 3 ? '#a83238' : '#5f7a4a'; g.beginPath(); g.ellipse(a, b, 9, i % 3 ? 8 : 4, random() * 3, 0, 7); g.fill(); g.strokeStyle = '#6f6a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 12, b + 20, a + 2, b + 38); g.stroke(); } for (let i = 0; i < 6; i++) { const f = g.createLinearGradient(cx + i * 22, 0, cx + i * 22 + 22, 0); f.addColorStop(0, 'rgba(60,30,10,.34)'); f.addColorStop(0.5, 'rgba(255,255,255,.14)'); f.addColorStop(1, 'rgba(60,30,10,.34)'); g.fillStyle = f; g.fillRect(cx + i * 22, 0, 22, h); } g.restore(); }
      g.fillStyle = '#4a2a1a'; g.fillRect(x - 150, 14, wide + 300, 13);
    }
    g.strokeStyle = '#26231f'; g.lineWidth = 8; g.beginPath(); g.arc(lampX - 30, 270, 30, 0, 3.14); g.arc(lampX + 30, 270, 30, 3.14, 0, true); g.stroke(); for (const s of [-60, 60]) { g.fillStyle = '#fff8dc'; g.beginPath(); g.ellipse(lampX + s, 226, 14, 30, 0, 0, 7); g.fill(); }
    g.fillStyle = '#a87c3a'; g.fillRect(1100, 400, 130, 110); g.fillStyle = '#f2ead6'; g.fillRect(1108, 408, 114, 94); g.fillStyle = '#5f7f9c'; g.fillRect(1130, 428, 70, 54); g.fillStyle = '#c9875a'; g.fillRect(1130, 462, 70, 20);
  }),
  plaster: () => drawn('plasterwall', 512, 256, (g, w, h, random) => plaster(g, w, h, random)),
  // Rough old stonework.
  stone: () => pixels('stone', 1024, 512, (() => {
    const seeds = Array.from({ length: 260 }, (_, i) => [noise(3, 3, i + 1)(0.31, 0.62) * 1.0, noise(3, 3, i + 400)(0.62, 0.31), noise(3, 3, i + 900)(0.4, 0.5)]), n = layers(12, 12, 4, 4), f = noise(200, 100, 8), warp = layers(10, 10, 6, 2);
    const spots = seeds.map(([a, b, c], i) => [((i * 0.618) % 1), ((i * 0.3247 + a * 0.05) % 1), c, b]);
    return (u, v) => { const x = u + (warp(u, v) - 0.5) * 0.03, y = v + (warp(v, u) - 0.5) * 0.05; let a = 9, b = 9, who = 0; for (let i = 0; i < spots.length; i++) { let dx = Math.abs(x - spots[i][0]); dx = Math.min(dx, 1 - dx) * 2; let dy = Math.abs(y - spots[i][1]); dy = Math.min(dy, 1 - dy) * 1.8; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; who = i; } else if (d < b) b = d; }
      const gap = Math.sqrt(b) - Math.sqrt(a), t = spots[who][2], base = t < 0.4 ? rgb(0xc2a076) : t < 0.6 ? rgb(0xa3937c) : rgb(0xd6b98e), k = (0.72 + n(u, v) * 0.62) * (0.9 + f(u, v) * 0.2), joint = ramp(0.004, 0.03, gap); const c = blend(rgb(0x8a7658), base, joint); return c.map(p => p * k * (0.8 + 0.2 * ramp(0.02, 0.08, gap))); };
  })()),
  beachball: () => drawn('beachball', 256, 64, (g, w, h) => { ['#d9302a', '#f6f3ea', '#2f6fc0', '#f6f3ea', '#f2c132', '#f6f3ea'].forEach((c, i) => { g.fillStyle = c; g.fillRect((i * w) / 6, 0, w / 6 + 1, h); }); }),
  bauble: () => drawn('bauble', 512, 256, (g, w, h) => { fill(g, w, h, '#b01524'); g.fillStyle = '#e8bf5a'; for (const y of [92, 160]) g.fillRect(0, y, w, 7); for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, 102); g.lineTo(x + 52, 129); g.lineTo(x + 32, 156); g.lineTo(x + 12, 129); g.fill(); } }),
  cloth: () => pixels('cloth', 256, 256, (() => { const w1 = noise(128, 8, 3), w2 = noise(8, 128, 5), n = layers(5, 5, 4); return (u, v) => { const k = 255 * (0.74 + w1(u, v) * 0.1 + w2(u, v) * 0.1 + n(u, v) * 0.08); return [k, k, k]; }; })()),
};

const WEARS = { mirror: 'wall', blinds: 'wall', lilac: 'wall', loungerug: 'cloth', floral: 'cloth', twig: 'cloth', stripes: 'cloth', leather: 'leather', windows: 'wall', plaster: 'wall', stone: 'wall', persian: 'cloth', beachball: 'china', bauble: 'china', flag: 'china', willow: 'china', bands: 'china', tin: 'china', egg: 'china', milk: 'china', washing: 'china', gingham: 'cloth', knit: 'cloth', terry: 'cloth', cloth: 'cloth', roast: 'glazed', pudding: 'glazed', toast: 'crumb', crust: 'crumb', crumpet: 'crumb', sugar: 'sugar', hoop: 'crumb', gingerbread: 'crumb', board: 'satin', recipes: 'satin', atlas: 'satin', maths: 'satin', cereal: 'satin' };
const KINDS = {
  china:  [{ roughness: 0.16, envMapIntensity: 1.0 }, { grain: 0.04, bump: 0.001, rough: 0.08, foot: 0.4 }],
  cloth:  [{ roughness: 0.95, envMapIntensity: 0.25 }, { grain: 0.14, bump: 0.03, rough: 0.05, foot: 0.3, scale: 1.6 }],
  leather: [{ roughness: 0.4, envMapIntensity: 0.9 }, { grain: 0.1, bump: 0.012, rough: 0.16, foot: 0.4, scale: 1.2 }],
  glazed: [{ roughness: 0.34, envMapIntensity: 1.0 }, { grain: 0.12, bump: 0.02, rough: 0.22, foot: 0.4 }],
  crumb:  [{ roughness: 0.9, envMapIntensity: 0.35 }, { grain: 0.22, bump: 0.05, rough: 0.1, foot: 0.42, scale: 1.8 }],
  sugar:  [{ roughness: 0.62, envMapIntensity: 0.9 }, { grain: 0.1, bump: 0.05, rough: 0.5, foot: 0.34, scale: 3.2 }],
  satin:  [{ roughness: 0.5, envMapIntensity: 0.6 }, { grain: 0.12, bump: 0.01, rough: 0.16, foot: 0.42 }],
  wall:   [{ roughness: 0.9, envMapIntensity: 1.1, side: THREE.FrontSide, emissive: 0xfff0d8, emissiveIntensity: 0.16 }, { grain: 0.03, bump: 0.01, rough: 0, foot: 0.12, scale: 0.4 }],
  plain:  [{ roughness: 0.75, envMapIntensity: 0.45 }, { grain: 0.08, bump: 0.0015, foot: 0.35 }],
};

// One material per picture, made the first time it is wanted.
export function artShelf() {
  const made = new Map();
  return name => {
    if (!made.has(name)) { const [look, wear] = KINDS[WEARS[name] || 'plain']; made.set(name, enrich(new THREE.MeshStandardMaterial({ map: PICTURES[name](), vertexColors: true, side: THREE.DoubleSide, ...look }), wear)); }
    return made.get(name);
  };
}
