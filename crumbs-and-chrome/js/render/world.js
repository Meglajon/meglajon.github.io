// Builds everything on a track that isn't a car: the table or floor, the road, spills,
// scenery, moving hazards, pick-ups, loose bits you can knock about, and the room beyond.
import { Kit, THREE } from './kit.js';
import { SURFACE, FLOOR, ROAD, DECK, chequers, chevrons, softSpot } from './textures.js';
import { LOOKS } from './looks.js';
import { enrich } from './realism.js';
import { christmas, sprout } from './props/christmas.js';
import { kitchen } from './props/kitchen.js';
import { bathroom, duck, looRoll } from './props/bathroom.js';
import { bedroom, trainEngine, trainTruck } from './props/bedroom.js';
import { cottage, cone } from './props/cottage.js';
import { lounge } from './props/lounge.js';
import { backdrop } from './backdrop.js';
import { drawn } from './paint.js';
import { hazardAt, pointOnLoop, zoneWobble } from '../engine/track.js';
import { seeded, wrap, insidePolygon, TAU } from '../engine/maths.js';

const MODELS = { ...christmas, ...kitchen, ...bathroom, ...bedroom, ...cottage, ...lounge };
const FLOOR_Y = -40;

// What lines each road. Models are centred so they can tumble. close and apart are the gaps
// between them on bends and on straights; size is how high the middle sits off the table.
const PAINTS = [0xe2574c, 0xf2c132, 0x3f8fd2, 0x5fae4a];
const MARKERS = {
  sweet:  { kinds: 2, size: 0.4, close: 1.05, apart: 4, askew: 0.4, build(k, i) { k.ball(0.4, [0xc8202f, 0x1f7a4d][i], { sx: 1.25, f: 'gloss', n: 11, m: 7 }); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.34, 0.42, 9, 1, true).rotateZ((Math.PI / 2) * s), [0xe8b84a, 0xf4f0e6][i], { x: 0.66 * s, f: 'gloss' }); } },
  button: { kinds: 3, size: 0.17, close: 1.15, apart: 3.6, build(k, i) { const c = [0xd3243b, 0x2f9e5a, 0xffc82e][i]; k.cyl(0.5, 0.54, 0.3, c, { y: -0.17, f: 'gloss', n: 18 }); k.dome(0.5, c, { y: 0.12, sy: 0.36, f: 'gloss' }); k.scatter(9, 0.36, (x, z, j) => k.ball(0.05, 0xffffff, { x, y: 0.28, z, n: 6, m: 4 })); } },
  cube:   { kinds: 1, size: 0.44, close: 1.04, apart: 4, askew: 0.16, build(k) { k.pic('sugar', new THREE.BoxGeometry(0.88, 0.88, 0.88)); } },
  hoop:   { kinds: 4, size: 0.24, close: 1.2, apart: 3.8, askew: 0.5, build(k, i) { k.pic('hoop', new THREE.TorusGeometry(0.42, 0.21, 7, 14).rotateX(Math.PI / 2), { tint: [0xe0a04a, 0xd0504a, 0xe0a04a, 0xc98a3a][i] }); } },
  bubble: { kinds: 2, size: 0.5, close: 1.1, apart: 3.6, build(k, i) { k.ball(0.5 + i * 0.08, 0x8fd4ec, { f: 'glass', n: 11, m: 8 }); k.ring(0.47 + i * 0.08, 0.035, 0xbfeaf8, { f: 'gloss', m: 5, n: 18, rx: 1.1 }); k.ball(0.08, 0xffffff, { x: 0.2, y: 0.32, z: 0.24, f: 'glow', n: 6, m: 5 }); k.ball(0.28, 0xffffff, { x: 0.5, y: -0.25, z: 0.2, f: 'glass', n: 10, m: 8 }); } },
  cotton: { kinds: 2, size: 0.24, close: 2.5, apart: 5, askew: 0.12, build(k, i) { k.add(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8).rotateX(Math.PI / 2), [0x7fd0f0, 0xef7f98][i], { f: 'gloss' }); for (const z of [-0.85, 0.85]) k.ball(0.23, 0xffffff, { z, sz: 1.5, n: 10, m: 8 }); } },
  pin:    { kinds: 3, size: 0.4, close: 1.3, apart: 3.8, build(k, i) { const c = [0xe23d3d, 0x2f7fd0, 0xf2c132][i]; k.spin([[0, -0.4], [0.46, -0.4], [0.46, -0.3], [0.22, -0.16], [0.2, 0.12], [0.36, 0.3], [0.33, 0.4], [0, 0.42]], c, { f: 'gloss', n: 18 }); } },
  bulb:   { kinds: 3, size: 0.24, close: 1.9, apart: 3.6, askew: 0.6, build(k, i) { k.pill(0.19, 0.42, [0x4a9cff, 0xbfe0ff, 0x4a9cff][i], { z: 0.3, rx: Math.PI / 2, f: 'glow' }); k.add(new THREE.CylinderGeometry(0.22, 0.24, 0.5, 9).rotateX(Math.PI / 2), 0x1f5a3a, { z: -0.32, f: 'gloss' }); k.add(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 5).rotateX(Math.PI / 2), 0x1f5a3a, { z: -1 }); } },
  cone:   { kinds: 1, size: 0.65, close: 7, apart: 9, out: 1.6, build(k) { k.at(0, -0.65, 0, 0, 1, () => cone(k, 1.5)); } },
  brick:  { kinds: 4, size: 0.32, close: 1.5, apart: 4.4, askew: 0.1, build(k, i) { k.box(0.7, 0.5, 1.3, PAINTS[i], { y: -0.32, r: 0.05, f: 'gloss' }); for (const z of [-0.32, 0.32]) for (const x of [-0.17, 0.17]) k.cyl(0.12, 0.12, 0.13, PAINTS[i], { x, y: 0.17, z, f: 'gloss', n: 10 }); } },
};

export class World {
  constructor(track, materials) {
    this.track = track; this.materials = materials;
    this.group = new THREE.Group();
    this.look = LOOKS[track.def.look];
    this.own = [];                                     // materials made just for this track
    this.sets = []; this.loose = [];                    // little things that can be knocked about
    this.addGround(); this.addRoad(); this.addZones(); this.addScenery(); this.addRoom();
    this.addBoosts(); this.addPickups(); this.addHazards(); this.addLoose();
  }

  // `wear` is how grubby and rough it is: see realism.js.
  material(options, Type = THREE.MeshStandardMaterial, wear = {}) {
    const m = new Type(options); this.own.push(m);
    return Type === THREE.MeshStandardMaterial ? enrich(m, { foot: 0, bump: 0.02, ...wear }) : m;
  }
  mesh(geometry, material, { cast = false, receive = true, order = 0 } = {}) {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
    this.group.add(m);
    return m;
  }

  // ---- table tops and floors

  addGround() {
    const { track, look } = this, name = track.def.look;
    const s = SURFACE[name], top = this.material({ map: s.map(), roughness: s.dull, envMapIntensity: s.dull < 0.3 ? 0.8 : 0.6 }, undefined, s.wear);
    for (const table of look.room === 'tub' ? [track.def.walls[0]] : track.tables) {
      const shape = new THREE.Shape(table.map(([x, z]) => new THREE.Vector2(x, -z)));
      for (const hole of track.holes) if (insidePolygon(table, hole[0][0], hole[0][1])) shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
      this.mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), top);
      if (look.edge) this.addEdge(table, look);
    }
    for (const hole of track.holes) this.addHole(hole);
    if (look.room === 'tub') this.addBathSides();
    if (look.room === 'bathroom' || look.room === 'bedroomfloor') this.addWalls();
    if (['fireside', 'boards', 'lounge'].includes(look.room)) this.addCottage();
    if (track.def.kerbs) this.addKerbs();
  }

  // The rim of a worktop, or a cloth hanging in folds.
  addEdge(table, look) {
    const cloth = look.edge === 'cloth', points = evenly(table, cloth ? 1.4 : 3), rows = cloth ? [[0, 0], [0.5, -0.5], [1.0, -3], [1.5, -9]] : [[0, 0], [0.55, -0.35], [0.7, -1], [0.7, -3.4], [-1.5, -3.6]];
    const position = [], index = [], n = points.length;
    rows.forEach(([out, y], r) => points.forEach((p, i) => {
      const a = points[wrap(i - 1, n)], b = points[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d, fold = cloth ? Math.sin(i * 1.05) * r * r * 0.14 : 0;
      position.push(p[0] + nx * (out + fold), y, p[1] + nz * (out + fold));
    }));
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j; index.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
    this.mesh(g, this.material({ color: look.drape, roughness: 0.8, side: THREE.DoubleSide }));
    if (!cloth) return;
    const trim = new THREE.BufferGeometry(), t = [];
    for (let i = 0; i < n; i++) { const k = (3 * n + i) * 3; t.push(position[k], position[k + 1], position[k + 2]); }
    t.push(t[0], t[1], t[2]);
    trim.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
    this.group.add(new THREE.Line(trim, this.material({ color: 0xe0b04a }, THREE.LineBasicMaterial)));
  }

  addHole(hole) {
    const k = new Kit(), n = hole.length, deep = n > 8 ? 2 : 9;
    if (n <= 8) {                                      // a kitchen sink
      const xs = hole.map(p => p[0]), zs = hole.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, S = 0xcfd6da;
      k.box(w + 1, 0.5, d + 1, 0xaeb7bc, { x: cx, y: -deep, z: cz, f: 'metal' });
      for (const s of [-1, 1]) { k.box(0.5, deep + 0.25, d + 1, S, { x: cx + (s * (w + 0.6)) / 2, y: -deep, z: cz, f: 'metal' }); k.box(w + 1, deep + 0.25, 0.5, S, { x: cx, y: -deep, z: cz + (s * (d + 0.6)) / 2, f: 'metal' }); }
      k.box(w, 0.1, d, 0x9fd4ea, { x: cx, y: -4.6, z: cz, f: 'glass' }); k.scatter(26, 5, (x, z, i) => k.ball(0.7 + (i % 4) * 0.35, 0xffffff, { x: cx + x * 1.6, y: -4.3, z: cz + z, f: 'gloss', n: 10, m: 8 }));
      k.tube([[cx, 0, z0 - 1.6], [cx, 7, z0 - 1.6], [cx, 8.6, z0 + 0.6], [cx, 7.4, z0 + 3.4], [cx, 5.8, z0 + 3.8]], 0.7, S, { f: 'metal' });
      k.at(cx + 4, -4, cz + 1, 0.8, 1, () => MODELS.sideplate(k)); k.at(cx - 6, -4, cz, 2, 1, () => MODELS.mug(k, { hue: 2 }));
    } else k.cyl(1.9, 1.9, 0.2, 0x1c2226, { x: hole[0][0] - 1.8, y: -deep, z: 0 });
    this.group.add(k.build(this.materials));
  }

  // Only the inside faces are drawn, so the camera can sit outside the bath and see in.
  addBathSides() {
    const loop = this.track.def.walls[0], points = evenly(loop, 3), n = points.length;
    const rows = [[-1.6, 0.02], [-0.5, 0.5], [0.3, 2], [1.2, 7], [2.2, 14], [3.4, 19], [5.6, 20], [8, 19.4]], position = [], index = [];
    for (const [out, y] of rows) points.forEach((p, i) => {
      const a = points[wrap(i - 1, n)], b = points[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      position.push(p[0] + ((b[1] - a[1]) / d) * out, y, p[1] - ((b[0] - a[0]) / d) * out);
    });
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j; index.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
    this.mesh(g, this.material({ color: 0xf4f8f9, roughness: 0.2, envMapIntensity: 0.9 }));
  }

  // Plastered walls. By the fireside there are windows at the far end and a stone chimney breast
  // with the stove set into it; in the lounge a mirror, vertical blinds and a glow from the tree.
  addCottage() {
    const [[x0, z0], , [x1, z1]] = this.track.def.walls[0], w = x1 - x0, d = z1 - z0, fire = this.look.room === 'fireside', lilac = this.look.room === 'lounge', high = 46, k = new Kit();
    const wall = (name, wide, x, z, turn, tint = 0xffffff) => k.pic(name, new THREE.PlaneGeometry(wide, high), { x, y: high / 2, z, ry: turn, tint });
    const plain = lilac ? 'lilac' : 'plaster', shade = lilac ? 0xf2f0f6 : 0xf2e6d2;
    wall(fire ? 'windows' : lilac ? 'mirror' : plain, w, 0, z0 - 0.4, 0); wall(plain, w, 0, z1 + 0.4, Math.PI, shade); wall(lilac ? 'blinds' : plain, d, x0 - 0.4, 0, Math.PI / 2, shade);
    if (lilac) for (const tree of this.track.def.props.filter(p => p.type === 'bigtree')) {         // blue light from the tree on the wall and the carpet
      const glow = this.material({ map: halo(), color: 0x3f7dff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }, THREE.MeshBasicMaterial);
      this.mesh(new THREE.PlaneGeometry(46, 46), glow, { receive: false, order: 1 }).position.set(tree.x + 1, 15, z0 + 0.1);
      const floor = this.mesh(new THREE.PlaneGeometry(58, 46).rotateX(-Math.PI / 2), glow, { receive: false, order: 1 }); floor.position.set(tree.x, 0.03, tree.z + 6);
    }
    if (fire) {
      const open = [-22, 8], tall = 25, X = x1 + 0.4, stone = (za, zb, ya, yb) => { const g = new THREE.PlaneGeometry(zb - za, yb - ya), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, ((uv.getX(i) * (zb - za) - zb) / 94), (ya + uv.getY(i) * (yb - ya)) / 46); k.pic('stone', g, { x: X, y: (ya + yb) / 2, z: (za + zb) / 2, ry: -Math.PI / 2 }); };
      stone(z0, open[0], 0, high); stone(open[1], z1, 0, high); stone(open[0], open[1], tall, high);
      const deep = 16, mid = (open[0] + open[1]) / 2, wide = open[1] - open[0]; k.pic('plaster', new THREE.PlaneGeometry(wide, tall), { x: X + deep, y: tall / 2, z: mid, ry: -Math.PI / 2, tint: 0xe8d9b8 }); for (const [z, turn] of [[open[0], 0], [open[1], Math.PI]]) k.pic('plaster', new THREE.PlaneGeometry(deep, tall), { x: X + deep / 2, y: tall / 2, z, ry: turn, tint: 0xd8c6a2 }); k.box(deep, 0.6, wide, 0x44484e, { x: X + deep / 2, z: mid, r: 0.05 });
      const beam = []; for (let i = 0; i <= 10; i++) beam.push([open[0] - 5 + i * 4, 24.2 - (i > 5 ? (i - 5) * 0.34 : 0)]); k.pic('board', new THREE.BoxGeometry(3, 5, wide + 12, 1, 1, 6), { x: X - 0.7, y: 27, z: mid, tint: 0xffdca0 });
      for (const [z, h] of [[-19, 0], [-13.5, 0.8]]) { k.pic('knit', new THREE.CylinderGeometry(1.3, 1.2, 6, 14), { x: X - 2.9, y: 21.6 - h, z, sx: 0.5, tint: 0xb3202c }); k.pic('knit', new THREE.CapsuleGeometry(1.2, 2.4, 5, 12).rotateX(Math.PI / 2), { x: X - 2.9, y: 18.4 - h, z: z + 1.2, sx: 0.55, tint: 0xb3202c }); k.pic('terry', new THREE.CylinderGeometry(1.5, 1.5, 1.6, 14), { x: X - 2.9, y: 24.4 - h, z, sx: 0.55 }); }
    } else { wall(plain, d, x1 + 0.4, 0, -Math.PI / 2, shade); }
    for (const [x, z, wide, turn] of [[0, z0, w, 0], [0, z1, w, Math.PI], [x0, 0, d, Math.PI / 2], ...(fire ? [] : [[x1, 0, d, -Math.PI / 2]])]) k.at(x, 0, z, turn, 1, () => { k.add(new THREE.PlaneGeometry(wide, 4.4), 0xf1ead9, { y: 2.2, z: 0.02, f: 'gloss' }); k.add(new THREE.PlaneGeometry(wide, 0.7).rotateX(-0.9), 0xf8f2e4, { y: 4.6, z: -0.16, f: 'gloss' }); });
    if (fire) k.at(x0, 0, -26, Math.PI / 2, 1, () => { for (let i = 0; i < 16; i++) k.box(0.9, 11, 0.5, 0xf2eee2, { x: -8 + i * 1.06, y: 5, z: -0.2, r: 0.12, f: 'gloss' }); });
    this.group.add(k.build(this.materials));
  }

  // A child's kerb set: little sloping blocks, five red then five white.
  addKerbs() {
    const { track } = this, n = track.n, block = new THREE.CylinderGeometry(0.62, 0.86, 0.42, 4).rotateY(Math.PI / 4).toNonIndexed(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(1.16, 1, 0.86), at = [[], []];
    block.computeVertexNormals();
    for (const [side, from, to] of track.def.kerbs) {
      let walked = 9, count = 0, lx = 0, lz = 0;
      for (let f = 0, steps = Math.round((to - from) * n * 8); f <= steps; f++) {
        const s = from * n + f / 8, i = wrap(Math.floor(s), n), j = wrap(i + 1, n), u = s - Math.floor(s), lat = side * (track.w[i] / 2 + 0.8);
        const x = (track.x[i] + track.nx[i] * lat) * (1 - u) + (track.x[j] + track.nx[j] * lat) * u, z = (track.z[i] + track.nz[i] * lat) * (1 - u) + (track.z[j] + track.nz[j] * lat) * u;
        walked += Math.hypot(x - lx, z - lz); lx = x; lz = z; if (walked < 1.12) continue;
        walked = 0; at[Math.floor(count++ / 5) % 2].push(m.compose(new THREE.Vector3(x, 0.21, z), q.setFromAxisAngle(up, Math.atan2(track.tx[i], track.tz[i])), size).clone());
      }
    }
    at.forEach((list, c) => { const im = new THREE.InstancedMesh(c ? block.clone() : block, this.material({ color: c ? 0xf4f5f2 : 0xe8301f, roughness: 0.42, envMapIntensity: 0.7 }, undefined, { grain: 0.06, bump: 0.002, foot: 0.3 }), list.length); list.forEach((t, i) => im.setMatrixAt(i, t)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.group.add(im); });
  }

  addWalls() {
    const loop = this.track.def.walls[0], bath = this.look.room === 'bathroom', k = new Kit();
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length], w = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2;
      const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      const panel = (h, y, colour, out, options = {}) => {
        const m = this.mesh(new THREE.PlaneGeometry(w + out * 2, h), this.material({ color: colour, roughness: 0.7, ...options }));
        m.position.set(cx + Math.sin(turn) * out, y + h / 2, cz + Math.cos(turn) * out); m.rotation.y = turn;
      };
      panel(5, 0, bath ? 0xffffff : 0xe6dfd0, 0);
      panel(60, 5, bath ? 0xbfe0e2 : 0x3a4478, 0.6);
      for (let t = 6; t < w - 4; t += bath ? 9 : 15) if (!bath) {
        const f = t / w, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
        k.ball(0.9, [0xffd97a, 0xff8f6a, 0x8fd0ff, 0xc9f08a][Math.round(t) % 4], { x: x - Math.sin(turn) * 0.4, y: 13 + Math.cos(t * 0.42) * 1.6, z: z - Math.cos(turn) * 0.4, f: 'glow', n: 10, m: 8 });
      }
    });
    this.group.add(k.build(this.materials));
  }

  // ---- the road

  addRoad() {
    const { track } = this, name = track.def.look, n = track.n;
    const r = ROAD[name], road = this.material({ map: r.map(), roughness: r.dull, envMapIntensity: 0.4, transparent: Boolean(r.see), depthWrite: !r.see, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, undefined, r.wear);
    const deck = this.material({ map: DECK[name].map(), roughness: 0.55, envMapIntensity: 0.55, side: THREE.DoubleSide }, undefined, { grain: 0.1, bump: 0.004 });
    const sides = this.material({ color: DECK[name].side, roughness: 0.75, side: THREE.DoubleSide });
    const flat = i => !track.open[i] && track.h[i] < 0.03 && track.h[wrap(i + 1, n)] < 0.03;
    const raised = i => !track.open[i] && !flat(i);
    this.mesh(this.ribbon(flat, 0.045, r.see ? 9 : 7), road, { order: 1 });
    if (track.h.some(h => h > 0.03)) {
      this.mesh(this.ribbon(raised, 0.06, name === 'breakfast' || name === 'desk' ? 12 : 8), deck, { cast: true });
      this.mesh(this.deckSides(raised), sides, { cast: true });
    }
    this.addMarkers();
    // The start line and its arch.
    const p = track.pose(0), w = track.w[0];
    const line = this.mesh(new THREE.PlaneGeometry(w, 2).rotateX(-Math.PI / 2), this.material({ map: chequers(), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { order: 2 });
    line.position.set(p.x, 0.075, p.z); line.rotation.y = p.heading;
    const k = new Kit();
    k.at(p.x, 0, p.z, p.heading, 1, () => {
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.cyl(0.32, 0.32, 0.72, i % 2 ? 0xffffff : 0xd3243b, { x: (w / 2 + 0.9) * s, y: i * 0.72, f: 'gloss', n: 14 });
      for (const s of [-1, 1]) k.ball(0.55, 0xffc82e, { x: (w / 2 + 0.9) * s, y: 6.8, f: 'gloss' });
    });
    this.group.add(k.build(this.materials));
    const banner = this.mesh(new THREE.PlaneGeometry(w + 1.8, 1.4), this.material({ map: chequers(), side: THREE.DoubleSide, roughness: 0.7 }), { cast: true });
    banner.position.set(p.x, 5.8, p.z); banner.rotation.y = p.heading;
  }

  ribbon(use, lift, every) {
    const { track } = this, n = track.n, position = [], uv = [], normal = [], index = [];
    const across = 4;
    for (let i = 0; i <= n; i++) {
      const j = i % n;
      for (let c = 0; c <= across; c++) {
        const lat = (c / across - 0.5) * track.w[j];
        position.push(track.x[j] + track.nx[j] * lat, track.h[j] + lift, track.z[j] + track.nz[j] * lat);
        uv.push(c / across, (i * track.gap) / every / 2); normal.push(0, 1, 0);
      }
    }
    // Round the pattern to a whole number of repeats so there is no seam at the line.
    const repeats = Math.max(1, Math.round((n * track.gap) / every / 2)), stretch = repeats / ((n * track.gap) / every / 2);
    for (let i = 1; i < uv.length; i += 2) uv[i] *= stretch;
    for (let i = 0; i < n; i++) if (use(i)) for (let c = 0; c < across; c++) { const a = i * (across + 1) + c, b = a + across + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index);
    if (track.h.some(h => h > 0.03)) g.computeVertexNormals();
    return g;
  }

  // Ramps are solid down to the table; bridges and anything over a drop are thin.
  deckSides(use) {
    const { track } = this, n = track.n, position = [], index = [];
    const under = i => {
      const thin = Math.max(0, track.h[i] - 0.4);
      if (!track.onTable(track.x[i], track.z[i])) return track.h[i] - 0.4;
      for (let j = 0; j < n; j += 3) if (Math.abs(wrap(j - i + n / 2, n) - n / 2) > 20 && Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]) < 9) return thin;
      return 0;
    };
    const point = (i, side, y) => { position.push(track.x[i] + (track.nx[i] * track.w[i] * side) / 2, y, track.z[i] + (track.nz[i] * track.w[i] * side) / 2); return position.length / 3 - 1; };
    for (let i = 0; i < n; i++) {
      if (!use(i)) continue;
      const j = wrap(i + 1, n), a = under(i), b = under(j);
      for (const s of [-1, 1]) { const q = [point(i, s, track.h[i]), point(j, s, track.h[j]), point(i, s, a), point(j, s, b)]; index.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
      for (const [end, k, low] of [[!use(wrap(i - 1, n)), i, a], [!use(j) || track.open[j], j, b]]) if (end) { const q = [point(k, -1, track.h[k]), point(k, 1, track.h[k]), point(k, -1, low), point(k, 1, low)]; index.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
    return g;
  }

  // Little things lined up along both edges to show where the road goes: shoulder to shoulder
  // round the bends, spaced out on the straights. Cars send them flying; they creep back later.
  addMarkers() {
    const { track, look } = this, n = track.n, make = MARKERS[look.markers], places = [];
    const bend = i => { const a = wrap(i - 5, n), b = wrap(i + 5, n); return Math.abs(track.tx[a] * track.tz[b] - track.tz[a] * track.tx[b]) / (10 * track.gap); };
    for (const side of [-1, 1]) {
      let walked = 99, lastX = 0, lastZ = 0, count = 0;
      for (let i = 0; i < n; i++) {
        const high = track.h[i] > 0.05, lat = side * (track.w[i] / 2 + (high ? -0.35 : 0.6 + (make.out || 0))), x = track.x[i] + track.nx[i] * lat, z = track.z[i] + track.nz[i] * lat;
        walked += Math.hypot(x - lastX, z - lastZ); lastX = x; lastZ = z;
        if (walked < (bend(i) > 0.022 ? make.close : make.apart)) continue;
        if (track.open[i] || (track.h[i] > 0.03 && track.h[i] < 0.1) || (!high && !track.onTable(x, z))) continue;
        let clash = false;                             // skip any that would land on another stretch of road
        for (let j = 0; j < n && !clash; j += 2) if (Math.abs(wrap(j - i + n / 2, n) - n / 2) > 14 && Math.abs(track.h[j] - track.h[i]) < 1.4 && Math.hypot(track.x[j] - x, track.z[j] - z) < track.w[j] / 2 + 0.3) clash = true;
        if (clash) continue;
        places.push({ x, z, base: track.h[i], turn: Math.atan2(track.tx[i], track.tz[i]) + (make.askew || 0) * Math.sin(i * 7.3), kind: count++ % make.kinds }); walked = 0;
      }
    }
    for (let kind = 0; kind < make.kinds; kind++) {
      const k = new Kit(); make.build(k, kind);
      this.addSet(k, places.filter(p => p.kind === kind).map(p => ({ ...p, r: make.size, home: true })));
    }
  }

  // Spills: a wet, rounded edge, a few drips flung out around it and bubbles on top.
  addZones() {
    const k = new Kit(), random = seeded(this.track.n * 7);
    for (const zone of this.track.zones) {
      const colour = this.look.zones[zone.look], dry = zone.look === 'flour' || zone.look === 'talc', clear = zone.look === 'water', ring = 56, position = [0, 0.15, 0], index = [];
      const rows = [[0.8, 0.15], [0.9, 0.145], [0.96, 0.115], [0.99, 0.07], [1, 0.02]];
      for (const [size, y] of rows) for (let i = 0; i < ring; i++) {
        const a = (i / ring) * TAU, r = zoneWobble(zone, a) * size;
        position.push(Math.cos(a) * zone.rx * r, dry ? y * 0.6 : y, Math.sin(a) * zone.rz * r);
      }
      for (let i = 0; i < ring; i++) { const j = (i + 1) % ring; index.push(0, 1 + j, 1 + i); for (let r = 0; r < rows.length - 1; r++) { const a = 1 + r * ring + i, b = 1 + r * ring + j; index.push(a, b, a + ring, b, b + ring, a + ring); } }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals();
      const m = this.mesh(g, this.material({ color: colour, roughness: dry ? 0.95 : 0.07, envMapIntensity: dry ? 0.2 : 1, transparent: true, opacity: clear ? 0.5 : dry ? 0.86 : 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }, undefined, { grain: dry ? 0.3 : 0.04, bump: dry ? 0.06 : 0, rough: 0.05 }), { order: 2 });
      m.position.set(zone.x, 0, zone.z); m.rotation.y = -zone.rot;
      const around = (out, make) => { const a = random() * TAU, r = zoneWobble(zone, a) * out, x = Math.cos(a) * zone.rx * r, z = Math.sin(a) * zone.rz * r, c = Math.cos(zone.rot), s = Math.sin(zone.rot); make(zone.x + x * c - z * s, zone.z + x * s + z * c); };
      const f = dry ? 'matte' : clear ? 'glass' : 'gloss';
      for (let i = 0; i < 12; i++) around(1.05 + random() * 0.3, (x, z) => { if (this.track.onTable(x, z)) k.ball(0.09 + random() ** 2 * 0.36, colour, { x, y: 0.03, z, sy: 0.3, f, n: 12, m: 6 }); });
      if (!dry && zone.look !== 'marbles') for (let i = 0; i < 9; i++) around(0.55 + random() * 0.42, (x, z) => k.dome(0.08 + random() * 0.17, 0xffffff, { x, y: 0.13, z, f: 'glass' }));
      if (zone.look === 'marbles') k.scatter(16, 3, (x, z, i) => k.ball(0.34, [0x3f8fd2, 0xe2574c, 0x5fd06a, 0xf2c132][i % 4], { x: zone.x + x, y: 0.3, z: zone.z + z, f: 'gloss', n: 12, m: 9 }));
    }
    this.group.add(k.build(this.materials));
  }

  // ---- scenery

  addScenery() {
    const k = new Kit();
    for (const p of this.track.props) if (MODELS[p.type]) k.at(p.x, 0.02, p.z, p.rot, p.k, () => MODELS[p.type](k, p));
    this.group.add(k.build(this.materials));
    for (const h of this.track.hazards) if (h.look === 'train') this.addRails(h);
    if (!this.look.dark) return;
    // After dark, candles and lamps get a soft halo.
    const halo = this.material({ map: softSpot(), color: 0xffa94a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }, THREE.SpriteMaterial);
    for (const p of this.track.props) {
      const y = { candle: 6.8, minitree: 7, robot: 6.6 }[p.type];
      if (!y) continue;
      const s = new THREE.Sprite(halo); s.position.set(p.x, y * p.k, p.z); s.scale.setScalar(p.type === 'candle' ? 9 : 15); this.group.add(s);
      const pool = this.mesh(new THREE.CircleGeometry(10, 28).rotateX(-Math.PI / 2), this.poolMaterial ||= this.material({ map: softSpot(), color: 0xff9a3a, transparent: true, opacity: 0.33, blending: THREE.AdditiveBlending, depthWrite: false }, THREE.MeshBasicMaterial), { receive: false, order: 4 });
      pool.position.set(p.x, 0.2, p.z);
    }
  }

  addRails(hazard) {
    hazardAt(hazard, 0);                               // makes hazard.track
    const loop = hazard.track, k = new Kit();
    for (let i = 0; i < loop.n; i += 2) {
      const a = Math.atan2(loop.tx[i], loop.tz[i]);
      k.at(loop.x[i], 0.06, loop.z[i], a, 1, () => { if (i % 4 === 0) k.box(3.2, 0.1, 0.6, 0x9b6a3c, { r: 0.03 }); for (const s of [-1, 1]) k.box(0.22, 0.18, 2.1 * loop.gap, 0xc9ced4, { x: 1.15 * s, y: 0.05, r: 0.04, f: 'metal' }); });
    }
    this.group.add(k.build(this.materials));
  }

  // Big blurry furniture a long way down, to make you feel small.
  addRoom() {
    const { look } = this, room = look.room, k = new Kit(), far = backdrop(this.track.def.look, look);
    if (far) { this.own.push(far.material); this.group.add(far); }
    const paintFor = { christmas: 'christmas', kitchen: 'kitchen', bedroom: 'bedroom', bathroom: 'bathroom', tub: 'bathroom', bedroomfloor: 'bedroom' }[room];
    if (!paintFor || room === 'bathroom' || room === 'bedroomfloor') return;
    const floor = this.mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), this.material({ map: scaled(FLOOR[paintFor](), room === 'kitchen' ? 9 : 7), roughness: 0.7 }), { receive: false });
    floor.position.y = room === 'tub' ? -8 : FLOOR_Y;
    k.at(0, FLOOR_Y, 0, 0, 1, () => {
      if (room === 'christmas') {
        const chair = (x, z, turn) => k.at(x, 0, z, turn, 1, () => { k.box(34, 4, 32, 0xa3263a, { y: 18, r: 1.6 }); for (const a of [-1, 1]) { k.box(3.4, 62, 3.4, 0x4a2a18, { x: 15 * a, z: 15, r: 0.8 }); k.box(3.2, 18, 3.2, 0x4a2a18, { x: 15 * a, z: -14, r: 0.8 }); } for (const y of [34, 44, 54]) k.box(30, 5, 2.4, 0x5b3520, { y, z: 15, r: 0.9 }); });
        chair(-34, 68, 0); chair(6, 70, 0.1); chair(44, 68, -0.08); chair(-34, -68, Math.PI); chair(8, -70, Math.PI); chair(-96, 0, -Math.PI / 2); chair(98, 6, Math.PI / 2);
        k.at(-120, 0, -100, 0, 5.4, () => MODELS.minitree(k)); k.at(-92, 0, -84, 0.5, 4, () => MODELS.present(k, { hue: 0 })); k.at(-116, 0, -58, 0.2, 5, () => MODELS.present(k, { hue: 2 })); k.at(-140, 0, -66, 0.9, 4, () => MODELS.present(k, { hue: 1 }));
        k.box(90, 60, 14, 0x8a4a38, { x: 90, z: -130, r: 2 }); k.box(40, 34, 3, 0x1c1412, { x: 90, z: -122, r: 1 }); for (const [x, s, c] of [[82, 1, 0xff7a1f], [98, 0.85, 0xff8a2a], [90, 1.15, 0xffa433], [89, 0.6, 0xffe08a]]) k.spin([[0, 0], [5, 2], [6.4, 7], [4, 14], [1.6, 20], [0, 25]].map(([r, y]) => [r * s, y * s]), c, { x, y: 1, z: -119 + s, f: 'glow', n: 14 });
      } else if (room === 'kitchen') {
        const stool = (x, z, c) => { k.cyl(15, 15, 4, c, { x, y: 22, z }); for (let i = 0; i < 4; i++) k.cyl(1.4, 1.6, 22, 0xb98149, { x: x + Math.cos(i * 1.571 + 0.78) * 10, z: z + Math.sin(i * 1.571 + 0.78) * 10 }); };
        if (this.track.def.look === 'breakfast') { stool(-50, 66, 0x2f7f8c); stool(10, 72, 0xd2513b); stool(64, 58, 0xf0b83a); stool(-90, -20, 0x5b8a3a); stool(96, -20, 0x2f7f8c); stool(0, -78, 0xf0b83a); }
        else { k.box(94, 36, 40, 0x4f7a78, { x: -20, z: -24, r: 0.6 }); k.box(38, 36, 88, 0x4f7a78, { x: 47, z: 0, r: 0.6 }); for (let i = 0; i < 4; i++) k.box(20, 30, 1, 0x5d8c89, { x: -54 + i * 22, y: 3, z: -3.6, r: 0.4 }); for (let i = 0; i < 4; i++) k.ball(1.2, 0xe0b04a, { x: -47 + i * 22, y: 28, z: -2.6, f: 'metal' }); k.box(26, 34, 1, 0x26282e, { x: 47, y: 1, z: 44.4, r: 0.5, f: 'gloss' }); stool(-20, 40, 0xd2513b); k.box(150, 70, 3, 0xe9e2d2, { x: 0, y: 40, z: -48, r: 0.3 }); for (let x = -7; x < 8; x++) for (let y = 0; y < 5; y++) k.box(8.6, 8.6, 0.6, (x + y) % 3 ? 0xf7f2e6 : 0xbfd9cf, { x: x * 9.2, y: 41 + y * 9.2, z: -46.4, r: 0.25, f: 'gloss' }); }
        k.box(60, 110, 50, 0xe8ecef, { x: -140, z: -60, r: 4, f: 'gloss' });
      } else if (room === 'bedroom') {
        k.box(120, 16, 90, 0x5b7fb5, { x: 0, y: 10, z: 120, r: 6 }); k.box(50, 8, 26, 0xf4f1ea, { x: -26, y: 24, z: 134, r: 3.6 }); k.cyl(18, 16, 5, 0x2fa39a, { x: -10, y: 24, z: -72 }); k.cyl(2, 2, 24, 0xc9ced4, { x: -10, z: -72, f: 'metal' }); k.box(34, 40, 4, 0x2fa39a, { x: -10, y: 34, z: -90, r: 2 });
        k.box(94, 7, 84, 0x7a4a2e, { x: -18.5, y: 29, r: 0.5 }); for (const x of [-60, 24]) for (const z of [-36, 36]) k.box(5, 30, 5, 0x5b3520, { x, z, r: 0.6 }); k.box(27, 36, 70, 0xe6e0d4, { x: 55, r: 0.6 }); for (const y of [4, 15, 26]) { k.box(23, 9, 1, 0xf4efe4, { x: 55, y, z: 35.6, r: 0.4 }); k.ball(1, 0xe0b04a, { x: 55, y: y + 4.5, z: 36.6, f: 'metal' }); }
        k.at(-110, 0, 10, 0.7, 3.4, () => MODELS.teddy(k)); k.at(110, 0, 60, 0.4, 4, () => MODELS.ball(k));
      } else if (room === 'tub') { k.at(110, 32, -20, 0, 3, () => MODELS.towels(k)); k.at(-104, 32, -30, 0.6, 2.2, () => MODELS.basket(k)); }
    });
    if (Object.values(k.parts).some(p => p.length)) this.group.add(k.build(this.materials, { shadows: false }));
  }

  // ---- things that move or can be picked up

  addBoosts() {
    this.chevronMap = chevrons().clone(); this.chevronMap.needsUpdate = true;
    const mat = this.material({ map: this.chevronMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }, THREE.MeshBasicMaterial);
    for (const b of this.track.boosts) {
      const m = this.mesh(new THREE.PlaneGeometry(b.half * 2, b.long).rotateX(-Math.PI / 2), mat, { receive: false, order: 3 });
      const i = b.i; m.position.set(b.x, this.track.h[i] + 0.09, b.z); m.rotation.set(0, b.rot + Math.PI, 0);
      if (this.track.slope[i]) { m.rotation.order = 'YXZ'; m.rotation.x = Math.atan(this.track.slope[i]); }
    }
  }

  addPickups() {
    this.pickups = this.track.pickups.map((p, i) => {
      const k = new Kit(), c = [0xff4f6d, 0x35b7ff, 0xffc22e][i % 3];
      k.box(1.15, 1.15, 1.15, c, { y: -0.58, r: 0.2, f: 'gloss' });
      for (const [rx, ry] of [[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2], [-Math.PI / 2, 0]]) k.at(0, 0, 0, ry, 1, () => { k.hoop(0.2, 0.075, 0xffffff, { y: rx ? 0.6 : 0.12, z: rx ? 0 : 0.6, rx, arc: Math.PI * 1.35, rz: -0.75, m: 6, n: 12 }); if (!rx) { k.box(0.13, 0.17, 0.12, 0xffffff, { x: 0.02, y: -0.18, z: 0.6, r: 0.03 }); k.ball(0.09, 0xffffff, { x: 0.02, y: -0.33, z: 0.6, n: 8, m: 6 }); } });
      const g = k.build(this.materials); g.position.set(p.x, p.y + 1.2, p.z);
      this.group.add(g);
      return g;
    });
  }

  addHazards() {
    this.hazards = this.track.hazards.map(h => {
      const parts = [], group = new THREE.Group();
      const piece = make => { const k = new Kit(); make(k); const g = k.build(this.materials); group.add(g); parts.push(g); return g; };
      if (h.look === 'train') { piece(trainEngine); for (let i = 1; i < h.cars; i++) piece(k => trainTruck(k, i)); }
      if (h.look === 'sproutroll') piece(k => sprout(k, 0, 0, 0, 1.7));
      if (h.look === 'eggroll') piece(k => k.ball(1.6, 0xf0dcc4, { f: 'gloss', sx: 1.15 }));
      if (h.look === 'baubleroll') piece(k => { k.pic('bauble', new THREE.SphereGeometry(1.5, 32, 22)); k.cyl(0.34, 0.34, 0.4, 0xe0b04a, { y: 1.42, f: 'metal', n: 14 }); });
      if (h.look === 'ballroll') piece(k => k.pic('beachball', new THREE.SphereGeometry(1.4, 30, 20)));
      if (h.look === 'duck') piece(k => k.at(0, 0, 0, Math.PI / 2, 0.85, () => duck(k)));
      if (h.look === 'rollingpin') piece(k => { k.pill(1.4, 5, 0xd9a464, { rx: Math.PI / 2, f: 'gloss' }); for (const s of [-1, 1]) k.pill(0.55, 1.2, 0xc8462e, { rx: Math.PI / 2, z: 4.5 * s, f: 'gloss' }); k.box(0.3, 0.1, 5, 0xb98149, { y: 1.34 }); });
      if (h.look === 'pencilroll') piece(k => { k.add(new THREE.CylinderGeometry(0.6, 0.6, 7, 6).rotateX(Math.PI / 2), 0xe23d3d, { f: 'gloss' }); k.add(new THREE.ConeGeometry(0.6, 1.5, 6).rotateX(Math.PI / 2), 0xf0d2a4, { z: 4.25 }); k.add(new THREE.ConeGeometry(0.22, 0.55, 6).rotateX(Math.PI / 2), 0xe23d3d, { z: 4.75 }); });
      if (h.look === 'looroll') piece(k => { k.at(0, 0, 0, 0, 0.95, () => { const inner = new Kit(); looRoll(inner); for (const f of Object.keys(inner.parts)) for (const { geometry, colour } of inner.parts[f]) k.add(geometry.translate(0, -2.3, 0).rotateZ(Math.PI / 2), colour, { f }); }); });
      if (h.look === 'flame') { piece(k => { for (let i = 0; i < 12; i++) { const a = i * 0.524; k.add(new THREE.ConeGeometry(0.42, 1.9, 7).translate(0, 0.95, 0), 0x4a9bff, { x: Math.cos(a) * 2.1, z: Math.sin(a) * 2.1, f: 'glow' }); k.add(new THREE.ConeGeometry(0.22, 1.2, 6).translate(0, 0.6, 0), 0xffb03a, { x: Math.cos(a) * 1.5, z: Math.sin(a) * 1.5, f: 'glow' }); } }); piece(k => { for (const r of [2.6, 1.9, 1.2]) k.ring(r, 0.13, 0xff5a1f, { y: 0.16, f: 'glow', m: 5, n: 30 }); }); }
      if (h.look === 'drip') { piece(k => k.ball(0.7, 0x9fdcf5, { sy: 1.35, f: 'gloss' })); piece(k => { k.ring(1.6, 0.12, 0xd8f3fb, { y: 0.1, f: 'gloss', n: 30 }); k.ring(2.4, 0.08, 0xd8f3fb, { y: 0.08, f: 'gloss', n: 30 }); }); }
      this.group.add(group);
      return { h, group, parts };
    });
  }

  moveHazards(time) {
    for (const { h, parts } of this.hazards) {
      const now = hazardAt(h, time);
      if (h.kind === 'mover') parts.forEach((g, i) => { const p = pointOnLoop(h.track, now.travelled - i * h.spacing); g.position.set(p.x, 0.15, p.z); g.rotation.y = p.rot; });
      else if (h.kind === 'slide') {
        const g = parts[0], along = Math.atan2(h.x2 - h.x, h.z2 - h.z);
        if (h.look === 'duck') { g.position.set(now.x, Math.sin(time * 3) * 0.12, now.z); g.rotation.set(0, Math.sin(time * 0.9) * 0.4, Math.sin(time * 5) * 0.1); }
        else if (h.look === 'rollingpin' || h.look === 'pencilroll') { const r = h.look === 'pencilroll' ? 0.6 : 1.45; g.position.set(now.x, r, now.z); g.rotation.set(0, h.rot, -now.roll / r, 'YXZ'); }
        else { const r = h.r || 2.55; g.position.set(now.x, r, now.z); g.rotation.set(now.roll / r, along, 0, 'YXZ'); if (h.look === 'looroll') g.rotation.set(now.roll / r, 0, 0); }
      } else if (h.look === 'flame') {
        const [fire, rings] = parts, near = now.warn;
        fire.visible = now.on; rings.visible = now.on || near;
        fire.position.set(h.x, 0.15, h.z); rings.position.set(h.x, 0.02, h.z);
        const wide = h.r / 2.7; rings.scale.set(wide, 1, wide); fire.scale.set(wide, 0.75 + Math.sin(time * 31) * 0.14 + Math.sin(time * 47) * 0.1, wide); fire.rotation.y = time * 0.7;
      } else if (h.look === 'drip') {
        const [drop, splash] = parts, fall = (now.phase - h.share) / (1 - h.share);       // hangs, then falls in time for the splash
        drop.visible = !now.on; const f = Math.max(0, (fall - 0.7) / 0.3);
        drop.position.set(h.x, 16 - f * f * 15.5, h.z); drop.scale.setScalar(Math.min(1, 0.3 + fall));
        splash.visible = now.on || fall > 0.5; splash.position.set(h.x, 0.1, h.z); splash.scale.setScalar(now.on ? 0.5 + (now.phase / h.share) * 0.6 : 0.4 + 0.1 * Math.sin(time * 9));
      }
    }
  }

  // Sprouts, peas, marbles and so on. These are only for show: each phone knocks its own about.
  addLoose() {
    const { kind, count } = this.track.def.loose, { track } = this, random = seeded(track.n * 31), k = new Kit();
    const size = { sprout: 0.62, chocolate: 0.55, pea: 0.42, hoop: 0.5, bubble: 0.6, cottonball: 0.62, paperclip: 0.3, marble: 0.5, brick: 0.36, cone: 0.65 }[kind];
    ({
      sprout: () => sprout(k, 0, 0, 0, 0.62), chocolate: () => { k.ball(0.55, 0x5b3018, { f: 'gloss', n: 12 }); k.ball(0.46, 0xfff6e2, { y: 0.15, f: 'gloss', n: 10, m: 8 }); }, pea: () => k.ball(0.42, 0x7ac143, { f: 'gloss', n: 12, m: 9 }),
      hoop: () => k.ring(0.42, 0.19, 0xe0a24a, { m: 7, n: 14 }), bubble: () => { k.ball(0.6, 0xe6f7fd, { f: 'glass', n: 14, m: 10 }); k.ball(0.12, 0xffffff, { x: 0.25, y: 0.35, z: 0.2, f: 'glow', n: 6, m: 5 }); }, cottonball: () => { k.ball(0.55, 0xffffff, { n: 9, m: 7 }); k.ball(0.45, 0xf4f8fa, { x: 0.25, y: 0.1, n: 8, m: 6 }); },
      brick: () => MARKERS.brick.build(k, 0), cone: () => MARKERS.cone.build(k),
      paperclip: () => { for (const [w, d, z] of [[0.7, 1.7, 0], [0.42, 1.2, 0.12]]) { for (const s of [-1, 1]) k.box(0.1, 0.1, d, 0x3f8fd2, { x: (w / 2) * s, z, r: 0.03, f: 'metal' }); for (const s of [-1, 1]) k.box(w, 0.1, 0.1, 0x3f8fd2, { z: z + (d / 2) * s, r: 0.03, f: 'metal' }); } }, marble: () => { k.ball(0.5, 0x3f8fd2, { f: 'gloss', n: 16, m: 12 }); k.ball(0.44, 0xf2c132, { x: 0.1, sx: 0.6, f: 'gloss' }); },
    })[kind]();
    const items = [];
    for (let i = 0, tries = 0; i < count && tries < 900; tries++) {
      const j = Math.floor(random() * track.n), lat = (random() * 2 - 1) * (track.w[j] / 2 + 2.6);
      const x = track.x[j] + track.nx[j] * lat, z = track.z[j] + track.nz[j] * lat;
      if (track.h[j] > 0.02 || track.open[j] || !track.onTable(x, z) || track.colliders.some(c => Math.hypot(c.x - x, c.z - z) < (c.r || Math.max(c.hw, c.hd)) + 0.8)) continue;
      items.push({ x, z, base: 0, r: size, turn: random() * 6 }); i++;
    }
    this.addSet(k, items);
  }

  // Many copies of one small model that cars can knock about.
  addSet(kit, items) {
    if (!items.length) return;
    const built = kit.build(this.materials), set = { items, meshes: [] };
    for (const o of items) Object.assign(o, { y: o.base + o.r, vx: 0, vy: 0, vz: 0, roll: 0, dir: null, still: true, away: 0, from: { x: o.x, z: o.z } });
    set.meshes = built.children.map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, items.length); im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.frustumCulled = false; this.group.add(im); return im; });
    this.sets.push(set); this.loose.push(...items); this.placeLoose(true, set);
  }

  knockLoose(cars, dt, onKnock) {
    for (const o of this.loose) {
      for (const car of cars) {
        if (car.out || car.fallen || Math.abs(car.y - o.y) > 1.6) continue;
        const dx = o.x - car.x, dz = o.z - car.z, reach = o.r + 0.85, d = Math.hypot(dx, dz);
        if (d > reach) continue;
        const nx = dx / (d || 1), nz = dz / (d || 1), into = car.vx * nx + car.vz * nz - (o.vx * nx + o.vz * nz);
        o.x = car.x + nx * reach; o.z = car.z + nz * reach;
        if (into > 0) { o.vx += nx * into * 1.25; o.vz += nz * into * 1.25; o.vy = Math.min(9, into * 0.36); o.still = false; if (into > 5) onKnock?.(o, car); }
      }
      if (o.still && o.away > 0) {                     // edge markers go home when nobody is near
        o.away -= dt;
        if (o.away <= 0) { if (cars.some(c => Math.hypot(c.x - o.from.x, c.z - o.from.z) < 7)) o.away = 1; else { Object.assign(o, { x: o.from.x, z: o.from.z, y: o.base + o.r, roll: 0, dir: null, away: 0, moved: true }); } }
      }
      if (o.still) continue;
      o.vy -= 40 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const ground = o.base && Math.hypot(o.x - o.from.x, o.z - o.from.z) < 1.5 ? o.base : o.y > -1 && this.track.onTable(o.x, o.z) ? 0 : -Infinity;
      if (o.y < ground + o.r) { o.y = ground + o.r; o.vy = o.vy < -3 ? -o.vy * 0.45 : 0; const f = Math.exp(-1.7 * dt); o.vx *= f; o.vz *= f; }
      for (const c of this.track.colliders) if (c.r && Math.hypot(c.x - o.x, c.z - o.z) < c.r + o.r) { const a = Math.atan2(o.z - c.z, o.x - c.x), out = o.vx * Math.cos(a) + o.vz * Math.sin(a); o.x = c.x + Math.cos(a) * (c.r + o.r); o.z = c.z + Math.sin(a) * (c.r + o.r); if (out < 0) { o.vx -= 1.6 * out * Math.cos(a); o.vz -= 1.6 * out * Math.sin(a); } }
      const speed = Math.hypot(o.vx, o.vz); o.roll += (speed / o.r) * dt; if (speed > 0.3) o.dir = Math.atan2(o.vx, o.vz);
      if ((speed < 0.12 && o.vy === 0) || o.y < -60) { o.still = true; o.vx = o.vz = 0; if (o.home) o.away = 5; }
      o.moved = true;
    }
    for (const set of this.sets) this.placeLoose(false, set);
  }

  placeLoose(all, set) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
    let changed = false;
    set.items.forEach((o, i) => {
      if (!all && !o.moved) return;
      o.moved = false; changed = true;
      m.compose(at.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.roll, o.dir ?? o.turn, 0, 'YXZ')), one);
      for (const im of set.meshes) im.setMatrixAt(i, m);
    });
    if (changed) for (const im of set.meshes) im.instanceMatrix.needsUpdate = true;
  }

  update(time, dt, race) {
    this.chevronMap.offset.y = -(time * 1.6) % 1;
    this.pickups.forEach((g, i) => {
      g.visible = Boolean(race?.items) && race.taken[i] <= race.time;
      if (g.visible) { g.rotation.y = time * 1.6 + i; g.position.y = this.track.pickups[i].y + 1.15 + Math.sin(time * 2.4 + i) * 0.16; }
    });
    this.moveHazards(race ? race.time : time);
  }

  dispose() {
    this.group.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.own.forEach(m => m.dispose()); this.chevronMap.dispose();
  }
}

// The same outline with points spaced evenly along it, always the same way round.
function evenly(loop, step) {
  let area = 0;
  loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const points = area > 0 ? loop : [...loop].reverse(), out = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return out;
}

const halo = () => drawn('halo', 128, 128, (g, w, h) => { const s = g.createRadialGradient(64, 64, 0, 64, 64, 64); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.4, 'rgba(255,255,255,.42)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
function scaled(texture, times) { texture.repeat.set(times, times); return texture; }
