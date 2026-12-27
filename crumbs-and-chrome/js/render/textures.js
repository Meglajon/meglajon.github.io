// Every pattern in the game is painted here in code: tablecloths, worktops, tiles,
// carpets and the eight different kinds of road.
import { THREE } from './kit.js';
import { seeded } from '../engine/maths.js';

const cache = new Map();

function paint(name, w, h, draw, repeat) {
  if (cache.has(name)) return cache.get(name);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h, seeded(name.length * 131 + name.charCodeAt(0)));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  if (repeat) texture.repeat.set(1 / repeat, 1 / repeat);
  cache.set(name, texture);
  return texture;
}

const fill = (g, w, h, colour) => { g.fillStyle = colour; g.fillRect(0, 0, w, h); };
const speckle = (g, w, h, random, count, colours, size) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colours[Math.floor(random() * colours.length)];
    g.beginPath(); g.arc(random() * w, random() * h, size * (0.4 + random()), 0, 7); g.fill();
  }
};
const grain = (g, w, h, random, base, dark, lines) => {
  fill(g, w, h, base);
  g.strokeStyle = dark;
  for (let i = 0; i < lines; i++) {
    const y = random() * h, a = 2 + random() * 5;
    g.globalAlpha = 0.08 + random() * 0.2; g.lineWidth = 0.6 + random() * 2.2;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 + i) * a);
    g.stroke();
  }
  g.globalAlpha = 1;
};
const snowflake = (g, x, y, r, colour) => {
  g.strokeStyle = colour; g.lineWidth = r / 7; g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * r, y + s * r);
    for (const side of [-0.7, 0.7]) { g.moveTo(x + c * r * 0.6, y + s * r * 0.6); g.lineTo(x + c * r * 0.6 + Math.cos(a + side) * r * 0.35, y + s * r * 0.6 + Math.sin(a + side) * r * 0.35); }
    g.stroke();
  }
};

// ---- things you race on top of

export const SURFACE = {
  dinner: () => paint('dinner', 512, 512, (g, w, h) => {
    fill(g, w, h, '#f3ecdd');
    g.fillStyle = 'rgba(178,34,52,.13)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * 128, 0, 64, h); g.fillRect(0, i * 128, w, 64); }
    g.fillStyle = 'rgba(28,107,60,.16)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * 128 + 92, 0, 8, h); g.fillRect(0, i * 128 + 92, w, 8); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) snowflake(g, i * 128 + 32, j * 128 + 32, 17, 'rgba(178,34,52,.4)');
  }, 26),
  candlelit: () => paint('candlelit', 512, 512, (g, w, h, random) => {
    fill(g, w, h, '#1f5a3d');
    speckle(g, w, h, random, 260, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.08)'], 5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) snowflake(g, i * 128 + (j % 2 ? 96 : 32), j * 128 + 64, (i + j) % 2 ? 24 : 14, 'rgba(244,215,140,.5)');
  }, 30),
  worktop: () => paint('worktop', 512, 512, (g, w, h, random) => {
    fill(g, w, h, '#c9c6bd');
    speckle(g, w, h, random, 2600, ['#a9a59b', '#dedbd2', '#8d8a83', '#efece4', '#b98f6a'], 2.6);
  }, 28),
  breakfast: () => paint('breakfast', 512, 512, (g, w, h, random) => {
    for (let k = 0; k < 4; k++) {
      g.save(); g.beginPath(); g.rect(0, k * 128, w, 126); g.clip(); g.translate(0, k * 128);
      grain(g, w, 128, random, ['#c98f56', '#c1854c', '#d09a61', '#bb8048'][k], '#7a4a22', 26);
      g.restore();
    }
  }, 34),
  tub: () => paint('tub', 256, 256, (g, w, h, random) => {
    fill(g, w, h, '#eef4f6');
    speckle(g, w, h, random, 60, ['rgba(150,190,205,.10)'], 14);
  }, 30),
  tiles: () => paint('tiles', 512, 512, (g, w, h, random) => {
    fill(g, w, h, '#b9c9cb');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const dark = (i + j) % 2;
      g.fillStyle = dark ? `hsl(188 ${34 + random() * 8}% ${50 + random() * 5}%)` : `hsl(190 20% ${91 + random() * 4}%)`;
      g.beginPath(); g.roundRect(i * 128 + 3, j * 128 + 3, 122, 122, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(i * 128 + 10, j * 128 + 9); g.lineTo(i * 128 + 116, j * 128 + 9); g.stroke();
    }
  }, 40),
  desk: () => paint('desk', 512, 512, (g, w, h, random) => grain(g, w, h, random, '#8a5a3b', '#40210f', 110), 40),
  bedtime: () => paint('bedtime', 512, 512, (g, w, h, random) => {
    fill(g, w, h, '#4b5f8f');
    for (let i = 0; i < 9000; i++) {
      const x = random() * w, y = random() * h, a = random() * 7;
      g.strokeStyle = ['rgba(255,255,255,.10)', 'rgba(20,26,60,.20)', 'rgba(130,160,220,.18)'][i % 3];
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke();
    }
  }, 26),
};

export const FLOOR = {
  christmas: () => paint('floor-christmas', 512, 512, (g, w, h, random) => grain(g, w, h, random, '#5b3a26', '#2a160b', 90), 60),
  kitchen: () => paint('floor-kitchen', 512, 512, (g, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d8cdb8' : '#7b8f86'; g.fillRect(i * 128, j * 128, 126, 126); }
  }, 90),
  bathroom: () => paint('floor-bathroom', 64, 64, (g, w, h) => fill(g, w, h, '#a9c4c9'), 60),
  bedroom: () => paint('floor-bedroom', 512, 512, (g, w, h, random) => { fill(g, w, h, '#6d5a7d'); speckle(g, w, h, random, 3000, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.08)'], 4); }, 50),
};

// ---- roads. Across the picture is across the road; up the picture is along it.

const ROAD_W = 256, ROAD_H = 512;
const edges = (g, w, h, colour, at, thick) => { g.fillStyle = colour; g.fillRect(at, 0, thick, h); g.fillRect(w - at - thick, 0, thick, h); };

export const ROAD = {
  dinner: () => paint('road-dinner', ROAD_W, ROAD_H, (g, w, h) => {            // a red table runner
    fill(g, w, h, '#a81e33');
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
    edges(g, w, h, '#e9bf58', 4, 12); edges(g, w, h, '#7c1424', 20, 4); edges(g, w, h, '#e9bf58', 27, 3);
    for (let y = 64; y < h; y += 128) snowflake(g, w / 2, y, 30, 'rgba(255,225,190,.30)');
  }),
  candlelit: () => paint('road-candlelit', ROAD_W, ROAD_H, (g, w, h, random) => {   // icing with candy-stripe kerbs
    fill(g, w, h, '#f1ede6');
    speckle(g, w, h, random, 160, ['rgba(200,190,215,.25)', 'rgba(255,255,255,.7)'], 7);
    for (let y = -40; y < h + 40; y += 64) for (const x of [0, w - 22]) {
      g.fillStyle = '#d3243b'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y + 22); g.lineTo(x + 22, y + 54); g.lineTo(x, y + 32); g.fill();
    }
  }),
  worktop: () => paint('road-worktop', ROAD_W, ROAD_H, (g, w, h, random) => {   // a floury baking mat
    fill(g, w, h, '#cf5638');
    speckle(g, w, h, random, 120, ['rgba(255,250,240,.10)', 'rgba(255,250,240,.06)'], 11);
    edges(g, w, h, '#fff6e6', 6, 7);
    g.fillStyle = '#fff6e6';
    for (let y = 0; y < h; y += 32) for (const x of [16, w - (y % 128 ? 28 : 40) - 16 + 12]) g.fillRect(x === 16 ? 16 : w - 16 - (y % 128 ? 12 : 24), y, y % 128 ? 12 : 24, 4);
  }),
  breakfast: () => paint('road-breakfast', ROAD_W, ROAD_H, (g, w, h) => {       // blue gingham
    fill(g, w, h, '#f7f7f2');
    g.fillStyle = 'rgba(38,98,170,.42)';
    for (let x = 0; x < w; x += 64) g.fillRect(x + 16, 0, 32, h);
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 32);
    edges(g, w, h, '#1d4f8f', 0, 11);
  }),
  tub: () => paint('road-tub', ROAD_W, ROAD_H, (g, w, h) => {                   // a rubber bath mat
    fill(g, w, h, '#48b8c6');
    g.fillStyle = 'rgba(255,255,255,.24)';
    for (let y = 16; y < h; y += 32) for (let x = 44; x < w - 30; x += 34) { g.beginPath(); g.arc(x + ((y / 32) % 2) * 0, y, 7, 0, 7); g.fill(); }
    edges(g, w, h, '#ffffff', 5, 14); edges(g, w, h, '#e84a5f', 9, 5);
  }),
  tiles: () => paint('road-tiles', ROAD_W, ROAD_H, (g, w, h) => {               // unrolled loo roll
    fill(g, w, h, '#fdf6ee');
    g.fillStyle = 'rgba(232,140,160,.35)';
    for (let y = 32; y < h; y += 64) for (let x = 48; x < w - 20; x += 53) { g.beginPath(); g.arc(x, y + (x % 2) * 24, 5, 0, 7); g.arc(x + 8, y + (x % 2) * 24, 5, 0, 7); g.arc(x + 4, y + 8 + (x % 2) * 24, 5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(120,100,90,.35)'; g.lineWidth = 3; g.setLineDash([9, 7]);
    for (let y = 0; y < h; y += 256) { g.beginPath(); g.moveTo(0, y + 2); g.lineTo(w, y + 2); g.stroke(); }
    edges(g, w, h, '#ef7f98', 0, 12);
  }),
  desk: () => paint('road-desk', ROAD_W, ROAD_H, (g, w, h) => {                 // lined homework paper
    fill(g, w, h, '#fbfaf4');
    g.fillStyle = 'rgba(70,130,210,.5)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3);
    edges(g, w, h, '#df3b46', 22, 4); edges(g, w, h, '#c9d3dc', 0, 7);
  }),
  bedtime: () => paint('road-bedtime', ROAD_W, ROAD_H, (g, w, h, random) => {   // a play-mat road
    fill(g, w, h, '#3b3f4c');
    speckle(g, w, h, random, 500, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.10)'], 3);
    edges(g, w, h, '#ffd94a', 9, 9);
    g.fillStyle = '#f5f5f5'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y + 24, 10, 76);
  }),
};

// The raised parts of each road.
export const DECK = {
  dinner: { side: 0xb9722f, map: () => paint('deck-dinner', 256, 256, (g, w, h, random) => {      // gingerbread
    fill(g, w, h, '#c07a35'); speckle(g, w, h, random, 240, ['rgba(90,45,10,.25)', 'rgba(255,220,160,.2)'], 4);
    g.strokeStyle = '#fff5e6'; g.lineWidth = 9; g.beginPath();
    for (let y = 0; y <= h; y += 4) g.lineTo(18 + Math.sin((y / h) * 25.13) * 7, y);
    g.stroke(); g.beginPath(); for (let y = 0; y <= h; y += 4) g.lineTo(w - 18 + Math.sin((y / h) * 25.13) * 7, y); g.stroke();
  }) },
  candlelit: { side: 0x4a2614, map: () => paint('deck-candlelit', 256, 256, (g, w, h) => {        // chocolate bar
    fill(g, w, h, '#5c3019');
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { g.fillStyle = '#6f3d22'; g.beginPath(); g.roundRect(x * 64 + 6, y * 64 + 6, 52, 52, 8); g.fill(); g.fillStyle = 'rgba(255,220,180,.16)'; g.fillRect(x * 64 + 12, y * 64 + 10, 40, 4); }
  }) },
  worktop: { side: 0xb98149, map: () => paint('deck-worktop', 256, 256, (g, w, h, random) => { g.save(); g.translate(0, h); g.rotate(-Math.PI / 2); grain(g, h, w, random, '#d8a464', '#8a5a2a', 60); g.restore(); edges(g, w, h, '#8a5a2a', 0, 7); }) },
  breakfast: { side: 0xc98a3c, map: () => paint('deck-breakfast', 256, 256, (g, w, h, random) => {  // toast
    fill(g, w, h, '#e0a95c'); speckle(g, w, h, random, 300, ['rgba(150,85,25,.25)', 'rgba(255,235,190,.4)'], 6); edges(g, w, h, '#a8672a', 0, 15);
  }) },
  tub: { side: 0xf5f5f2, map: () => paint('deck-tub', 256, 256, (g, w, h) => {                    // wooden bath rack
    fill(g, w, h, '#8c5f3a'); for (let y = 0; y < h; y += 64) { g.fillStyle = '#d9a873'; g.beginPath(); g.roundRect(3, y + 5, w - 6, 52, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(8, y + 10, w - 16, 4); }
  }) },
  tiles: { side: 0xffffff, map: () => ROAD.tiles() },
  desk: { side: 0xc9a227, map: () => paint('deck-desk', 256, 512, (g, w, h) => {                  // a wooden ruler
    fill(g, w, h, '#f0d27a'); edges(g, w, h, '#c99b32', 0, 5);
    g.fillStyle = '#4a3510'; for (let y = 0; y < h; y += 16) { const long = y % 128 === 0 ? 46 : y % 64 === 0 ? 34 : 20; g.fillRect(5, y, long, 3); g.fillRect(w - 5 - long, y, long, 3); }
    g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; for (let k = 0; k < 4; k++) g.fillText(String(k + 1), 74, k * 128 + 13);
  }) },
  bedtime: { side: 0xc43d3d, map: () => paint('deck-bedtime', 256, 256, (g, w, h) => {              // skateboard grip and paint
    fill(g, w, h, '#2f3a56'); g.fillStyle = '#f2b632'; for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(w / 2, y + 16); g.lineTo(w / 2 + 60, y + 70); g.lineTo(w / 2 + 60, y + 104); g.lineTo(w / 2, y + 52); g.lineTo(w / 2 - 60, y + 104); g.lineTo(w / 2 - 60, y + 70); g.fill(); } edges(g, w, h, '#e2574c', 0, 14);
  }) },
};

export const chequers = () => paint('chequers', 256, 64, (g, w, h) => {
  for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#15151a' : '#ffffff'; g.fillRect(x * 32, y * 32, 32, 32); }
});
export const chevrons = () => paint('chevrons', 128, 128, (g, w, h) => {
  fill(g, w, h, '#ff9d0a'); g.fillStyle = '#fff3a6';
  for (const y of [0, 64]) { g.beginPath(); g.moveTo(w / 2, y + 4); g.lineTo(w - 6, y + 36); g.lineTo(w - 6, y + 58); g.lineTo(w / 2, y + 28); g.lineTo(6, y + 58); g.lineTo(6, y + 36); g.fill(); }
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
