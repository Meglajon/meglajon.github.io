// The cottage: soft sofas, a wood burner, a box of bricks and things left on the floor.
import { bark } from './shared.js';

const LINEN = 0xe6dcc6, RED = 0xb3202c, IRON = 0x222327, PINE = 0xc68a4a, WHITE = 0xf4f1ea, CLOTHES = [0xd23a4b, 0x3f5f9f, 0xe8dcc8, 0x2f7f6c, 0xe0a0b4, 0x55606e];
const BRICKS = [0xd9302a, 0xf2c132, 0x2f6fc0, 0x3fa34d, 0xf4f1ea];

// A cushion: a puffy box covered in cloth.
const cushion = (k, w, h, d, tint, o = {}) => {
  const g = new k.T.SphereGeometry(1, 28, 18), p = g.attributes.position, puff = v => Math.sign(v) * Math.abs(v) ** 0.36;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (puff(p.getX(i)) * w) / 2, (puff(p.getY(i)) * h) / 2, (puff(p.getZ(i)) * d) / 2);
  g.computeVertexNormals(); k.pic('cloth', g, { ...o, y: (o.y || 0) + h / 2, tint });
};
const brick = (k, colour, o = {}) => { k.box(1.6, 0.8, 0.8, colour, { ...o, r: 0.05, f: 'gloss' }); };

export const cottage = {
  sofa(k) {
    cushion(k, 36, 6, 13, LINEN, { y: 0.6, z: 0.6 }); for (const s of [-1, 1]) cushion(k, 15, 3.4, 12, 0xeee5d2, { x: 7.6 * s, y: 5.2, z: 1.4 });
    cushion(k, 37, 12.6, 4.6, LINEN, { z: -5.2 }); for (const s of [-1, 1]) { cushion(k, 15, 7.6, 3.8, 0xeee5d2, { x: 7.6 * s, y: 7.0, z: -2.9, rx: -0.16 }); cushion(k, 5, 9.4, 14.4, LINEN, { x: 16.6 * s }); k.pic('cloth', new k.T.CylinderGeometry(2.7, 2.7, 14, 22).rotateX(Math.PI / 2), { x: 16.6 * s, y: 8.6, tint: 0xeee5d2 }); }
  },
  armchair(k) {
    const shell = new k.T.LatheGeometry([[6.6, 0.6], [7.2, 4], [7.7, 9.6], [7.2, 11.3], [6.2, 11.2], [5.8, 8], [5.6, 4]].map(p => new k.T.Vector2(...p)), 40, 0.86, 4.56);
    k.pic('cloth', shell, { tint: RED }); for (const s of [-1, 1]) cushion(k, 2.4, 10.4, 3.4, RED, { x: 5.1 * s, y: 0.5, z: 4.4 }); cushion(k, 11, 6, 11.4, RED, { y: 0.5, z: 0.6 }); cushion(k, 10, 2.6, 10, 0xc42a36, { y: 5.6, z: 1.2 });
  },
  sidetable(k) { k.box(8, 0.6, 7, PINE, { y: 8.2, r: 0.12, f: 'gloss' }); for (const x of [-3.4, 3.4]) for (const z of [-2.9, 2.9]) k.box(0.7, 8.2, 0.7, WHITE, { x, z, r: 0.08, f: 'gloss' }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.22, 6.4, 0.6, WHITE, { x: 3.4 * s, y: 1.4, z: -2 + i, r: 0.05 }); k.box(7.4, 0.4, 6.4, WHITE, { y: 1.2, r: 0.06 }); k.box(6.4, 1.1, 5, 0x20242c, { y: 1.6, r: 0.06 }); k.box(3.4, 1.5, 2.2, 0xe86f8c, { x: 1.4, y: 8.8, z: -0.6, r: 0.5, f: 'gloss' }); k.box(3, 0.3, 4, 0xf2e27a, { x: -2, y: 8.8, z: 0.8, ry: 0.3, r: 0.04 }); },
  tvcabinet(k) {
    k.pic('board', new k.T.BoxGeometry(9, 6, 34), { y: 3 }); for (const z of [-11, 0, 11]) { k.box(0.3, 4.4, 10, 0xb5783c, { x: 4.5, y: 0.8, z, r: 0.08, f: 'gloss' }); k.ball(0.45, 0x5b3a1e, { x: 4.9, y: 3.2, z }); }
    k.box(1.2, 12, 21, 0x121317, { x: -0.6, y: 7.2, z: 2, r: 0.2, f: 'gloss' }); k.box(0.1, 10.6, 19.6, 0x0a0d14, { x: 0.05, y: 7.9, z: 2, r: 0.02, f: 'gloss' }); k.box(3, 0.4, 8, IRON, { y: 6, z: 2, r: 0.1 }); k.box(0.7, 1.4, 0.7, IRON, { y: 6.2, z: 2 });
    k.spin([[0, 0], [1.5, 0], [1.8, 1.2], [1.0, 2.6], [0.4, 3.0], [0.4, 4.4]], 0xe9dfc8, { x: 0.4, y: 6, z: -13.4, f: 'gloss' }); k.add(new k.T.CylinderGeometry(1.8, 2.9, 4.2, 28, 1, true).translate(0, 2.1, 0), 0xffb65c, { x: 0.4, y: 9.6, z: -13.4, f: 'glow' });
    k.box(5, 2.2, 4, 0xa8202c, { x: 0.5, y: 6, z: 14, ry: 0.3, r: 0.1, f: 'gloss' });
  },
  // A red crate, brim full.
  toybox(k) {
    k.spin([[0, 0], [6.6, 0], [7.9, 5.4], [8.4, 5.5], [8.4, 6], [7.4, 6], [6.2, 0.6], [0, 0.6]], 0xc81f28, { n: 4, ry: Math.PI / 4, sx: 1, sz: 0.74, f: 'gloss' });
    k.scatter(46, 4.6, (x, z, i, a) => brick(k, BRICKS[i % 5], { x: x * 1.05, y: 4.2 + (i % 5) * 0.34, z: z * 0.72, ry: a, rx: (i % 3) * 0.4 })); cushion(k, 5.4, 1.4, 4.2, WHITE, { x: -1.8, y: 5.4, z: 0.4, rz: 0.2, ry: 0.4 });
  },
  legobase(k) {
    k.box(9, 0.3, 7, 0xf2c91e, { r: 0.05, f: 'gloss' }); for (let i = 0; i < 63; i++) k.cyl(0.26, 0.26, 0.16, 0xf2c91e, { x: -4 + (i % 9), y: 0.3, z: -3 + Math.floor(i / 9), f: 'gloss', n: 8 });
    for (const [x, y, z, c, r] of [[-3, 0, -2, 0, 0], [-3, 0.8, -2, 1, 0], [-3, 1.6, -2.1, 0, 0], [-1.4, 0, -2, 4, 0], [2.6, 0, 1.8, 2, 1.57], [2.6, 0.8, 1.8, 4, 1.57], [0.6, 0, 0.4, 3, 0], [3, 0, -1.6, 0, 1.57], [-2.6, 0, 1.6, 2, 0.0], [-2.6, 0.8, 1.6, 2, 1.57]]) brick(k, BRICKS[c], { x, y: y + 0.3, z, ry: r });
    for (const [x, c] of [[0.4, 0x3f8fd2], [1.6, 0xd9302a]]) { k.box(0.5, 0.6, 0.3, 0x26262b, { x, y: 0.3, z: -1.2, r: 0.04 }); k.box(0.56, 0.55, 0.34, c, { x, y: 0.88, z: -1.2, r: 0.05, f: 'gloss' }); k.cyl(0.2, 0.2, 0.36, 0xf2c91e, { x, y: 1.44, z: -1.2, f: 'gloss', n: 12 }); }
  },
  // Its glass door faces the room (towards -x, because it stands in the right-hand wall).
  woodburner(k) {
    k.box(8.4, 0.8, 12.4, IRON, { y: 1.8, r: 0.25 }); for (const x of [-3.4, 3.4]) for (const z of [-5, 5]) k.cyl(0.5, 0.35, 1.9, IRON, { x, z }); k.box(8, 9, 12, IRON, { y: 2.4, r: 0.5 }); k.box(9.2, 0.9, 13.4, 0x2b2c31, { y: 11.2, r: 0.3 });
    for (const z of [-2.8, 2.8]) { k.box(0.3, 5.8, 5, 0x2b2c31, { x: -4.1, y: 4, z, r: 0.12 }); k.box(0.12, 4.4, 3.8, 0xff8a2e, { x: -4.28, y: 4.7, z, r: 0.04, f: 'glow' }); for (const o of [-0.7, 0.7]) k.box(0.2, 4.6, 0.24, IRON, { x: -4.38, y: 4.6, z: z + o, r: 0.04 }); } k.ball(0.45, 0xc9a24a, { x: -4.6, y: 6.6, f: 'metal' });
    k.cyl(1.9, 1.9, 40, 0x1d1e21, { x: 1, y: 12, n: 28 });
  },
  logbasket(k) { k.spin([[0, 0], [2.7, 0], [3.4, 4.4], [3.1, 4.4], [2.4, 0.4], [0, 0.4]], 0xb98a4e, { n: 28 }); for (let i = 0; i < 6; i++) k.ring(2.8 + i * 0.12, 0.2, i % 2 ? 0x8f6632 : 0xcaa062, { y: 0.4 + i * 0.75, m: 6, n: 28 }); for (let i = 0; i < 7; i++) bark(k, 0.85, 5.4, { x: Math.cos(i * 2.4) * 1.5, y: 4.4 + (i % 3) * 0.7, z: Math.sin(i * 2.4) * 1.5, ry: i * 0.9, rx: 0.5 + (i % 3) * 0.25 }); },
  // A white clog with holes in the top, the sort that is always by the back door.
  croc(k) {
    const sole = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, z = Math.sin(a); sole.push([Math.cos(a) * (z < 0 ? 2.1 : 1.62) * (1 - 0.12 * Math.exp(-((z - 0.15) ** 2) * 14)), z * 4.6]); }
    k.slab(sole, 1.1, 0xeef0ee, { r: 0.35 }); k.slab(sole.map(([x, z]) => [x * 0.84, z * 0.9]), 0.12, 0xd9dcdb, { y: 1.05, r: 0.04 });
    const top = new k.T.SphereGeometry(2.02, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2); k.add(top, 0xf6f8f6, { y: 1.0, z: -1.9, sz: 1.34, sy: 1.06 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - (r % 2); c++) { const x = (c - (3 - (r % 2)) / 2) * 0.78, z = -3.0 + r * 0.8, y = 1.0 + 2.14 * Math.sqrt(Math.max(0, 1 - (x / 2.02) ** 2 - ((z + 1.9) / 2.7) ** 2)); k.cyl(0.2, 0.2, 0.1, 0x43474a, { x, y: y - 0.02, z, n: 12 }); }
    const strap = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; strap.push([Math.cos(a) * 1.75, 2.0 + Math.sin(a) * 0.5, 0.4 + Math.sin(a) * 4.0]); } k.tube(strap, 0.3, 0xf6f8f6, { n: 24 }); for (const s of [-1, 1]) k.cyl(0.42, 0.42, 0.2, 0x3a3d40, { x: 1.82 * s, y: 2.0, z: 0.4, rz: -1.571 * s, n: 14, f: 'gloss' });
  },
  boardgame(k) { for (const [y, c, t] of [[0, 0x1f5f8c, 0.1], [0.8, 0x7a2f8c, -0.08]]) { k.box(7, 0.78, 7, c, { y, ry: t, r: 0.06, f: 'gloss' }); k.box(5.4, 0.03, 2, 0xf6e2a0, { y: y + 0.78, z: -1.4, ry: t, r: 0.01 }); } k.scatter(4, 1.6, (x, z, i) => k.box(0.7, 0.7, 0.7, 0xffffff, { x, y: 1.6, z: z + 1.6, ry: i, r: 0.12, f: 'gloss' })); },
  // The clothes airer, with the week's washing over it.
  airer(k) {
    const T = 0xc8cdd2, bar = (a, b, r = 0.22) => k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, T, { f: 'metal', n: 3, m: 8 });
    for (const s of [-1, 1]) { bar([12.4 * s, 0.2, -4.6], [12.4 * s, 20, 3.4], 0.34); bar([12.4 * s, 0.2, 4.6], [12.4 * s, 20, -3.4], 0.34); k.ball(0.6, IRON, { x: 12.4 * s, y: 11.4 }); }
    for (const [y, z] of [[20, 3.4], [20, -3.4], [20, 0], [14, -1], [14, 1.2], [1.6, 4], [1.6, -4]]) bar([-12.4, y, z], [12.4, y, z]);
    CLOTHES.forEach((c, i) => { const w = 3.2 + (i % 3) * 0.5, x = -10 + i * 4, z = [3.4, 0, -3.4][i % 3], drop = 6 + (i % 3) * 2.2; for (const s of [-1, 1]) k.pic('cloth', new k.T.BoxGeometry(w, drop, 0.16), { x, y: 20.2 - drop / 2, z: z + 0.24 * s, tint: c }); k.pic('cloth', new k.T.CylinderGeometry(0.34, 0.34, w, 10).rotateZ(Math.PI / 2), { x, y: 20.1, z, tint: c }); });
  },
  boot(k) { const sole = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, z = Math.sin(a); sole.push([Math.cos(a) * (z < 0 ? 1.9 : 1.6), z * 5.2]); } k.slab(sole, 0.8, 0x3a2414, { r: 0.12 }); const L = 0x7a4a26; k.ball(1.95, L, { y: 1.2, z: -2.6, sz: 1.4, sy: 1.0 }); k.ball(1.75, L, { y: 1.9, z: 1.0, sz: 1.7, sy: 1.1 }); k.spin([[1.75, 0], [1.8, 3], [1.95, 6.2], [1.8, 6.3], [1.6, 3]], L, { y: 2, z: 2.9, sz: 1.15 }); k.spin([[0, 0], [1.6, 0]], 0x2a1a0e, { y: 7.2, z: 2.9 }); for (const s of [-1, 1]) k.box(0.1, 3.6, 1.6, 0x2a1a10, { x: 1.86 * s, y: 4.0, z: 2.9, r: 0.04 }); },
  laundry(k) { k.spin([[0, 0], [4.8, 0], [6, 6.6], [6.2, 6.8], [5.7, 6.8], [4.6, 0.5], [0, 0.5]], 0x8fb4cc, { f: 'gloss', n: 40 }); CLOTHES.forEach((c, i) => cushion(k, 5, 2.4, 4, c, { x: Math.cos(i) * 2.2, y: 5.4 + (i % 3) * 0.8, z: Math.sin(i) * 2.2, ry: i, rz: 0.2 })); },
  persianrug(k) { k.pic('persian', new k.T.PlaneGeometry(76, 46).rotateX(-Math.PI / 2), { y: 0.005 }); for (let i = 0; i < 90; i++) for (const s of [-1, 1]) k.box(1.3, 0.05, 0.12, 0xe6d8bc, { x: 38.4 * s, z: -22.6 + i * 0.508, y: 0, ry: Math.sin(i * 5) * 0.2, r: 0.01 }); },
  // A see-through lilac ruler, laid down to straighten the edge of the track.
  ruler(k) { k.box(1.5, 0.12, 24, 0xc9a4ee, { r: 0.03, f: 'glass' }); for (let i = 0; i < 48; i++) k.box(i % 5 ? 0.35 : 0.65, 0.02, 0.05, 0x6b4f94, { x: -0.5, y: 0.12, z: -11.7 + i * 0.5, r: 0.004 }); },
  // The rounded end piece from the kerb set.
  kerbend(k) { k.box(1.5, 0.4, 1.3, 0xe8301f, { z: -0.62, r: 0.16, f: 'gloss' }); k.box(1.5, 0.4, 1.3, 0xf3f4f2, { z: 0.62, r: 0.16, f: 'gloss' }); },
};
export const cone = (k, h = 1.3) => { k.box(h * 0.72, h * 0.1, h * 0.72, 0xd2182a, { r: 0.03, f: 'gloss' }); k.cyl(h * 0.06, h * 0.27, h * 0.9, 0xd2182a, { y: h * 0.08, f: 'gloss', n: 16 }); for (const [y, r] of [[0.3, 0.215], [0.56, 0.155]]) k.cyl(h * (r - 0.03), h * (r + 0.012), h * 0.13, 0xf6f6f4, { y: h * y, f: 'gloss', n: 16 }); };
