// The six cars, modelled like die-cast toys. Each body is cut from a side view with real wheel
// arches, then squeezed in at the roof and the corners the way a car is.
// Cars point along +z, stand on y = 0 and are about two units long.
import { Kit, THREE } from './kit.js';

const TYRE = 0x17171a, CHROME = 0xdfe3e8, GLASS = 0x11181f, DARK = 0x1d1d22, LAMP = 0xfff4d2, TAIL = 0xe0202c, WHITE = 0xf5f3ee;
const SIZE = 1.13;                                    // drawn a touch bigger than they bump, so they read well on a phone

const shade = (hex, by) => new THREE.Color(hex).offsetHSL(0, 0, by).getHex();
const light = hex => { const c = {}; new THREE.Color(hex).getHSL(c); return c.l > 0.72; };

// Rounded edges stay smooth and real corners stay crisp.
function crease(g, angle = 0.7) {
  const p = g.attributes.position, n = p.count, faces = [], groups = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), limit = Math.cos(angle);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const f = b.clone().sub(a).cross(c.clone().sub(a)); faces.push(f, f.clone().normalize());
    for (let k = 0; k < 3; k++) { const key = `${Math.round(p.getX(i + k) * 400)},${Math.round(p.getY(i + k) * 400)},${Math.round(p.getZ(i + k) * 400)}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i / 3, i + k); }
  }
  const out = new Float32Array(n * 3);
  for (const list of groups.values()) for (let i = 0; i < list.length; i += 2) {
    const mine = faces[list[i] * 2 + 1]; a.set(0, 0, 0);
    for (let j = 0; j < list.length; j += 2) if (faces[list[j] * 2 + 1].dot(mine) > limit) a.add(faces[list[j] * 2]);
    a.normalize(); out.set([a.x, a.y, a.z], list[i + 1] * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

// Side view [z, y] pushed out to a width, then shaped by squeeze(z, y), which gives the share of
// the full width there.
function shell(points, width, squeeze, bevel = 0.05) {
  const shape = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
  let g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * squeeze(p.getZ(i), p.getY(i)));
  g.deleteAttribute('uv');
  return crease(g);
}

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The underside from back to front with a half circle cut for each wheel.
function underside(back, front, low, wheels, arch) {
  const line = [[back, low]];
  for (const z of [...wheels].sort((a, b) => a - b)) for (let i = 0; i <= 10; i++) { const t = Math.PI - (i / 10) * Math.PI; line.push([z + Math.cos(t) * arch, low + Math.sin(t) * arch * 1.02]); }
  line.push([front, low]);
  return line;
}

function build(k, colour, d) {
  const { width, back, front, low, wheels, arch, over, glass, belt, roof } = d, trim = light(colour) ? 0x2f5fb3 : WHITE;
  const nose = d.nose ?? 0.12, tail = d.tail ?? 0.08, lean = d.lean ?? 0.2;
  const squeeze = (z, y) => (1 - nose * step(front - 0.42, front + 0.04, z) - tail * step(-back - 0.4, -back + 0.04, -z)) * (1 - lean * Math.max(0, (y - belt) / Math.max(0.1, roof - belt)));
  k.add(shell([...underside(back, front, low, wheels, arch), ...over], width, squeeze), colour, { f: 'paint' });
  k.box(width * 0.8, 0.16, front - back - 0.3, DARK, { y: low + 0.02, z: (front + back) / 2, r: 0.03 });
  const at = (z, y) => (width / 2) * squeeze(z, y);
  if (glass) {
    k.add(shell(glass, width * 0.965, squeeze, 0.04), GLASS, { f: 'gloss' });
    // Pillars and roof in body colour, sitting just proud of the glass.
    for (const [z1, y1, z2, y2, w] of d.pillars) for (const s of [-1, 1]) {
      const a = new THREE.Vector3(at(z1, y1) * s, y1, z1), b = new THREE.Vector3(at(z2, y2) * s, y2, z2), long = a.distanceTo(b);
      const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(s, 0, 0)), g = new THREE.BoxGeometry(w, 0.035, long + 0.03).applyMatrix4(m).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      k.add(g, d.pillarColour ?? colour, { f: 'paint' });
    }
    if (d.top) k.add(shell(d.top, width * 0.985, squeeze, 0.03), d.roofColour ?? colour, { f: 'paint' });
  }
  // Twin racing stripes that follow every panel, lifted just clear of the paint.
  if (d.stripes) for (const line of d.stripes) {
    const way = line.slice(1).map(([z, y], i) => { const [z0, y0] = line[i], n = Math.hypot(z - z0, y - y0); return [-(y - y0) / n, (z - z0) / n].map(v => v * Math.sign(z - z0)); });
    const edge = line.map(([z, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i)]; return [z + (a[0] + b[0]) * 0.029, y + (a[1] + b[1]) * 0.029]; });
    for (const x of [-0.115, 0.115]) {
      const g = new THREE.BufferGeometry(), index = [];
      g.setAttribute('position', new THREE.Float32BufferAttribute(edge.flatMap(([z, y]) => [x - 0.075, y, z, x + 0.075, y, z]), 3));
      for (let i = 0; i < edge.length - 1; i++) { const a = i * 2; index.push(...(edge[1][0] > edge[0][0] ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); }
      g.setIndex(index); g.computeVertexNormals(); k.add(g, trim, { f: 'paint' });
    }
  }
  // Where the bodywork ends at a given height, so lamps and grilles sit on it and not in it.
  k.face = (y, end) => {
    let far = 0;
    for (let i = 0; i < over.length - 1; i++) { const [z1, y1] = over[i], [z2, y2] = over[i + 1]; if ((y1 - y) * (y2 - y) <= 0 && y1 !== y2) far = Math.max(far, end * (z1 + ((z2 - z1) * (y - y1)) / (y2 - y1))); }
    return far + 0.052;
  };
  // Door gaps, handles, mirrors and sills.
  for (const s of [-1, 1]) {
    for (const z of d.doors || []) k.box(0.012, belt - low - 0.16, 0.014, DARK, { x: at(z, belt - 0.1) * s, y: low + 0.12, z, r: 0.003 });
    if (d.doors) k.box(0.02, 0.022, 0.09, CHROME, { x: (at(0, belt - 0.05) + 0.004) * s, y: belt - 0.1, z: Math.min(...d.doors) + 0.12, f: 'metal', r: 0.008 });
    if (d.mirror) k.ball(0.062, colour, { x: (at(d.mirror[0], d.mirror[1]) + 0.05) * s, y: d.mirror[1], z: d.mirror[0], sx: 1.1, sy: 0.75, sz: 0.55, f: 'paint', n: 10, m: 8 });
    if (d.flares) for (const z of wheels) k.add(new THREE.TorusGeometry(arch + 0.015, 0.05, 7, 14, Math.PI).rotateY(Math.PI / 2), d.flares === true ? shade(colour, -0.05) : d.flares, { x: (at(z, low + arch) - 0.02) * s, y: low, z, f: d.flares === true ? 'paint' : 'matte' });
  }
}

// The nearest place to z that is not buried in the bodywork.
const proud = (k, y, z, by = 0) => k.face ? Math.sign(z) * Math.max(Math.abs(z), k.face(y, Math.sign(z)) + by) : z;

const lampPair = (k, x, y, z, r, { colour = LAMP, ring = CHROME, turn = 0 } = {}) => {
  z = proud(k, y, z, 0.01);
  for (const s of [-1, 1]) {
    k.add(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.05, 16).rotateX(Math.PI / 2), ring, { x: x * s, y, z: z - Math.sign(z) * 0.012, ry: turn * s, f: 'metal' });
    k.add(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.sign(z) * Math.PI / 2), colour, { x: x * s, y, z: z + Math.sign(z) * 0.008, sz: 0.5, f: 'glow' });
  }
};
const spots = (k, y, z, xs, r = 0.07) => xs.forEach(x => { k.add(new THREE.CylinderGeometry(r * 1.15, r * 0.9, 0.09, 14).rotateX(Math.PI / 2), DARK, { x, y, z: z - 0.03, f: 'gloss' }); k.add(new THREE.CircleGeometry(r, 16), LAMP, { x, y, z: z + 0.018, f: 'glow' }); });
const bumper = (k, w, y, z, h = 0.11, colour = DARK) => k.box(w, h, 0.11, colour, { y, z: proud(k, y + h / 2, z, 0.0), r: 0.04, f: colour === CHROME ? 'metal' : 'gloss' });
const grille = (k, w, h, y, z) => { z = proud(k, y + h / 2, z, 0.004); k.box(w, h, 0.03, 0x0b0b0e, { y, z, r: 0.012 }); for (let i = 0; i < 3; i++) k.box(w * 0.94, 0.012, 0.036, CHROME, { y: y + (h * (i + 0.8)) / 3.6, z, r: 0.004, f: 'metal' }); };
const plate = (k, y, z, colour = 0xf4d24a) => k.box(0.3, 0.075, 0.02, colour, { y, z: proud(k, y, z, 0.004), r: 0.006 });

const BODIES = {
  // A hot hatch, all shoulders and spot lamps.
  pip(k, c) {
    build(k, c, { width: 1.14, back: -0.98, front: 1.02, low: 0.2, wheels: [-0.63, 0.65], arch: 0.33, belt: 0.68, roof: 1.06,
      over: [[1.05, 0.34], [1.03, 0.52], [0.95, 0.6], [0.46, 0.69], [-0.9, 0.71], [-1.0, 0.56], [-1.0, 0.3]],
      glass: [[0.5, 0.64], [0.14, 1.02], [-0.7, 1.03], [-0.93, 0.66]], top: [[0.13, 1.0], [0.1, 1.045], [-0.72, 1.055], [-0.77, 1.0]],
      pillars: [[0.45, 0.68, 0.12, 1.02, 0.07], [-0.28, 0.69, -0.26, 1.03, 0.07], [-0.86, 0.69, -0.7, 1.03, 0.2]], stripes: [[[1.0, 0.57], [0.95, 0.6], [0.47, 0.69]], [[0.1, 1.035], [-0.72, 1.045]]], doors: [0.36, -0.28], mirror: [0.36, 0.76], flares: true });
    grille(k, 0.5, 0.13, 0.38, 1.05); bumper(k, 1.12, 0.17, 1.03, 0.14); bumper(k, 1.1, 0.2, -1.0, 0.13);
    lampPair(k, 0.4, 0.46, 1.04, 0.085); spots(k, 0.31, 1.12, [-0.21, -0.07, 0.07, 0.21], 0.062);
    k.box(1.02, 0.045, 0.24, c, { y: 1.05, z: -0.86, rx: 0.1, r: 0.018, f: 'paint' }); lampPair(k, 0.42, 0.55, -1.0, 0.06, { colour: TAIL, ring: DARK }); plate(k, 0.36, -1.02);
    return { wheels: [0.285, 0.23, 0.53, 0.65, -0.63], hub: 0xcfd4da };
  },
  // A low coupé with a wing you could eat your tea off.
  dart(k, c) {
    build(k, c, { width: 1.16, back: -1.08, front: 1.14, low: 0.16, wheels: [-0.68, 0.72], arch: 0.325, belt: 0.58, roof: 0.92, nose: 0.2, lean: 0.24,
      over: [[1.18, 0.26], [1.12, 0.4], [0.86, 0.5], [0.4, 0.59], [-0.8, 0.62], [-1.1, 0.6], [-1.12, 0.3]],
      glass: [[0.44, 0.55], [0.0, 0.88], [-0.4, 0.89], [-0.94, 0.58]], top: [[0.0, 0.87], [-0.02, 0.91], [-0.42, 0.92], [-0.48, 0.87]],
      pillars: [[0.4, 0.58, 0.0, 0.89, 0.06], [-0.34, 0.6, -0.3, 0.9, 0.05], [-0.88, 0.61, -0.42, 0.9, 0.16]], stripes: [[[1.1, 0.41], [0.86, 0.5], [0.42, 0.59]], [[-0.02, 0.905], [-0.42, 0.915]], [[-0.9, 0.62], [-1.08, 0.605]]], doors: [0.3, -0.34], mirror: [0.3, 0.65], flares: true });
    k.box(1.12, 0.04, 0.24, DARK, { y: 0.12, z: 1.1, r: 0.015 }); k.box(0.62, 0.1, 0.04, 0x0b0b0e, { y: 0.2, z: 1.2, r: 0.012 });
    lampPair(k, 0.42, 0.42, 1.06, 0.075, { ring: DARK }); lampPair(k, 0.38, 0.5, -1.12, 0.055, { colour: TAIL, ring: DARK }); plate(k, 0.34, -1.13);
    for (const s of [-1, 1]) { k.box(0.045, 0.26, 0.12, DARK, { x: 0.34 * s, y: 0.6, z: -0.95, r: 0.015 }); k.box(0.03, 0.14, 0.32, c, { x: 0.6 * s, y: 0.8, z: -1.0, r: 0.012, f: 'paint' }); k.box(0.07, 0.07, 0.95, DARK, { x: 0.55 * s, y: 0.14, r: 0.025 }); k.cyl(0.045, 0.045, 0.1, CHROME, { x: 0.26 * s, y: 0.22, z: -1.1, rx: -Math.PI / 2, f: 'metal', n: 12 }); }
    k.box(1.2, 0.04, 0.27, c, { y: 0.86, z: -1.0, rx: -0.12, r: 0.016, f: 'paint' });
    return { wheels: [0.28, 0.25, 0.53, 0.72, -0.68], hub: 0xe2b84a };
  },
  // A beach buggy: all wheels, springs and roll cage.
  nipper(k, c) {
    k.add(shell([[-0.74, 0.26], [0.72, 0.26], [0.98, 0.4], [0.94, 0.5], [0.5, 0.62], [0.24, 0.5], [-0.42, 0.5], [-0.52, 0.66], [-0.8, 0.62]], 0.76, z => 1 - 0.34 * step(0.2, 1.0, z)), c, { f: 'paint' });
    const pipe = (points, r = 0.036) => k.tube(points, r, 0x26262b, { f: 'gloss', n: 16, m: 7 });
    for (const s of [-1, 1]) { pipe([[0.34 * s, 0.52, -0.74], [0.35 * s, 1.0, -0.52], [0.33 * s, 1.08, -0.1], [0.3 * s, 0.86, 0.24], [0.26 * s, 0.58, 0.48]]); pipe([[0.35 * s, 1.0, -0.5], [0.36 * s, 0.6, -0.1]]); for (const z of [0.66, -0.62]) { k.box(0.3, 0.04, 0.06, 0x3a3a42, { x: 0.36 * s, y: 0.32, z, r: 0.012 }); for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.052, 0.013, 5, 10).rotateX(Math.PI / 2), 0xf0c02e, { x: 0.37 * s, y: 0.4 + i * 0.045, z, f: 'gloss' }); } k.box(0.04, 0.2, 0.5, c, { x: 0.44 * s, y: 0.42, z: 0.0, r: 0.015, f: 'paint' }); }
    for (const [y, z] of [[1.03, -0.45], [1.07, -0.1], [0.84, 0.26]]) k.tube([[-0.34, y, z], [0.34, y, z]], 0.034, 0x26262b, { f: 'gloss', n: 4, m: 7 });
    k.box(0.52, 0.4, 0.12, 0x2a2a30, { y: 0.46, z: -0.34, rx: -0.15, r: 0.05 }); k.box(0.52, 0.1, 0.34, 0x2a2a30, { y: 0.44, z: -0.14, r: 0.04 });
    k.ball(0.16, WHITE, { y: 0.83, z: -0.2, f: 'gloss' }); k.ball(0.165, c, { y: 0.86, z: -0.215, sy: 0.85, f: 'paint' }); k.box(0.22, 0.075, 0.06, GLASS, { y: 0.8, z: -0.07, f: 'gloss', r: 0.025 }); k.ball(0.19, 0x34343c, { y: 0.56, z: -0.2, sy: 0.9 });
    k.box(0.44, 0.26, 0.3, 0x8d939a, { y: 0.52, z: -0.74, r: 0.04, f: 'metal' }); for (const s of [-1, 1]) k.tube([[0.16 * s, 0.6, -0.86], [0.24 * s, 0.56, -1.0], [0.24 * s, 0.66, -1.12]], 0.045, CHROME, { f: 'metal', n: 8, m: 8 });
    spots(k, 1.14, 0.02, [-0.24, -0.08, 0.08, 0.24], 0.065); lampPair(k, 0.2, 0.56, 0.78, 0.09); lampPair(k, 0.26, 0.6, -0.8, 0.045, { colour: TAIL, ring: DARK }); k.box(0.7, 0.05, 0.05, DARK, { y: 0.34, z: 1.02, r: 0.02 });
    k.tube([[-0.3, 0.98, -0.5], [-0.32, 1.7, -0.56]], 0.01, 0x222226, { n: 4, m: 5 }); k.box(0.012, 0.13, 0.22, 0xe23b2e, { x: -0.32, y: 1.56, z: -0.67, r: 0.004 });
    return { wheels: [0.35, 0.32, 0.56, 0.66, -0.62], hub: 0xf2f2f0, knobbly: true };
  },
  // A big-wheeled pick-up.
  brick(k, c) {
    build(k, c, { width: 1.2, back: -1.1, front: 1.1, low: 0.36, wheels: [-0.68, 0.7], arch: 0.37, belt: 0.84, roof: 1.27, lean: 0.17,
      over: [[1.12, 0.46], [1.12, 0.76], [1.05, 0.84], [0.44, 0.88], [-0.3, 0.88], [-0.34, 0.66], [-1.06, 0.66], [-1.12, 0.62], [-1.12, 0.44]],
      glass: [[0.48, 0.82], [0.2, 1.22], [-0.26, 1.23], [-0.32, 0.82]], top: [[0.2, 1.21], [0.17, 1.255], [-0.28, 1.265], [-0.33, 1.21]],
      pillars: [[0.43, 0.86, 0.19, 1.22, 0.07], [-0.29, 0.86, -0.27, 1.23, 0.1]], stripes: [[[1.09, 0.8], [1.05, 0.84], [0.45, 0.88]], [[0.17, 1.245], [-0.28, 1.255]]], doors: [0.4, -0.28], mirror: [0.36, 0.95], flares: 0x1f1f24 });
    for (const s of [-1, 1]) k.box(0.09, 0.25, 0.8, c, { x: 0.52 * s, y: 0.64, z: -0.72, r: 0.025, f: 'paint' });
    k.box(1.1, 0.25, 0.07, c, { y: 0.64, z: -1.09, r: 0.025, f: 'paint' }); k.box(0.94, 0.03, 0.72, 0x1b1b1f, { y: 0.655, z: -0.72, r: 0.01 }); for (let i = 0; i < 5; i++) k.box(0.05, 0.02, 0.7, 0x2c2c32, { x: -0.36 + i * 0.18, y: 0.68, z: -0.72, r: 0.006 });
    for (const s of [-1, 1]) k.tube([[0.44 * s, 0.7, -0.46], [0.42 * s, 1.24, -0.46], [0.2 * s, 1.36, -0.46], [0, 1.37, -0.46]], 0.034, 0x26262b, { f: 'gloss', n: 12, m: 7 });
    spots(k, 1.4, -0.42, [-0.27, -0.09, 0.09, 0.27], 0.07); grille(k, 0.62, 0.17, 0.56, 1.13); bumper(k, 1.18, 0.34, 1.15, 0.15, CHROME); bumper(k, 1.14, 0.36, -1.14, 0.12, CHROME);
    lampPair(k, 0.43, 0.68, 1.11, 0.085); spots(k, 0.44, 1.24, [-0.3, 0.3], 0.06); lampPair(k, 0.5, 0.74, -1.12, 0.05, { colour: TAIL, ring: DARK }); plate(k, 0.5, -1.15);
    return { wheels: [0.37, 0.31, 0.55, 0.7, -0.68], hub: 0xd4d8dd, knobbly: true };
  },
  // A well-loved old rally saloon.
  duchess(k, c) {
    build(k, c, { width: 1.08, back: -1.12, front: 1.06, low: 0.2, wheels: [-0.66, 0.68], arch: 0.315, belt: 0.67, roof: 1.03, nose: 0.07, tail: 0.07, roofColour: 0xf3ead6, pillarColour: 0xf3ead6,
      over: [[1.08, 0.34], [1.09, 0.58], [1.03, 0.65], [0.42, 0.69], [-0.7, 0.7], [-1.06, 0.68], [-1.14, 0.6], [-1.13, 0.32]],
      glass: [[0.46, 0.64], [0.16, 0.99], [-0.48, 1.0], [-0.78, 0.65]], top: [[0.16, 0.98], [0.13, 1.02], [-0.5, 1.03], [-0.56, 0.98]],
      pillars: [[0.42, 0.68, 0.15, 1.0, 0.05], [-0.18, 0.69, -0.17, 1.01, 0.06], [-0.72, 0.69, -0.5, 1.01, 0.1]], stripes: [[[1.05, 0.63], [1.03, 0.65], [0.44, 0.69]], [[-0.8, 0.7], [-1.06, 0.68]]], doors: [0.36, -0.18, -0.62], mirror: [0.52, 0.74] });
    grille(k, 0.84, 0.15, 0.42, 1.1); bumper(k, 1.1, 0.24, 1.12, 0.07, CHROME); bumper(k, 1.1, 0.26, -1.16, 0.07, CHROME); lampPair(k, 0.41, 0.49, 1.1, 0.09); spots(k, 0.38, 1.19, [-0.27, -0.09, 0.09, 0.27], 0.078);
    for (const s of [-1, 1]) { k.add(new THREE.CircleGeometry(0.165, 20).rotateY((Math.PI / 2) * s), WHITE, { x: 0.553 * s, y: 0.47, z: 0.09, f: 'paint' }); k.box(0.008, 0.17, 0.035, DARK, { x: 0.555 * s, y: 0.385, z: 0.09 + 0.045, r: 0.002 }); k.box(0.008, 0.17, 0.035, DARK, { x: 0.555 * s, y: 0.385, z: 0.045, r: 0.002 }); for (const z of [0.68, -0.66]) k.box(0.02, 0.15, 0.13, 0xc62a2a, { x: 0.44 * s, y: 0.06, z: z - 0.32, r: 0.006 }); }
    lampPair(k, 0.42, 0.52, -1.14, 0.055, { colour: TAIL, ring: CHROME }); plate(k, 0.4, -1.15); k.box(0.46, 0.035, 0.05, 0x8a5a33, { y: 1.06, z: -0.1, r: 0.012 });
    return { wheels: [0.275, 0.2, 0.5, 0.68, -0.66], hub: 0xd9b24a };
  },
  // A tall, square farm 4x4 with everything strapped to it.
  mudlark(k, c) {
    build(k, c, { width: 1.14, back: -1.0, front: 1.04, low: 0.34, wheels: [-0.64, 0.66], arch: 0.35, belt: 0.8, roof: 1.24, nose: 0.03, tail: 0.02, lean: 0.08, roofColour: 0xefe8d6,
      over: [[1.06, 0.42], [1.06, 0.76], [1.02, 0.81], [0.46, 0.83], [-0.98, 0.83], [-1.02, 0.78], [-1.02, 0.42]],
      glass: [[0.44, 0.78], [0.33, 1.2], [-0.93, 1.21], [-0.96, 0.78]], top: [[0.34, 1.19], [0.31, 1.24], [-0.96, 1.25], [-0.98, 1.19]],
      pillars: [[0.42, 0.82, 0.32, 1.2, 0.08], [-0.14, 0.82, -0.14, 1.2, 0.09], [-0.58, 0.82, -0.58, 1.2, 0.09], [-0.93, 0.82, -0.91, 1.2, 0.13]], doors: [0.36, -0.14], mirror: [0.42, 0.92], flares: 0x232328 });
    for (const s of [-1, 1]) { k.tube([[0.44 * s, 1.31, 0.24], [0.46 * s, 1.33, -0.3], [0.44 * s, 1.31, -0.86]], 0.02, DARK, { f: 'gloss', n: 8, m: 6 }); k.box(0.07, 0.05, 0.9, DARK, { x: 0.56 * s, y: 0.3, z: 0.0, r: 0.02 }); }
    for (const z of [0.2, -0.15, -0.5, -0.84]) k.box(0.92, 0.022, 0.03, DARK, { y: 1.3, z, r: 0.008 });
    k.box(0.42, 0.13, 0.34, 0x7d6a48, { x: -0.18, y: 1.32, z: -0.55, r: 0.04 }); k.box(0.24, 0.16, 0.2, 0x4d6b3c, { x: 0.25, y: 1.32, z: -0.6, r: 0.03 }); spots(k, 1.4, 0.3, [-0.3, -0.1, 0.1, 0.3], 0.07);
    grille(k, 0.54, 0.22, 0.5, 1.08); lampPair(k, 0.4, 0.62, 1.06, 0.095); bumper(k, 1.16, 0.32, 1.11, 0.13); bumper(k, 1.12, 0.34, -1.05, 0.11); k.tube([[-0.34, 0.36, 1.16], [-0.32, 0.72, 1.2], [0.32, 0.72, 1.2], [0.34, 0.36, 1.16]], 0.025, DARK, { f: 'gloss', n: 18, m: 6 });
    k.add(new THREE.TorusGeometry(0.2, 0.1, 9, 20), TYRE, { y: 0.78, z: -1.13 }); k.add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16).rotateX(Math.PI / 2), 0xe8e2d2, { y: 0.78, z: -1.13, f: 'gloss' }); lampPair(k, 0.48, 0.6, -1.03, 0.05, { colour: TAIL, ring: DARK });
    k.tube([[0.6, 0.8, 0.42], [0.6, 1.18, 0.34], [0.6, 1.28, 0.36]], 0.035, DARK, { n: 8, m: 7 });
    return { wheels: [0.355, 0.28, 0.54, 0.66, -0.64], hub: 0xefe8d6, knobbly: true };
  },
};

function wheel(r, width, hub, knobbly) {
  const k = new Kit(), w = width / 2;
  // Tyre: a rounded ring with a flat tread, and blocks cut into it.
  k.add(new THREE.LatheGeometry([[r * 0.6, -w * 0.8], [r * 0.86, -w], [r * 0.97, -w * 0.84], [r, -w * 0.5], [r, w * 0.5], [r * 0.97, w * 0.84], [r * 0.86, w], [r * 0.6, w * 0.8]].map(p => new THREE.Vector2(p[0], p[1])), 26).rotateZ(Math.PI / 2), TYRE);
  const blocks = knobbly ? 15 : 18, deep = knobbly ? 0.034 : 0.016;
  for (let i = 0; i < blocks; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? 0.5 : 0)) / blocks) * Math.PI * 2; k.add(new THREE.BoxGeometry(w * 0.82, deep, ((r * 6.28) / blocks) * 0.55).rotateY(0.3 * s).translate(w * 0.46 * s, r + deep * 0.3, 0).rotateX(a), 0x222226); }
  for (const s of [-1, 1]) {
    k.add(new THREE.CylinderGeometry(r * 0.64, r * 0.6, 0.02, 20).rotateZ((-Math.PI / 2) * s), 0x2b2b30, { x: w * 0.62 * s, f: 'metal' });
    k.add(new THREE.TorusGeometry(r * 0.6, r * 0.055, 6, 22).rotateY(Math.PI / 2), hub, { x: w * 0.86 * s, f: 'metal' });
    for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(0.03, r * 0.6, r * 0.15).translate(0, r * 0.3, 0).rotateX((i / 6) * Math.PI * 2), hub, { x: w * 0.8 * s, f: 'metal' });
    k.add(new THREE.CylinderGeometry(r * 0.15, r * 0.17, 0.05, 12).rotateZ(Math.PI / 2), hub, { x: w * 0.86 * s, f: 'metal' });
  }
  return k;
}

// Returns a group with wheels that steer and roll: see poseCar in stage.js.
export function buildCar(carId, colour, materials) {
  const kit = new Kit(), setup = (BODIES[carId] || BODIES.pip)(kit, colour);
  const car = new THREE.Group(), whole = new THREE.Group(), body = kit.build(materials);
  body.children.forEach(m => { m.receiveShadow = false; });
  const [r, width, x, zf, zb] = setup.wheels, model = wheel(r, width, setup.hub, setup.knobbly).build(materials);
  const wheels = [[1, zf], [-1, zf], [1, zb], [-1, zb]].map(([sx, z]) => {
    const spinner = new THREE.Group(), holder = new THREE.Group();
    model.children.forEach(m => { const copy = new THREE.Mesh(m.geometry, m.material); copy.castShadow = m.material === materials.matte; spinner.add(copy); });
    holder.position.set(x * sx, r, z); holder.add(spinner); whole.add(holder);
    return { holder, spinner, front: z > 0, r };
  });
  whole.add(body); whole.scale.setScalar(SIZE); car.add(whole);
  car.userData = { body, wheels, roll: 0, squash: 0, lean: 0, pitch: 0 };
  return car;
}

export function freeCar(car) { car.traverse(o => o.geometry?.dispose()); }
