// The six cars, each cut from its own side view so the outline is right from any angle.
// Cars point along +z, stand on y = 0 and are about two units long.
import { Kit, THREE } from './kit.js';

const TYRE = 0x1c1c20, CHROME = 0xd9dde2, GLASS = 0x26323f, LAMP = 0xfff2c4, TAIL = 0xd11f2f;

const shade = (hex, by) => new THREE.Color(hex).offsetHSL(0, 0, by).getHex();

function wheel(r, width, hub) {
  const k = new Kit();
  k.add(new THREE.CylinderGeometry(r, r, width, 18).rotateZ(Math.PI / 2), TYRE);
  k.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, width + 0.03, 14).rotateZ(Math.PI / 2), hub, { f: 'metal' });
  for (let i = 0; i < 5; i++) k.add(new THREE.BoxGeometry(width + 0.05, r * 0.9, r * 0.14), shade(hub, -0.12), { rx: (i * Math.PI) / 5, f: 'metal' });
  return k;
}
const lamps = (k, z, y, x, r = 0.11, colour = LAMP) => { for (const s of [-1, 1]) k.ball(r, colour, { x: x * s, y, z, sz: 0.6, f: 'glow', n: 10, m: 8 }); };

const BODIES = {
  // A round little hatchback with a pale roof.
  pip(k, c) {
    k.side([[-0.92, 0.2], [0.95, 0.2], [0.98, 0.42], [0.86, 0.56], [0.45, 0.62], [-0.9, 0.66]], 1.12, c, { f: 'gloss', r: 0.12 });
    k.side([[-0.86, 0.62], [0.5, 0.6], [0.2, 0.98], [-0.72, 1.0]], 0.96, GLASS, { f: 'gloss', r: 0.08 });
    k.side([[-0.78, 0.97], [0.22, 0.95], [0.12, 1.06], [-0.7, 1.08]], 0.98, 0xf6efe0, { f: 'gloss', r: 0.05 });
    k.box(1.16, 0.12, 0.14, CHROME, { y: 0.24, z: 0.98, f: 'metal', r: 0.04 }); k.box(1.16, 0.12, 0.14, CHROME, { y: 0.24, z: -0.96, f: 'metal', r: 0.04 });
    lamps(k, 1.03, 0.47, 0.36, 0.15); lamps(k, -0.96, 0.5, 0.42, 0.08, TAIL);
    return { wheels: [0.27, 0.24, 0.55, 0.62], hub: 0xf6efe0 };
  },
  // A cigar-shaped racer: open wheels, big wing.
  dart(k, c) {
    k.side([[-0.95, 0.18], [1.15, 0.18], [1.2, 0.3], [0.4, 0.46], [0.1, 0.52], [-0.5, 0.62], [-0.95, 0.5]], 0.58, c, { f: 'gloss', r: 0.12 });
    k.side([[-0.5, 0.18], [0.42, 0.18], [0.34, 0.4], [-0.5, 0.44]], 0.98, shade(c, -0.08), { f: 'gloss', r: 0.09 });
    k.ball(0.23, 0xf4f1ea, { y: 0.66, z: -0.12, f: 'gloss' }); k.box(0.3, 0.09, 0.16, GLASS, { y: 0.64, z: 0.03, f: 'gloss' });
    k.box(1.2, 0.07, 0.34, shade(c, -0.12), { y: 0.78, z: -0.98, f: 'gloss', r: 0.03 }); k.box(0.07, 0.36, 0.2, CHROME, { y: 0.44, z: -0.96, x: 0.34, f: 'metal', r: 0.02 }); k.box(0.07, 0.36, 0.2, CHROME, { y: 0.44, z: -0.96, x: -0.34, f: 'metal', r: 0.02 });
    k.box(1.24, 0.06, 0.26, shade(c, -0.12), { y: 0.15, z: 1.14, f: 'gloss', r: 0.03 });
    k.box(0.16, 0.02, 1.0, 0xf4f1ea, { y: 0.45, z: 0.66, rx: 0.15, r: 0.01, f: 'gloss' });
    lamps(k, -1.0, 0.42, 0.14, 0.07, TAIL);
    return { wheels: [0.29, 0.3, 0.6, 0.72], hub: 0xe8c34a };
  },
  // A beach buggy: all wheels and roll cage.
  nipper(k, c) {
    k.side([[-0.78, 0.26], [0.86, 0.26], [0.95, 0.42], [0.5, 0.6], [0.2, 0.52], [-0.45, 0.52], [-0.8, 0.66]], 0.78, c, { f: 'gloss', r: 0.12 });
    for (const s of [-1, 1]) k.tube([[0.36 * s, 0.55, -0.72], [0.36 * s, 1.06, -0.5], [0.36 * s, 1.08, 0.0], [0.36 * s, 0.6, 0.42]], 0.05, CHROME, { f: 'metal', n: 14, m: 6 });
    for (const z of [-0.5, 0]) k.box(0.76, 0.07, 0.07, CHROME, { y: 1.03, z, f: 'metal', r: 0.02 });
    k.box(0.56, 0.34, 0.12, 0x33333a, { y: 0.5, z: -0.38 }); k.ball(0.2, 0xf4f1ea, { y: 0.84, z: -0.16, f: 'gloss' }); k.box(0.26, 0.08, 0.12, GLASS, { y: 0.82, z: -0.02, f: 'gloss' });
    k.cyl(0.13, 0.13, 0.5, 0x3a3a42, { y: 0.62, z: -0.78, x: -0.25, rz: -Math.PI / 2, f: 'metal' });
    lamps(k, 0.72, 0.72, 0.26, 0.14); lamps(k, -0.86, 0.55, 0.3, 0.07, TAIL);
    return { wheels: [0.35, 0.34, 0.56, 0.62], hub: 0xffffff };
  },
  // A bluff delivery van.
  brick(k, c) {
    k.side([[-1.05, 0.2], [1.02, 0.2], [1.04, 0.5], [0.86, 0.62], [0.62, 1.12], [-1.02, 1.18]], 1.18, c, { f: 'gloss', r: 0.1 });
    k.side([[0.5, 0.66], [0.94, 0.62], [0.68, 1.08], [0.5, 1.08]], 1.02, GLASS, { f: 'gloss', r: 0.04, z: 0.04 });
    for (const s of [-1, 1]) { k.box(0.04, 0.3, 0.42, GLASS, { x: 0.6 * s, y: 0.72, z: 0.36, f: 'gloss', r: 0.015 }); k.box(0.05, 0.44, 0.95, 0xf6efe0, { x: 0.6 * s, y: 0.52, z: -0.5, f: 'gloss', r: 0.015 }); k.ball(0.15, c, { x: 0.63 * s, y: 0.74, z: -0.5, sx: 0.2 }); }
    k.box(1.22, 0.16, 0.12, 0x33333a, { y: 0.2, z: 1.06, r: 0.04 }); k.box(1.0, 0.09, 0.9, CHROME, { y: 1.27, z: -0.4, f: 'metal', r: 0.03 });
    lamps(k, 1.13, 0.46, 0.4, 0.14); lamps(k, -1.1, 0.5, 0.48, 0.09, TAIL);
    return { wheels: [0.28, 0.26, 0.6, 0.68], hub: CHROME };
  },
  // A 1930s-style roadster with sweeping wings.
  duchess(k, c) {
    k.side([[-1.0, 0.24], [0.98, 0.24], [1.0, 0.62], [0.2, 0.68], [0.08, 0.56], [-0.42, 0.56], [-0.6, 0.72], [-1.05, 0.5]], 0.68, c, { f: 'gloss', r: 0.12 });
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.36, 0.14, 8, 14, Math.PI).rotateY(Math.PI / 2), shade(c, -0.09), { x: 0.5 * s, y: 0.26, z: 0.66, f: 'gloss' });
      k.add(new THREE.TorusGeometry(0.36, 0.14, 8, 14, Math.PI).rotateY(Math.PI / 2), shade(c, -0.09), { x: 0.5 * s, y: 0.26, z: -0.66, f: 'gloss' });
      k.box(0.24, 0.06, 0.72, shade(c, -0.09), { x: 0.5 * s, y: 0.22, f: 'gloss', r: 0.02 });
    }
    k.box(0.56, 0.5, 0.1, CHROME, { y: 0.28, z: 1.06, f: 'metal', r: 0.05 }); k.box(0.62, 0.24, 0.04, 0xbfd6e6, { y: 0.66, z: 0.2, rx: -0.3, f: 'glass', r: 0.01 });
    k.box(0.54, 0.16, 0.44, 0x7a4326, { y: 0.55, z: -0.2 }); k.ball(0.19, 0x8a5a33, { y: 0.86, z: -0.14 }); k.box(0.24, 0.08, 0.1, GLASS, { y: 0.84, z: 0.0, f: 'gloss' });
    k.cyl(0.26, 0.26, 0.12, TYRE, { y: 0.5, z: -1.04, rx: -Math.PI / 2 - 0.3 }); lamps(k, 0.98, 0.66, 0.36, 0.15); lamps(k, -1.05, 0.36, 0.3, 0.07, TAIL);
    return { wheels: [0.29, 0.18, 0.55, 0.66], hub: CHROME };
  },
  // A tall, square farm 4x4 with a spare wheel and a rack.
  mudlark(k, c) {
    k.side([[-0.95, 0.34], [0.98, 0.34], [1.0, 0.7], [0.34, 0.74], [-0.96, 0.74]], 1.1, c, { f: 'gloss', r: 0.06 });
    k.side([[-0.9, 0.72], [0.34, 0.72], [0.22, 1.14], [-0.9, 1.14]], 1.0, GLASS, { f: 'gloss', r: 0.04 });
    k.box(1.08, 0.1, 1.22, 0xf0ead8, { y: 1.14, z: -0.34, f: 'gloss', r: 0.04 });
    for (const s of [-1, 1]) for (const z of [-0.88, -0.32, 0.24]) k.box(0.07, 0.44, 0.08, c, { x: 0.52 * s, y: 0.72, z, f: 'gloss', r: 0.02 });
    k.cyl(0.29, 0.29, 0.18, TYRE, { y: 0.72, z: -1.02, rx: -Math.PI / 2 }); k.box(1.18, 0.14, 0.16, 0x33333a, { y: 0.32, z: 1.04, r: 0.04 }); k.box(0.5, 0.2, 0.05, 0x33333a, { y: 0.46, z: 1.04, r: 0.02 });
    lamps(k, 1.04, 0.58, 0.4, 0.12); lamps(k, -1.0, 0.56, 0.48, 0.07, TAIL);
    return { wheels: [0.35, 0.3, 0.55, 0.62], hub: 0xf0ead8 };
  },
};


// Returns a group with wheels that steer and roll: see poseCar.
export function buildCar(carId, colour, materials) {
  const kit = new Kit(), setup = (BODIES[carId] || BODIES.pip)(kit, colour);
  const car = new THREE.Group(), body = kit.build(materials);
  body.children.forEach(m => { m.receiveShadow = false; });
  const [r, width, x, z] = setup.wheels;
  const wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
    const spinner = wheel(r, width, setup.hub).build(materials), holder = new THREE.Group();
    holder.position.set(x * sx, r, z * sz); holder.add(spinner); car.add(holder);
    return { holder, spinner, front: sz > 0, r };
  });
  car.add(body);
  car.userData = { body, wheels, roll: 0, squash: 0, lean: 0, pitch: 0 };
  return car;
}

export function freeCar(car) {
  car.traverse(o => o.geometry?.dispose());
}
