// A little modelling kit. Scenery is built from simple shapes, each given a colour and
// a finish, then melted down into one mesh per finish so a whole room is only a few draws.
import * as THREE from '../../vendor/three.min.js';

const up = new THREE.Vector3(0, 1, 0);
export const FINISHES = ['matte', 'gloss', 'metal', 'paint', 'glass', 'glow'];

// How worn, rough and grubby each finish is: see realism.js.
export const WEAR = {
  matte: { grain: 0.17, bump: 0.016, rough: 0.12, foot: 0.45, scale: 1.1 }, gloss: { grain: 0.06, bump: 0.0015, rough: 0.12, foot: 0.42, scale: 0.7 },
  metal: { grain: 0.05, bump: 0, rough: 0.2, foot: 0.3, scale: 1 }, paint: { grain: 0.03, bump: 0, rough: 0.06, foot: 0.25, scale: 2 },
};

export function makeMaterials() {
  const standard = extra => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.5, ...extra });
  return {
    matte: standard({}),
    gloss: standard({ roughness: 0.28, envMapIntensity: 0.9 }),
    metal: standard({ roughness: 0.24, metalness: 0.9, envMapIntensity: 1.25 }),
    // Car paint: colour underneath, a hard clear lacquer on top.
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.7 }),
    glass: standard({ roughness: 0.05, transparent: true, opacity: 0.17, envMapIntensity: 2.6, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.2, 2.2, 2.2) }),
  };
}

export class Kit {
  constructor() {
    this.pics = new Map();                // shapes with a painted picture on them, by picture name
    this.parts = Object.fromEntries(FINISHES.map(f => [f, []]));
    this.matrix = new THREE.Matrix4();
    this.T = THREE;                      // so models can reach the less common shapes
  }

  // Everything built inside `make` is moved, turned and scaled together.
  at(x, y, z, turn, scale, make) {
    const before = this.matrix.clone();
    this.matrix.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, turn),
      typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale)));
    make(this);
    this.matrix = before;
    return this;
  }

  // options: x y z position, rx ry rz turn, sx sy sz stretch, f finish
  add(geometry, colour, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, f = 'matte' } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    geometry.applyMatrix4(m.premultiply(this.matrix));
    this.parts[f].push({ geometry, colour: new THREE.Color(colour) });
    return this;
  }

  // A shape wearing one of the pictures in art.js. `tint` colours the whole thing.
  pic(name, geometry, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, tint = 0xffffff } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    geometry.applyMatrix4(m.premultiply(this.matrix));
    if (!this.pics.has(name)) this.pics.set(name, []);
    this.pics.get(name).push({ geometry, colour: new THREE.Color(tint) });
    return this;
  }

  // Shapes that stand on things have their base at y rather than their middle.
  box(w, h, d, colour, o = {}) {
    const round = Math.min(o.r ?? 0.18, w / 2.2, h / 2.2, d / 2.2);
    if (round < 0.055) return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), colour, o);        // too fine an edge to see
    const shape = roundedShape(w - round * 2, d - round * 2, round * 1.4);
    const g = new THREE.ExtrudeGeometry(shape, { depth: h - round * 2, bevelSize: round, bevelThickness: round, bevelSegments: 2, curveSegments: 3 });
    g.rotateX(-Math.PI / 2).translate(0, round, 0);
    return this.add(g, colour, o);
  }
  cyl(top, bottom, h, colour, o = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, h, o.n || 24).translate(0, h / 2, 0), colour, o); }
  ball(r, colour, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 18, o.m || 12), colour, o); }
  dome(r, colour, o = {}) { return this.add(new THREE.SphereGeometry(r, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2), colour, o); }
  ring(r, tube, colour, o = {}) { return this.add(new THREE.TorusGeometry(r, tube, o.m || 8, o.n || 24, o.arc || Math.PI * 2).rotateX(Math.PI / 2), colour, o); }
  hoop(r, tube, colour, o = {}) { return this.add(new THREE.TorusGeometry(r, tube, o.m || 8, o.n || 24, o.arc || Math.PI * 2), colour, o); }
  pill(r, length, colour, o = {}) { return this.add(new THREE.CapsuleGeometry(r, length, 5, 12), colour, o); }
  // Spun like a pot on a wheel: points are [radius, height].
  spin(points, colour, o = {}) { return this.add(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), o.n || 28), colour, o); }
  // A flat outline [x, z] given a thickness, lying down.
  slab(points, h, colour, o = {}) {
    const shape = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], -p[1]))), b = Math.min(o.r ?? 0.1, h / 2.2);
    const g = new THREE.ExtrudeGeometry(shape, { depth: h - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2).translate(0, b, 0);
    return this.add(g, colour, o);
  }
  // A side view [z, y] pushed out to a width: how the cars are made.
  side(points, width, colour, o = {}) {
    const shape = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1]))), b = o.r ?? 0.09;
    const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, width - b * 2), bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -(width - b * 2) / 2).rotateY(-Math.PI / 2);
    return this.add(g, colour, o);
  }
  tube(points, r, colour, o = {}) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(path, o.n || 20, r, o.m || 8), colour, o);
  }
  // Loose scatter of small things inside a circle, always the same way round.
  scatter(count, radius, make, seed = 1) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + seed, r = radius * Math.sqrt((i + 0.5) / count);
      make(Math.cos(a) * r, Math.sin(a) * r, i, a);
    }
    return this;
  }

  build(materials, { shadows = true } = {}) {
    const group = new THREE.Group();
    for (const finish of FINISHES) {
      if (!this.parts[finish].length) continue;
      const mesh = new THREE.Mesh(melt(this.parts[finish]), materials[finish]);
      mesh.castShadow = shadows && finish !== 'glass' && finish !== 'glow';
      mesh.receiveShadow = shadows && finish !== 'glow';
      if (finish === 'glass') mesh.renderOrder = 3;
      group.add(mesh);
    }
    for (const [name, parts] of this.pics) {
      const mesh = new THREE.Mesh(melt(parts, true), materials.art(name));
      mesh.castShadow = mesh.receiveShadow = shadows; group.add(mesh);
    }
    return group;
  }
}

function melt(parts, pictures = false) {
  let vertices = 0, indices = 0;
  for (const { geometry: g } of parts) { vertices += g.attributes.position.count; indices += g.index ? g.index.count : g.attributes.position.count; }
  const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), colour = new Float32Array(vertices * 3);
  const index = new Uint32Array(indices), uv = pictures ? new Float32Array(vertices * 2) : null;
  let v = 0, n = 0;
  for (const { geometry: g, colour: c } of parts) {
    position.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
    const count = g.attributes.position.count;
    for (let i = 0; i < count; i++) colour.set([c.r, c.g, c.b], (v + i) * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) index[n++] = g.index.array[i] + v;
    else for (let i = 0; i < count; i++) index[n++] = v + i;
    v += count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere();
  return out;
}

function roundedShape(w, d, r) {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  r = Math.min(r, x * 0.98, y * 0.98);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
export { THREE };
