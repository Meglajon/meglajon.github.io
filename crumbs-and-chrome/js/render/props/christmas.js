// The Christmas table. Every model stands on y = 0, centred, sized to match js/data/props.js.
const PLATE = 0xfbf8f1, GOLD = 0xe0b04a, HOLLY = 0x1f6b3a, BERRY = 0xc8202f, ROAST = 0xb8692a;
const BAUBLES = [0xc8202f, 0x1f7a4d, 0x2d5fb0];
const WRAPS = [[0xc8202f, 0xf4d58a], [0x1f7a4d, 0xf6efe0], [0x3f51a8, 0xf0f0f5]];

export const plate = (k, r, rim = GOLD) => {
  k.spin([[0, 0], [r * 0.6, 0], [r * 0.64, 0.14], [r * 0.7, 0.2], [r * 0.9, 0.5], [r * 0.985, 0.66], [r, 0.74], [r * 0.985, 0.79], [r * 0.94, 0.72], [r * 0.7, 0.36], [r * 0.64, 0.32], [0, 0.32]], PLATE, { f: 'gloss', n: 56 });
  if (rim === GOLD) { k.ring(r * 0.985, 0.06, rim, { y: 0.77, f: 'metal', n: 56, m: 6 }); return; }
  for (const [a, b] of [[0.9, 0.955], [0.86, 0.875]]) k.spin([[r * a, 0.36 + (a - 0.7) * 1.55 + 0.03], [r * b, 0.36 + (b - 0.7) * 1.55 + 0.03]], rim, { f: 'gloss', n: 56 });
};
export const sprout = (k, x, y, z, r = 0.62) => {
  k.ball(r, 0x7fae3f, { x, y, z, n: 12, m: 9 });
  for (let i = 0; i < 3; i++) k.ball(r * 0.98, 0x5f9133, { x: x + Math.cos(i * 2.1) * r * 0.14, y: y - r * 0.06, z: z + Math.sin(i * 2.1) * r * 0.14, sy: 0.92, n: 10, m: 8 });
};
const potato = (k, x, y, z, i) => k.pic('roast', new k.T.SphereGeometry(1.05, 12, 8), { x, y, z, sx: 1.15, sy: 0.78, ry: i, rx: i, tint: [0xffe9b0, 0xffd890, 0xfff2c4][i % 3] });
const holly = (k, y, s = 1) => {
  for (const [a, tilt] of [[0.2, 0.25], [2.3, 0.2], [4.3, 0.25]]) k.at(Math.cos(a) * 1.1 * s, y, Math.sin(a) * 1.1 * s, -a, s, () => {
    const leaf = []; for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI * 2, spike = i % 2 ? 0.78 : 1.12; leaf.push([Math.cos(t) * 1.3 * spike, Math.sin(t) * 0.62 * spike]); }
    k.slab(leaf, 0.14, HOLLY, { rz: tilt, r: 0.04, f: 'gloss' });
  });
  for (let i = 0; i < 3; i++) k.ball(0.36 * s, BERRY, { x: Math.cos(i * 2.1) * 0.35 * s, y: y + 0.4 * s, z: Math.sin(i * 2.1) * 0.35 * s, f: 'gloss', n: 10, m: 8 });
};
const candleLight = k => { k.ball(0.34, 0xffb340, { y: 0.45, sy: 1.9, f: 'glow', n: 10, m: 8 }); k.ball(0.19, 0xfff6cf, { y: 0.36, sy: 1.7, f: 'glow', n: 8, m: 6 }); };

export const christmas = {
  turkey(k) {
    k.spin([[0, 0], [6.8, 0], [8.3, 0.75], [8.4, 0.95], [6.6, 0.5], [0, 0.45]], 0xe9edf0, { f: 'metal', n: 44, sx: 1, sz: 0.86 });
    k.scatter(16, 6.9, (x, z, i) => Math.hypot(x, z) > 4.7 && potato(k, x, 1.1, z * 0.86, i));
    k.pic('roast', new k.T.SphereGeometry(3.9, 36, 24), { y: 3, sx: 1.22, sy: 0.84, sz: 0.95 });
    k.pic('roast', new k.T.SphereGeometry(2.5, 28, 18), { y: 4.2, x: 0.9, sx: 1.3, sy: 0.75, sz: 0.95, tint: 0xffe0b8 });
    for (const s of [-1, 1]) {
      k.pic('roast', new k.T.SphereGeometry(1.7, 22, 14), { x: -2.6, y: 2.9, z: 2.5 * s, sx: 1.5 }); k.pill(0.36, 2, 0xf2e6cc, { x: -5.2, y: 3.6, z: 1.9 * s, rz: 1.2 });
      k.spin([[0.2, 0], [0.75, 0.3], [0.5, 0.8], [0.3, 0.9]], 0xffffff, { x: -6.0, y: 3.5, z: 1.9 * s, rz: 1.2, n: 12 });
      k.pic('roast', new k.T.SphereGeometry(1.25, 18, 12), { x: 1.6, y: 2.7, z: 3.4 * s, sx: 1.7, sy: 0.6 });
    }
    k.at(4.4, 1.2, 0, 0.4, 0.8, () => holly(k, 0));
  },
  dinner(k) {
    plate(k, 6.2);
    for (let i = 0; i < 3; i++) k.slab([[-1.6, -0.9], [1.5, -1.1], [1.9, 0.4], [0.6, 1.1], [-1.7, 0.8]], 0.28, i % 2 ? 0xe8cfaa : 0xdcbb8c, { x: -1.8 + i * 0.7, y: 0.4 + i * 0.22, z: -1.6 + i * 0.5, ry: i * 0.3 });
    k.scatter(6, 1.7, (x, z, i) => sprout(k, x + 1.9, 0.95, z + 1.9));
    k.scatter(5, 1.5, (x, z, i) => potato(k, x - 2.2, 0.9, z + 2.2, i));
    for (let i = 0; i < 5; i++) k.add(new k.T.ConeGeometry(0.34, 2.3, 9), 0xf07f22, { x: 2.7 + i * 0.05, y: 0.65 + (i % 2) * 0.25, z: -2.6 + i * 0.55, rz: Math.PI / 2, ry: 0.2 * i });
    k.ball(1.5, 0x6b3a17, { y: 0.42, x: 0.2, z: -0.2, sy: 0.16, sx: 1.6, f: 'gloss' });
    k.spin([[0, 0], [0.9, 0], [1.25, 0.9], [1.0, 0.95], [0.8, 0.4], [0, 0.35]], 0xcf9242, { x: 0.4, y: 0.5, z: -3.4 });
  },
  sideplate(k) { plate(k, 4); for (const a of [0, 2.1, 4.2]) k.at(Math.cos(a) * 1.5, 0.35, Math.sin(a) * 1.5, a, 0.72, () => christmas.mincepie(k)); },
  mincepie(k) {
    k.spin([[0, 0], [1.4, 0], [2.0, 1.1], [2.05, 1.25], [0, 1.1]], 0xd9a052, { n: 20 }); k.dome(1.85, 0xe6b567, { y: 1.08, sy: 0.22 });
    k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [Math.sin(i * 0.628) * (i % 2 ? 0.55 : 1.25), Math.cos(i * 0.628) * (i % 2 ? 0.55 : 1.25)]), 0.2, 0xf3cf8a, { y: 1.42, r: 0.06 });
  },
  wineglass(k) {
    k.cyl(1.35, 1.45, 0.16, 0xffffff, { f: 'glass' }); k.cyl(0.16, 0.2, 3, 0xffffff, { f: 'glass', n: 10 });
    k.spin([[0.2, 3], [1.2, 3.6], [1.65, 5], [1.5, 7.6], [1.42, 7.6], [1.55, 5], [1.1, 3.75], [0, 3.3]], 0xffffff, { f: 'glass' });
    k.spin([[0, 3.35], [1.05, 3.8], [1.46, 5], [1.44, 5.5], [0, 5.5]], 0x7d1230, { f: 'gloss' });
  },
  candle(k) {
    k.spin([[0, 0], [1.9, 0], [1.9, 0.3], [1.0, 0.7], [1.1, 1.3], [0.8, 1.4], [0, 1.4]], GOLD, { f: 'metal' }); k.cyl(0.7, 0.75, 4.6, 0xf7efdc, { y: 1.3 });
    k.ball(0.3, 0xf7efdc, { x: 0.66, y: 4.8, sy: 2 }); k.cyl(0.06, 0.06, 0.4, 0x222222, { y: 5.9, n: 6 }); k.at(0, 6.1, 0, 0, 1, candleLight);
  },
  cracker(k, p) {
    const c = [0xc8202f, 0x1f7a4d][Math.abs(Math.round(p.x)) % 2];
    k.at(0, 1.2, 0, 0, 1, () => {
      k.add(new k.T.CylinderGeometry(1.2, 1.2, 5, 20).rotateX(Math.PI / 2), c, { f: 'gloss' }); k.add(new k.T.CylinderGeometry(1.24, 1.24, 1.5, 20).rotateX(Math.PI / 2), GOLD, { f: 'metal' });
      for (const s of [-1, 1]) { k.add(new k.T.CylinderGeometry(0.5, 1.2, 0.7, 16).rotateX((Math.PI / 2) * s), c, { z: 2.85 * s, f: 'gloss' }); k.add(new k.T.CylinderGeometry(1.3, 0.5, 1.7, 10, 1, true).rotateX((Math.PI / 2) * s), c, { z: 4.05 * s, f: 'gloss' }); k.add(new k.T.CylinderGeometry(0.4, 1.2, 1.6, 10).rotateX((-Math.PI / 2) * s), 0x8c1521, { z: 4.0 * s }); k.hoop(0.55, 0.12, GOLD, { z: 3.2 * s, f: 'metal' }); }
    });
  },
  gravyboat(k) {
    k.cyl(1.2, 1.5, 0.5, PLATE, { f: 'gloss', sz: 1.5 }); k.spin([[0.9, 0], [1.6, 0.9], [1.75, 2.3], [1.55, 2.3], [1.35, 1.1], [0, 0.5]], PLATE, { y: 0.4, sz: 1.75, f: 'gloss' });
    k.cyl(1.5, 1.5, 0.05, 0x6b3a17, { y: 2.35, sz: 1.72, f: 'gloss' }); k.ball(0.8, PLATE, { y: 2.6, z: 2.9, sx: 0.9, sy: 0.7, f: 'gloss' }); k.ball(0.5, 0x6b3a17, { y: 2.95, z: 2.95, sy: 0.5, f: 'gloss' });
    k.hoop(1.05, 0.2, PLATE, { y: 2, z: -3.1, ry: Math.PI / 2, f: 'gloss' });
  },
  pudding(k) {
    plate(k, 5.2); k.pic('pudding', new k.T.SphereGeometry(3.7, 34, 22), { y: 3.4, sy: 0.92 }); k.scatter(20, 3.4, (x, z, i) => { const r = Math.hypot(x, z); k.ball(0.26, i % 2 ? 0x1f0d06 : 0x8a4b20, { x, z, y: 3.5 + Math.sqrt(Math.max(0, 12.6 - r * r)) * 0.9, n: 7, m: 5 }); });
    const drip = [[0, 0.7]]; for (let i = 0; i <= 9; i++) drip.push([3.5 * Math.sin((i / 9) * 1.15), 0.72 - 3.5 * (1 - Math.cos((i / 9) * 1.15))]);
    k.spin(drip.reverse(), 0xfff6e2, { y: 6.35, f: 'gloss' }); for (let i = 0; i < 8; i++) k.pill(0.5, 0.7 + (i % 3) * 0.6, 0xfff6e2, { x: Math.cos(i * 0.785) * 3.3, y: 4.5 - (i % 3) * 0.3, z: Math.sin(i * 0.785) * 3.3, f: 'gloss' });
    k.at(0, 7, 0, 0, 1, () => holly(k, 0));
  },
  piggies(k) {
    k.box(7, 1.1, 11, 0xc9d1d6, { f: 'gloss', r: 0.4 }); k.box(6, 0.3, 10, 0x8a4a22, { y: 0.95, r: 0.1, f: 'gloss' });
    for (let i = 0; i < 8; i++) { const x = i % 2 ? 1.5 : -1.5, z = -3.6 + Math.floor(i / 2) * 2.4; k.pill(0.72, 1.7, 0xb5613c, { x, y: 1.7, z, rz: Math.PI / 2, ry: 0.15 * (i % 3), f: 'gloss' }); for (const o of [-0.55, 0.05, 0.65]) k.hoop(0.74, 0.17, o === 0.05 ? 0xf1b9a0 : 0xc94f43, { x: x + o, y: 1.7, z, ry: Math.PI / 2 + 0.15, m: 6, n: 12, f: 'gloss' }); }
  },
  roasties(k) { bowl(k, 5, 2.6, 0x2f6d8f); k.scatter(13, 3.7, (x, z, i) => potato(k, x, 2.3 + (i % 3) * 0.35, z, i)); k.scatter(4, 2.6, (x, z) => k.pill(0.07, 1.6, 0x4d7a34, { x, y: 3.2, z, rz: 1.3, ry: x })); },
  sprouts(k) { bowl(k, 5, 2.6, PLATE); k.scatter(20, 3.9, (x, z, i) => sprout(k, x, 2.4 + (i < 8 ? 0.6 : 0), z, 0.85)); },
  bauble(k, p) { const c = BAUBLES[p.hue || 0]; k.ball(1.6, c, { y: 1.6, f: 'gloss', n: 24, m: 16 }); k.ring(1.58, 0.09, GOLD, { y: 1.6, f: 'metal' }); k.ring(1.3, 0.07, GOLD, { y: 2.45, f: 'metal' }); k.cyl(0.4, 0.4, 0.4, GOLD, { y: 3.05, f: 'metal', n: 12 }); k.hoop(0.24, 0.06, GOLD, { y: 3.6, f: 'metal' }); },
  cranberry(k) { bowl(k, 2.6, 1.6, 0xffffff); k.ball(2.1, 0xa3122a, { y: 1.35, sy: 0.3, f: 'gloss' }); k.scatter(7, 1.6, (x, z) => k.ball(0.4, 0xc4183a, { x, y: 1.8, z, n: 9, m: 7, f: 'gloss' })); },
  partyhat(k, p) {
    const c = [0xf4c430, 0x9b4dca][p.hue || 0];
    for (let i = 0; i < 7; i++) k.add(new k.T.ConeGeometry(0.85, 2.0, 4, 1), c, { x: Math.cos(i * 0.898) * 2.0, y: 1.6, z: Math.sin(i * 0.898) * 2.0, ry: -i * 0.898, sx: 0.25 });
    k.add(new k.T.CylinderGeometry(2.1, 2.1, 0.9, 28, 1, true).translate(0, 0.45, 0), c); k.add(new k.T.CylinderGeometry(2.0, 2.0, 0.9, 28, 1, true).scale(-1, 1, 1).translate(0, 0.45, 0), c);
  },
  yulelog(k) {
    k.at(0, 2, 0, 0, 1, () => {
      k.pic('bark', new k.T.CylinderGeometry(2, 2, 12, 30).rotateX(Math.PI / 2)); for (let i = 0; i < 9; i++) k.box(0.22, 0.2, 11.4, 0x7a4526, { x: Math.cos(0.35 * i + 0.2) * 1.98, y: Math.sin(0.35 * i + 0.2) * 1.98 - 0.1, r: 0.08 });
      for (const s of [-1, 1]) for (let r = 0; r < 4; r++) k.hoop(0.35 + r * 0.45, 0.19, r % 2 ? 0x5b3018 : 0xf3dcb4, { z: 6.02 * s, m: 5 });
      k.scatter(22, 1, (x, z) => k.ball(0.2, 0xffffff, { x: x * 1.4, y: 1.95 - x * x * 0.7, z: z * 5.4, n: 6, m: 5 }));
      k.at(0, 1.9, 1.5, 0, 0.75, () => holly(k, 0));
    });
  },
  present(k, p) { const [w, r] = WRAPS[p.hue || 0]; k.box(5, 4, 5, w, { r: 0.12, f: 'gloss' }); k.box(5.1, 4.08, 0.9, r, { r: 0.05, f: 'gloss' }); k.box(0.9, 4.08, 5.1, r, { r: 0.05, f: 'gloss' }); for (const a of [0.6, 2.2, 3.7, 5.3]) k.add(new k.T.TorusGeometry(0.75, 0.2, 7, 14), r, { x: Math.cos(a) * 0.8, y: 4.55, z: Math.sin(a) * 0.8, ry: -a, sy: 0.7, f: 'gloss' }); },
  minitree(k) {
    k.cyl(1.7, 1.3, 1.8, BERRY, { f: 'gloss' }); for (let i = 0; i < 4; i++) k.add(new k.T.ConeGeometry(4 - i * 0.85, 4, 14), i % 2 ? 0x23703f : HOLLY, { y: 3.6 + i * 2.2 });
    for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 1.35, r = 3.7 * (1 - t) + 0.25; k.ball(i % 3 ? 0.26 : 0.36, [0xffd35a, 0xff5a4f, 0x67b7ff, 0xfff1b8][i % 4], { x: Math.cos(a) * r, y: 2.4 + t * 9, z: Math.sin(a) * r, f: i % 3 ? 'glow' : 'gloss', n: 8, m: 6 }); }
    k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [Math.sin(i * 0.628) * (i % 2 ? 0.42 : 1), Math.cos(i * 0.628) * (i % 2 ? 0.42 : 1)]), 0.3, 0xffd35a, { y: 12.9, z: -0.15, rx: Math.PI / 2, f: 'glow' });
  },
  shaker(k, p) { k.spin([[0, 0], [1.2, 0], [0.85, 2.4], [0, 2.4]], p.hue ? 0x33333a : 0xffffff, { f: 'gloss' }); k.dome(0.86, 0xd9dde2, { y: 2.4, f: 'metal' }); },
  gingerbread(k) {
    const man = []; const arc = (cx, cz, r, a, b) => { for (let i = 0; i <= 5; i++) { const t = a + ((b - a) * i) / 5; man.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } };
    arc(0, -2, 1.05, 2.4, 7.0); arc(1.75, -0.55, 0.55, -1.7, 1.4); arc(1.1, 2.35, 0.62, -0.5, 2.7); arc(-1.1, 2.35, 0.62, 0.4, 3.6); arc(-1.75, -0.55, 0.55, 1.7, 4.8);
    k.slab(man, 0.75, 0xa86428, { r: 0.24 }); for (const s of [-1, 1]) { k.ball(0.15, 0xffffff, { x: 0.36 * s, y: 0.76, z: -2.2 }); k.box(0.8, 0.06, 0.16, 0xffffff, { x: 1.55 * s, y: 0.72, z: -0.55, r: 0.02 }); k.box(0.9, 0.06, 0.16, 0xffffff, { x: 1.05 * s, y: 0.72, z: 2.1, r: 0.02 }); }
    k.hoop(0.42, 0.07, 0xffffff, { y: 0.76, z: -2, rx: Math.PI / 2, arc: Math.PI, m: 5 }); for (const [z, c] of [[-0.5, BERRY], [0.4, 0x3fa34d]]) k.ball(0.24, c, { y: 0.8, z, f: 'gloss' });
  },
  custard(k) { k.spin([[0, 0], [1.9, 0], [2.6, 1.8], [2.2, 3.8], [2.5, 5], [2.3, 5], [2, 3.8], [0, 3.6]], 0x3f7fb5, { f: 'gloss' }); k.cyl(2.05, 2.05, 0.06, 0xffd45c, { y: 4.3, f: 'gloss' }); k.hoop(1.4, 0.26, 0x3f7fb5, { x: -2.6, y: 2.9, f: 'gloss' }); k.ball(0.75, 0x3f7fb5, { x: 2.3, y: 4.9, sx: 1.3, sy: 0.6, f: 'gloss' }); },
  biscuits(k) { k.cyl(4.4, 4.4, 2.4, BERRY, { f: 'gloss', n: 32 }); k.ring(4.4, 0.12, GOLD, { y: 2.4, f: 'metal', n: 32 }); k.scatter(9, 3.2, (x, z, i) => k.cyl(1.2, 1.2, 0.45, i % 3 ? 0xd39a50 : 0x5b3018, { x, y: 2.3 + (i % 2) * 0.3, z, n: 14 })); },
  knife(k) { k.box(0.9, 0.24, 6, 0xe3e7ea, { z: -2.4, f: 'metal', r: 0.1 }); k.box(0.7, 0.4, 4.6, 0xd4d9dd, { z: 2.9, f: 'metal', r: 0.18 }); },
  fork(k) { k.box(0.55, 0.3, 6.4, 0xd4d9dd, { z: 2, f: 'metal', r: 0.14 }); k.box(1.7, 0.24, 1.6, 0xd4d9dd, { z: -1.8, f: 'metal', r: 0.1 }); for (const x of [-0.68, -0.23, 0.23, 0.68]) k.box(0.24, 0.2, 2.6, 0xd4d9dd, { x, z: -3.6, f: 'metal', r: 0.07 }); },
  spoon(k) { k.box(0.55, 0.3, 6, 0xd4d9dd, { z: 1.6, f: 'metal', r: 0.14 }); k.ball(1.3, 0xd4d9dd, { y: 0.25, z: -2.8, sx: 0.78, sy: 0.22, sz: 1.25, f: 'metal' }); },
  holly(k) { holly(k, 0.12, 1.1); },
  napkin(k) { k.box(5.4, 0.22, 5.4, 0xb51f33, { r: 0.08 }); k.slab([[-2.7, 2.7], [2.7, 2.7], [2.7, -2.7]], 0.2, 0xd23a4b, { y: 0.22, r: 0.05 }); },
  candycane(k) {
    const bend = [];
    for (let i = 0; i < 11; i++) bend.push([0, 4.6 - i * 0.6]);
    for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI; bend.push([1.2 - Math.cos(a) * 1.2, -1.4 - Math.sin(a) * 1.2]); }
    for (let i = 0; i < bend.length - 1; i++) {
      const [x, z] = bend[i], [u, v] = bend[i + 1], d = Math.hypot(u - x, v - z);
      k.add(new k.T.CylinderGeometry(0.36, 0.36, d + 0.12, 10).rotateX(Math.PI / 2), i % 2 ? 0xffffff : BERRY, { x: (x + u) / 2, y: 0.36, z: (z + v) / 2, ry: Math.atan2(u - x, v - z), f: 'gloss' });
    }
  },
  stars(k) { k.scatter(14, 7, (x, z, i, a) => k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(j => [Math.sin(j * 0.628) * (j % 2 ? 0.2 : 0.48), Math.cos(j * 0.628) * (j % 2 ? 0.2 : 0.48)]), 0.06, i % 2 ? GOLD : 0xe9edf0, { x, z, ry: a, f: 'metal', r: 0.02 })); },
};

export function bowl(k, r, h, colour, rim) {
  k.spin([[0, 0], [r * 0.5, 0], [r * 0.55, h * 0.08], [r * 0.85, h * 0.5], [r, h], [r * 0.95, h], [r * 0.8, h * 0.5], [0, h * 0.35]], colour, { f: 'gloss', n: 36 });
  if (rim) k.ring(r * 0.975, 0.09, rim, { y: h, f: 'gloss', n: 36, m: 6 });
}
