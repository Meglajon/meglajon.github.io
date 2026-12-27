// The rest of the room, a long way off and well out of focus: windows, shelves, fairy lights.
// Painted very small on purpose, because stretching a tiny picture is the cheapest blur there is.
import { THREE } from './kit.js';
import { canvasOf, finish } from './paint.js';
import { seeded, TAU } from '../engine/maths.js';

const W = 360, H = 90, FLOOR = 28;                                       // FLOOR rows from the bottom is table height
const SCENES = {
  dinner:    { wall: ['#5a2f28', '#8a4f3c', '#3a1f1a'], window: ['#e8dcc4', '#c8d2d4'], lights: 60, blobs: ['#1f4a30', '#2f6a42', '#c8202f', '#d9a94a', '#4a2a1c'] },
  candlelit: { wall: ['#120e24', '#2a1c38', '#0c0818'], window: ['#22305c', '#1a2448'], lights: 110, blobs: ['#1a3a2c', '#3a1c30', '#54301c'] },
  worktop:   { wall: ['#dfe6e4', '#b9cbca', '#7f9a98'], window: ['#ffffff', '#cfe6d2'], lights: 0, blobs: ['#4f7a78', '#d9b26a', '#c8462e', '#f4efe2', '#5b8a3a', '#a8bcb8'] },
  breakfast: { wall: ['#cfc4a8', '#5f8a80', '#4a5f50'], window: ['#fffdf0', '#cfe0a4'], lights: 0, blobs: ['#5b8a3a', '#f2d13a', '#c8462e', '#f4efe2', '#7a5230', '#3f7f6d', '#86a860'] },
  tub:       { wall: ['#d3eaee', '#b4d6dd', '#8fbcc6'], window: ['#ffffff', '#dff2f6'], lights: 0, blobs: ['#ffffff', '#5fa8b8', '#ef9fb0', '#f4efe2'] },
  desk:      { wall: ['#7f9fc4', '#5f80ab', '#46608a'], window: ['#fff6e0', '#cfe0ee'], lights: 0, blobs: ['#d2513b', '#f2c132', '#f4efe2', '#3a4a6c', '#5fae7a', '#8a5a3a'] },
};

export function backdrop(name, look) {
  const scene = SCENES[name]; if (!scene) return null;
  const c = canvasOf(W, H), g = c.getContext('2d'), random = seeded(name.length * 91), top = H - FLOOR;
  const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, scene.wall[0]); wall.addColorStop(top / H, scene.wall[1]); wall.addColorStop(1, scene.wall[2]); g.fillStyle = wall; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + random() * 0.5; g.fillStyle = scene.blobs[Math.floor(random() * scene.blobs.length)]; const x = random() * W, h = 5 + random() * 18, w = 3 + random() * 9, y = top - h + random() * 12; g.beginPath(); g.ellipse(x, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); if (x > W - 10) { g.beginPath(); g.ellipse(x - W, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); } }
  // Windows on the side the sun comes from, and one opposite.
  const sun = ((Math.atan2(look.sunAt[0], look.sunAt[2]) / TAU + 1) % 1) * W; g.globalAlpha = 1;
  for (const [at, wide] of [[sun, 46], [sun + 62, 30], [sun + W / 2, 38]]) for (const wrapped of [0, -W]) {
    const x = (at % W) + wrapped - wide / 2, y = 8, h = 46; g.fillStyle = look.dark ? '#2c2a44' : '#f2efe6'; g.fillRect(x - 2, y - 2, wide + 4, h + 5);
    const glass = g.createLinearGradient(0, y, 0, y + h); glass.addColorStop(0, scene.window[0]); glass.addColorStop(1, scene.window[1]); g.fillStyle = glass; g.fillRect(x, y, wide, h);
    if (!look.dark) for (let i = 0; i < 16; i++) { g.globalAlpha = 0.3; g.fillStyle = ['#7f9f5a', '#a8c070', '#5f8a4a'][i % 3]; g.beginPath(); g.arc(x + 3 + random() * (wide - 6), y + h - 3 - random() * 22, 2 + random() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = look.dark ? '#3a3656' : '#f7f4ec'; g.fillRect(x + wide / 2 - 1, y, 2, h); g.fillRect(x, y + h * 0.45, wide, 2);
  }
  for (let i = 0; i < scene.lights; i++) { const x = random() * W, y = 6 + random() * (top - 4); g.globalAlpha = 0.5 + random() * 0.5; g.fillStyle = ['#ffd98a', '#ffb85a', '#ff8a6a', '#ffe9b8'][i % 4]; g.beginPath(); g.arc(x, y, 0.8 + random() * 1.6, 0, 7); g.fill(); }
  const shine = look.dark ? 0.55 : 0.9, r = 230, tall = (TAU * r * H) / W;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 48, 1, true), new THREE.MeshBasicMaterial({ map: finish(c, { clampY: true }), color: new THREE.Color(shine, shine, shine), side: THREE.BackSide, fog: false }));
  mesh.position.y = tall * (0.5 - FLOOR / H) - 2;
  return mesh;
}
