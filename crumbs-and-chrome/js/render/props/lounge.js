// The green living room: leather sofas, a flowery chair, the tree and the Christmas table.
import { cushion } from './shared.js';

const OAK = 0xc08038, TEAK = 0x8a4a26, BROWN = 0x5f4c42, TAUPE = 0x857a74, CLAY = 0xe2a78c, BLACK = 0x1b1c20, SNOW = 0xf4f1ea;
const BAGS = [[0x8f1426, 0xd9b45a], [0x1f3a5a, 0xc23a34], [0xf1ede4, 0xc4202e]];

// A long padded sofa on bent oak runners.
function padded(k, colour) {
  const L = o => ({ ...o, wear: 'leather' });
  for (const s of [-1, 1]) {
    cushion(k, 17, 6, 14, colour, L({ x: 8.6 * s, y: 1.6, z: 1.6 })); cushion(k, 17.4, 11, 5, colour, L({ x: 8.6 * s, y: 5, z: -5.2, rx: -0.2 })); cushion(k, 16.6, 5, 5, colour, L({ x: 8.6 * s, y: 12.2, z: -6.4 }));
    cushion(k, 3.6, 3.4, 14, colour, L({ x: 18.4 * s, y: 7.4, z: 0.6 }));
    k.tube([[18.8 * s, 0.6, -6.5], [18.8 * s, 0.6, 5.4], [18.8 * s, 2, 7.6], [18.8 * s, 6, 7.2], [18.8 * s, 7.6, 4.6], [18.8 * s, 7.4, -5]], 0.72, OAK, { f: 'gloss', n: 30 });
  }
}
const mug = (k, x, y, z, colour) => { k.spin([[0, 0], [0.9, 0], [1, 2], [0.88, 2], [0.8, 0.2]], colour, { x, y, z, f: 'gloss', n: 20 }); k.cyl(0.86, 0.86, 0.03, 0x6a3c1c, { x, y: y + 1.6, z, f: 'gloss' }); k.hoop(0.55, 0.13, colour, { x: x + 1.2, y: y + 1, z, f: 'gloss', n: 14, m: 6 }); };
const table = (k, w, h, d, colour, shelf) => { k.box(w, 0.7, d, colour, { y: h - 0.7, r: 0.14, f: 'gloss' }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.9, h - 0.6, 0.9, colour, { x: x * (w / 2 - 0.6), z: z * (d / 2 - 0.6), r: 0.1, f: 'gloss' }); if (shelf) k.box(w - 1, 0.45, d - 1, colour, { y: shelf, r: 0.1, f: 'gloss' }); };
// A little clay person: robe, head and folded arms.
const clay = (k, x, y, z, s = 1, kneel = false) => k.at(x, y, z, x * -0.3, s, () => { k.spin([[0, 0], [0.62, 0], [0.5, kneel ? 0.7 : 1.4], [0.24, kneel ? 1.2 : 2.1], [0, kneel ? 1.3 : 2.2]], CLAY, { n: 14 }); k.ball(0.3, CLAY, { y: kneel ? 1.45 : 2.4, n: 12, m: 9 }); for (const a of [-1, 1]) k.pill(0.13, 0.5, CLAY, { x: 0.3 * a, y: kneel ? 0.95 : 1.6, z: 0.28, rx: 0.9, rz: 0.4 * a }); });

export const lounge = {
  leathersofa(k) {
    padded(k, BROWN);
    for (const [x, y, z, a, b] of [[12.5, 7.4, 1.4, -0.35, 0.3], [6.4, 7.4, 2.4, -0.5, -0.25]]) cushion(k, 8, 7.4, 2.6, 0xffffff, { x, y, z, rx: a, ry: b, wear: 'twig' });
    k.pic('stripes', new k.T.BoxGeometry(11, 0.4, 5.6), { x: -8.5, y: 17.3, z: -6.2 }); k.pic('stripes', new k.T.BoxGeometry(11, 7, 0.4), { x: -8.5, y: 13.8, z: -3.3, rx: -0.12 });
    remote(k, -1, 7.7, 4, 0.5); remote(k, 1.6, 7.7, 3.4, 0.9);
  },
  greysofa(k) { padded(k, TAUPE); cushion(k, 7.6, 7, 2.4, 0xefe6d0, { x: -11, y: 7.4, z: 1.2, rx: -0.4, ry: -0.3, wear: 'knit' }); },
  floralchair(k) {
    cushion(k, 11, 3.6, 11, 0xffffff, { y: 5, z: 1.4, rx: 0.1, wear: 'floral' }); cushion(k, 10.6, 13, 3, 0xffffff, { y: 7, z: -5.4, rx: -0.34, wear: 'floral' }); cushion(k, 7.6, 1.2, 7.6, BLACK, { y: 8.4, z: 1.6 });
    for (const s of [-1, 1]) { k.tube([[6.2 * s, 0.4, -5], [6.2 * s, 5, -5.8], [6.2 * s, 10, -4.6], [6.2 * s, 11, 0], [6.2 * s, 10.2, 5], [6.2 * s, 6, 7], [6.2 * s, 0.4, 5.6]], 0.6, OAK, { f: 'gloss', n: 34 }); k.box(0.9, 0.8, 11.4, OAK, { x: 6.2 * s, y: 1.6, z: 0.4, r: 0.2, f: 'gloss' }); }
    for (const z of [-4.6, 5]) k.box(12.2, 0.8, 0.8, OAK, { y: 4.4, z, r: 0.2, f: 'gloss' });
  },
  beanbag(k) {
    const g = new k.T.SphereGeometry(7, 34, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), fold = 1 + 0.035 * Math.sin(a * 7 + y) + 0.03 * Math.sin(a * 3 - y * 0.6); p.setXYZ(i, x * fold, Math.max(-4.4, y * 0.72 * (1 + 0.05 * Math.sin(a * 2))), z * fold * 0.94); }
    g.computeVertexNormals(); k.pic('cloth', g, { y: 4.4, tint: 0x6b5a44 });
    k.at(-0.4, 9.3, 0.4, 0.5, 1, () => { k.box(5, 0.4, 6.4, 0xf0b9a4, { r: 0.14, f: 'gloss', rx: 0.06 }); k.box(4.2, 0.06, 5, 0x2a2c33, { y: 0.4, z: 0.4, r: 0.02, f: 'gloss', rx: 0.06 }); });
  },
  // Blue lights, silver tinsel and red baubles, up against the wall.
  bigtree(k) {
    k.cyl(2.2, 1.8, 2.4, 0x7a1626, { f: 'gloss' }); k.cyl(0.5, 0.6, 4, 0x4a2f1c, { y: 2 });
    const at = t => 6.2 * (1 - t) ** 0.85 + 0.35, H = 23;
    for (let row = 0; row < 13; row++) { const t = row / 13, r = at(t), n = Math.round(9 + r * 2.4); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + row * 0.7, long = r * (0.96 + ((i * 7) % 5) * 0.06); k.add(new k.T.ConeGeometry(0.95 - t * 0.4, long, 7).translate(0, long / 2, 0).rotateX(1.9), [0x1d4a34, 0x255a3e, 0x173c2b][(i + row) % 3], { y: 4.4 + t * H, ry: a }); } }
    k.add(new k.T.ConeGeometry(0.6, 4, 8), 0x255a3e, { y: 26.6 });
    const wind = (turns, lift, r) => { const p = []; for (let i = 0; i <= turns * 14; i++) { const t = i / (turns * 14), a = t * turns * 6.283 + lift; p.push([Math.cos(a) * (at(t) + r), 3.4 + t * H, Math.sin(a) * (at(t) + r)]); } return p; };
    const tinsel = wind(5, 0.6, 0.1); for (let i = 0; i < 260; i++) { const f = (i / 260) * (tinsel.length - 1), j = Math.floor(f), u = f - j, a = tinsel[j], b = tinsel[Math.min(tinsel.length - 1, j + 1)]; k.box(0.9, 0.05, 0.16, 0xe8eef4, { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, rx: i * 1.7, ry: i * 2.3, rz: i, f: 'metal' }); }
    for (let i = 0; i < 74; i++) { const t = (i + 0.5) / 74, a = i * 2.4; k.ball(0.2, i % 4 ? 0x5aa8ff : 0xcfe6ff, { x: Math.cos(a) * (at(t) + 0.35), y: 3.2 + t * H, z: Math.sin(a) * (at(t) + 0.35), f: 'glow', n: 7, m: 5 }); }
    for (let i = 0; i < 18; i++) { const t = (i + 0.4) / 19, a = i * 2.4 + 1.1; k.ball(0.62, [0xb3172a, 0xd9b45a, 0x7a2f8c][i % 3], { x: Math.cos(a) * (at(t) + 0.3), y: 3 + t * H, z: Math.sin(a) * (at(t) + 0.3), f: 'gloss', n: 14, m: 10 }); }
    for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.13, a = 0.5 + i * 1.9; k.at(Math.cos(a) * (at(t) + 0.4), 3.4 + t * H, Math.sin(a) * (at(t) + 0.4), i, 1, () => { k.add(new k.T.CylinderGeometry(0.42, 0.42, 3, 12).rotateZ(1.571), 0xd8dfe6, { f: 'gloss' }); for (const s of [-1, 1]) k.add(new k.T.CylinderGeometry(0.44, 0.44, 0.3, 12).rotateZ(1.571), 0xc4202e, { x: 1.1 * s, f: 'gloss' }); }); }
  },
  // The oak table with the stable, a lit-up church and the cards.
  nativity(k) {
    table(k, 25, 10, 9, OAK, 3);
    k.at(-5.4, 10, -0.6, 0, 1, () => {
      const wood = 0x5a3a22; for (const s of [-1, 1]) { k.tube([[4.6 * s, 0, 1], [4.4 * s, 3, 1], [2.4 * s, 5.4, 1], [0, 6.8, 1]], 0.42, wood, { n: 16 }); k.box(0.3, 3.6, 0.3, wood, { x: 2.6 * s, z: -1.4 }); for (let i = 0; i < 9; i++) k.box(0.7, 0.35, 3.6, i % 2 ? wood : 0x7a5230, { x: (4.4 - i * 0.5) * s, y: 3.1 + i * 0.4, z: -0.4, rz: 0.75 * s, r: 0.03 }); }
      k.box(8.6, 2.6, 0.25, 0x6b4a2c, { z: -2, r: 0.03 }); clay(k, -2.3, 0, 0.4, 1.2, true); clay(k, 2.3, 0, 0.2, 1.3); clay(k, -4.6, 0, 2.2, 1.1);
      k.box(2.2, 0.7, 1.2, 0x8a6236, { z: 0.8, r: 0.1 }); k.scatter(12, 1, (x, z, i) => k.box(1.3, 0.08, 0.1, 0xe0b860, { x, y: 0.72, z: z * 0.5 + 0.8, ry: i, r: 0.01 })); k.ball(0.36, CLAY, { y: 0.95, z: 0.8, sz: 1.7, n: 10, m: 8 });
      for (const [x, z] of [[3.4, 2.4], [5, 1.8]]) { k.ball(0.8, CLAY, { x, y: 0.7, z, sx: 1.5, n: 12, m: 9 }); k.ball(0.42, CLAY, { x: x + 1.1, y: 1.1, z, n: 10, m: 8 }); }
    });
    k.at(7.4, 10, -0.4, -0.2, 1, () => {
      const lit = 0xffd58a; k.box(4.6, 2.4, 2.6, SNOW, { r: 0.08 }); k.side([[-1.6, 2.3], [1.6, 2.3], [0, 4]], 4.8, SNOW, { r: 0.05 }); k.box(1.9, 4.6, 1.9, SNOW, { x: 2.6, r: 0.06 }); k.add(new k.T.ConeGeometry(1.4, 3.2, 4).rotateY(0.785), SNOW, { x: 2.6, y: 6.2 });
      for (const x of [-1.6, -0.4, 0.8]) k.box(0.6, 1.2, 0.08, lit, { x, y: 0.7, z: 1.3, f: 'glow', r: 0.01 }); k.box(0.7, 1.4, 0.08, lit, { x: 2.6, y: 2.4, z: 0.97, f: 'glow', r: 0.01 });
      for (let i = 0; i < 16; i++) { const a = i * 0.4; k.ball(0.38, i % 3 ? 0x2f5a34 : 0xb3172a, { x: Math.cos(a) * 3.8 + 0.4, y: 0.3, z: Math.sin(a) * 2 + 0.6, f: i % 3 ? 'matte' : 'gloss', n: 9, m: 7 }); }
    });
    k.at(1.6, 10, 1.6, 0.2, 1, () => { for (const s of [-1, 1]) k.box(1.9, 2.6, 0.08, 0xf6efdc, { x: 0.8 * s, ry: 0.5 * s, r: 0.02 }); k.ball(0.6, 0x3f7a4d, { x: 0.8, y: 1.3, z: 0, sz: 0.2, n: 10, m: 8 }); });
    k.box(1.1, 4, 0.8, BLACK, { x: 11.4, y: 10, z: -1.4, r: 0.2, f: 'gloss' }); k.box(0.7, 0.7, 0.05, 0x9fc4d8, { x: 11.4, y: 12.7, z: -0.98, f: 'glow', r: 0.01 });
    for (const [x, c, r] of [[-6, 0x7a1626, 0.3], [-3, 0x2a2430, -0.2], [7.4, 0x2b2c33, 0.4]]) k.box(3.4, 1.2, 2, c, { x, y: 3.45, z: 0.6, ry: r, r: 0.08, f: 'gloss' }); k.box(2.4, 3.2, 0.08, SNOW, { x: 0.6, y: 3.45, z: 1.4, rx: -0.1, r: 0.02 });
  },
  teaktable(k, p) {
    table(k, 8, 8.6, 7, TEAK);
    if (p?.hue) { k.at(-0.8, 8.6, -1.2, 0.12, 1, () => { k.box(6, 4.8, 0.4, SNOW, { rx: -0.14, r: 0.06, f: 'gloss' }); k.box(5, 3.8, 0.05, 0x7f9fb8, { y: 0.5, z: 0.24, rx: -0.14, r: 0.01, f: 'gloss' }); k.box(5, 1.4, 0.05, 0x4f7a4a, { y: 0.5, z: 0.29, rx: -0.14, r: 0.01, f: 'gloss' }); }); clay(k, 2.6, 8.6, 1.6, 1.5); clay(k, 3.4, 8.6, 0, 1.4); k.cyl(0.6, 0.6, 1.2, 0xf6eeda, { x: -2.6, y: 8.6, z: 2, f: 'gloss' }); k.ball(0.16, 0xffc05a, { x: -2.6, y: 10, z: 2, sy: 1.8, f: 'glow', n: 8, m: 6 }); return; }
    mug(k, -1.6, 8.6, 1.4, 0xc4352c); for (let i = 0; i < 3; i++) k.box(4.4, 0.5, 3, [0x1f3a6a, 0xf0e8d6, 0x3a3d44][i], { x: 1.2, y: 8.6 + i * 0.5, z: -1.6, ry: i * 0.2, r: 0.04, f: 'gloss' }); remote(k, 1.4, 10.1, -1.6, 1.4);
  },
  // The end table: tissues, a mug, a banana for later and the big lamp.
  snacktable(k) {
    table(k, 10, 8, 13, TEAK); k.at(-1.6, 8, 3.6, 0.15, 1, () => { k.box(5.4, 2, 3.4, 0x2f6fc0, { r: 0.12, f: 'gloss' }); k.ball(1.3, 0xffffff, { y: 2.1, sx: 1.2, sy: 0.7, sz: 0.6, n: 10, m: 7 }); });
    mug(k, -2.4, 8, -0.4, SNOW); k.box(3.6, 0.4, 4.4, 0x24305c, { x: -1, y: 8, z: -4, r: 0.05, f: 'gloss' }); const b = []; for (let i = 0; i <= 8; i++) { const a = -1 + i * 0.25; b.push([-1 + Math.cos(a) * 2 - 1.4, 8.9, -4 + Math.sin(a) * 2.2]); } k.tube(b, 0.52, 0xf2cc2e, { f: 'gloss', n: 20, m: 10 }); for (const i of [0, 8]) k.ball(0.32, 0x5a4420, { x: b[i][0], y: 8.9, z: b[i][2], n: 8, m: 6 });
    k.spin([[0, 0], [1.8, 0], [2.1, 2], [1.2, 4], [0.4, 4.4], [0.4, 6]], 0xd9c7a0, { x: 2.6, y: 8, z: 0.6, f: 'gloss' }); k.add(new k.T.CylinderGeometry(2.4, 3.8, 5, 30).translate(0, 2.5, 0), 0xd99a58, { x: 2.6, y: 13, z: 0.6, f: 'glow' });
  },
  giftbag(k, p) {
    const [c, trim] = BAGS[p.hue || 0]; k.box(5, 7.4, 2.8, c, { r: 0.08, f: 'gloss' }); for (const s of [-1, 1]) k.tube([[-1.2, 7.3, 1.2 * s], [-1.1, 9, 1.3 * s], [1.1, 9, 1.3 * s], [1.2, 7.3, 1.2 * s]], 0.12, trim, { n: 14, m: 6 });
    for (let i = 0; i < 5; i++) k.ball(1, 0xffffff, { x: -1.7 + i * 0.85, y: 7.4, z: (i % 2) * 0.6 - 0.3, sy: 0.7, rz: i, n: 8, m: 6 }); for (let i = 0; i < 14; i++) k.ball(0.36, i % 3 ? 0x3f7a4d : trim, { x: Math.cos(i * 0.449) * 1.4, y: 3.8 + Math.sin(i * 0.449) * 1.4, z: 1.42, sz: 0.3, n: 8, m: 6, f: 'gloss' }); k.box(5.04, 0.5, 2.84, trim, { y: 0.5, r: 0.03, f: 'gloss' });
  },
  hamper(k) {
    k.box(8.6, 4.4, 6, 0x7a5433, { r: 0.3 }); for (let i = 0; i < 6; i++) k.box(8.8, 0.34, 6.2, i % 2 ? 0x8f6640 : 0x64442a, { y: 0.4 + i * 0.68, r: 0.12 }); k.box(9.1, 4.9, 6.5, 0xffffff, { r: 0.3, f: 'glass' });
    for (const a of [0.4, 1.5, 2.6, 3.7, 4.8, 5.9]) k.add(new k.T.TorusGeometry(0.9, 0.24, 7, 14), 0xa3174a, { x: Math.cos(a) * 0.9, y: 5.1, z: Math.sin(a) * 0.9, ry: -a, sy: 0.7, f: 'gloss' });
  },
  loungerug(k) { k.pic('loungerug', new k.T.PlaneGeometry(58, 40).rotateX(-Math.PI / 2), { y: 0.005 }); for (let i = 0; i < 78; i++) for (const s of [-1, 1]) k.box(1.6, 0.05, 0.14, 0xeadfc8, { x: 29.7 * s, z: -19.6 + i * 0.509, y: 0, ry: Math.sin(i * 5) * 0.25, r: 0.01 }); },
  remote(k) { remote(k, 0, 0, 0, 0); },
};

const remote = (k, x, y, z, turn) => k.at(x, y, z, turn, 1, () => { k.box(1.5, 0.5, 5.4, BLACK, { r: 0.14, f: 'gloss' }); k.cyl(0.42, 0.42, 0.1, 0x55585f, { y: 0.48, z: -0.6, n: 14 }); for (let i = 0; i < 12; i++) k.cyl(0.14, 0.14, 0.1, i ? 0xc9ccd2 : 0xd23a3a, { x: (i % 3) * 0.42 - 0.42, y: 0.48, z: i ? 0.4 + Math.floor(i / 3) * 0.5 : -2.2, n: 8 }); });
