// Dust, sparks, splashes, skid marks, jam, corks and bubbles.
import { Kit, THREE } from './kit.js';
import { drawn } from './paint.js';
import { TAU } from '../engine/maths.js';

const BITS = 240, SKIDS = 700, PUFFS = 150;
const SPLASH = { gravy: 0x7a4418, cranberry: 0xb01733, custard: 0xffce4a, cream: 0xffffff, water: 0xbfe8f7, oil: 0xe2b93a, flour: 0xffffff, milk: 0xffffff, syrup: 0xb0560f,
  shampoo: 0xb58be0, toothpaste: 0x7fe3d6, talc: 0xffffff, ink: 0x2b3f9e, glue: 0xffffff, cola: 0x4a2412, slime: 0x7be04a, jam: 0xc2203f, marbles: 0x7fa8ff, tea: 0xa8703a, chocolate: 0x4a2412, squash: 0xff9a2a, gum: 0xf28bb4 };

export class Effects {
  constructor(scene, materials) {
    this.scene = scene;
    this.bits = Array.from({ length: BITS }, () => ({ life: 0 }));
    this.next = 0;
    this.bitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.92 }), BITS);
    this.bitMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.bitMesh.frustumCulled = false;
    scene.add(this.bitMesh);

    this.puffs = Array.from({ length: PUFFS }, () => ({ life: 0 })); this.nextPuff = 0;
    this.cloud = cloud(); scene.add(this.cloud);

    const g = new THREE.BufferGeometry(), index = [], uv = [];
    this.skid = new Float32Array(SKIDS * 12); this.skidNext = 0; this.lastWheel = new Map();
    for (let i = 0; i < SKIDS; i++) { index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); uv.push(0, 0, 1, 0, 0, 1, 1, 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.skid, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    this.skidMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tread(), color: 0x191512, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    this.skidMesh.frustumCulled = false; this.skidMesh.renderOrder = 3;
    scene.add(this.skidMesh);

    const model = make => { const k = new Kit(); make(k); return k.build(materials); };
    this.jams = pool(scene, 14, () => model(k => { k.ball(1.4, 0xb5123a, { y: 0.05, sy: 0.16, f: 'gloss' }); k.ball(0.8, 0xd22a52, { x: 0.6, y: 0.1, z: 0.6, sy: 0.25, f: 'gloss', n: 12 }); k.ball(0.6, 0xd22a52, { x: -0.8, y: 0.08, z: -0.3, sy: 0.25, f: 'gloss', n: 12 }); k.ball(0.25, 0xffe08a, { x: 0.1, y: 0.24, n: 6, m: 5 }); }));
    this.corks = pool(scene, 10, () => model(k => { k.add(new THREE.CylinderGeometry(0.5, 0.42, 1.1, 14).rotateX(Math.PI / 2), 0xc99a62); k.add(new THREE.CylinderGeometry(0.72, 0.72, 0.6, 16).rotateX(Math.PI / 2), 0xd9ae78, { z: 0.7 }); k.add(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 14).rotateX(Math.PI / 2), 0xe0b04a, { z: -0.6, f: 'metal' }); }));
  }

  bit(x, y, z, vx, vy, vz, size, life, colour, heavy = 1) {
    const b = this.bits[this.next = (this.next + 1) % BITS];
    Object.assign(b, { x, y, z, vx, vy, vz, size, life, full: life, colour, heavy, a: Math.random() * 6 });
    b.fresh = true;
  }
  burst(x, y, z, count, colour, { speed = 6, up = 6, size = 0.24, life = 0.7, heavy = 1 } = {}) {
    const colours = Array.isArray(colour) ? colour : [colour];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, s = speed * (0.3 + Math.random());
      this.bit(x, y + 0.2, z, Math.cos(a) * s, up * (0.3 + Math.random()), Math.sin(a) * s, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.8), colours[i % colours.length], heavy);
    }
  }

  react(event, race) {
    const car = race.cars.find(c => c.id === event.car);
    switch (event.type) {
      case 'bump': this.burst(event.x, car ? car.y + 0.4 : 0.5, event.z, Math.min(12, 3 + event.hard * 0.6), [0xffe08a, 0xffffff, 0xffb040], { speed: 7, size: 0.13, life: 0.4 }); break;
      case 'land': if (car && event.hard > 4) this.burst(car.x, car.y, car.z, 10, 0xe9dcc6, { speed: 5, up: 2.4, size: 0.3, life: 0.5, heavy: 0.2 }); break;
      case 'splash': if (car) this.burst(car.x, 0.1, car.z, 16, SPLASH[event.kind] || 0xffffff, { speed: 6, up: 8, size: 0.26, life: 0.65 }); break;
      case 'hit': if (car) this.burst(car.x, car.y + 0.5, car.z, 18, event.saved ? 0xc9f2ff : event.what === 'jam' ? 0xc2203f : event.what === 'flame' ? [0xff7a1f, 0x44444a] : [0xffffff, 0xffd35a], { speed: 8, up: 8, size: 0.25 }); break;
      case 'item': if (car) this.burst(car.x, car.y + 1, car.z, 12, [0xff4f6d, 0x35b7ff, 0xffc22e], { speed: 5, up: 7, size: 0.18, life: 0.6 }); break;
      case 'finish': if (car) for (let i = 0; i < 3; i++) this.burst(car.x, car.y + 1 + i, car.z, 24, [0xff4f6d, 0x35b7ff, 0xffc22e, 0x5fd06a, 0xffffff], { speed: 9, up: 13, size: 0.22, life: 1.5, heavy: 0.5 }); break;
      case 'out': if (car) this.burst(car.x, car.y + 0.5, car.z, 20, 0xd0d0d8, { speed: 7, up: 6, size: 0.4, heavy: 0.1 }); break;
      case 'round': this.clearSkids(); break;
    }
  }

  puff(x, y, z, vx, vy, vz, size, life, colour, strength, bright = 1) {
    Object.assign(this.puffs[this.nextPuff = (this.nextPuff + 1) % PUFFS], { x, y, z, vx, vy, vz, size, life, full: life, colour, strength, bright, fresh: true, a: Math.random() * TAU });
  }

  // Called for each car every frame: tyre smoke, wake and skid marks.
  trail(car, x, y, z, heading, dt) {
    const fx = Math.sin(heading), fz = Math.cos(heading), sliding = Math.abs(car.slide) > 4.6 && !car.air, rate = Math.min(1, dt * 60);
    if (car.boost > 0 && Math.random() < rate) for (const s of [-0.3, 0.3]) this.puff(x - fx * 1.3 - fz * s, y + 0.34, z - fz * 1.3 + fx * s, -fx * 7 + (Math.random() - 0.5) * 2, 0.4 + Math.random(), -fz * 7 + (Math.random() - 0.5) * 2, 0.5, 0.26 + Math.random() * 0.14, Math.random() < 0.5 ? 0xffb03a : 0xff5a14, 1, 2.4);
    if ((car.surface === 'table' && Math.abs(car.speed) > 7 || sliding) && !car.air && Math.random() < rate * (sliding ? 0.8 : 0.3)) {
      const side = Math.random() < 0.5 ? -0.5 : 0.5;
      this.puff(x - fx * 0.8 - fz * side, y + 0.16, z - fz * 0.8 + fx * side, -fx * 1.4 + (Math.random() - 0.5) * 1.4, 0.7 + Math.random() * 0.7, -fz * 1.4 + (Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 0.4, 0.75 + Math.random() * 0.5, 0xffffff, sliding ? 0.3 : 0.15);
    }
    for (const side of [-1, 1]) {
      const wx = x - fx * 0.62 - fz * 0.5 * side, wz = z - fz * 0.62 + fx * 0.5 * side, key = car.id * 2 + (side > 0 ? 1 : 0), last = this.lastWheel.get(key);
      if (sliding && y < 4 && last && Math.hypot(wx - last[0], wz - last[1]) < 2.5) {
        if (Math.hypot(wx - last[0], wz - last[1]) < 0.35) continue;
        const o = this.skidNext * 12, nx = -fz * 0.15, nz = fx * 0.15; this.skidNext = (this.skidNext + 1) % SKIDS;
        this.skid.set([last[0] - nx, last[2], last[1] - nz, last[0] + nx, last[2], last[1] + nz, wx - nx, y + 0.045, wz - nz, wx + nx, y + 0.045, wz + nz], o);
        this.skidMesh.geometry.attributes.position.needsUpdate = true;
      }
      if (sliding) this.lastWheel.set(key, [wx, wz, y + 0.045]); else this.lastWheel.delete(key);
    }
  }
  clearSkids() { this.skid.fill(0); this.skidMesh.geometry.attributes.position.needsUpdate = true; this.lastWheel.clear(); }

  update(race, dt) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    this.bits.forEach((b, i) => {
      if (b.life > 0) { b.life -= dt; b.vy -= 22 * b.heavy * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.05 && b.heavy > 0 && b.y > -1) { b.y = 0.05; b.vy *= -0.3; b.vx *= 0.7; b.vz *= 0.7; } b.a += dt * 6; }
      const size = b.life > 0 ? b.size * Math.min(1, (b.life / b.full) * 1.8) : 0;
      m.compose(at.set(b.x || 0, b.y || -99, b.z || 0), q.setFromEuler(e.set(b.a || 0, b.a || 0, 0)), s.setScalar(size));
      this.bitMesh.setMatrixAt(i, m);
      if (b.fresh) { this.bitMesh.setColorAt(i, c.set(b.colour)); b.fresh = false; this.bitMesh.instanceColor.needsUpdate = true; }
    });
    this.bitMesh.instanceMatrix.needsUpdate = true;
    const { place, look, tint } = this.cloud.geometry.attributes;
    this.puffs.forEach((p, i) => {
      if (p.life > 0) { p.life -= dt; const slow = Math.exp(-1.8 * dt); p.vx *= slow; p.vz *= slow; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      const age = p.life > 0 ? 1 - p.life / p.full : 1;
      place.setXYZW(i, p.x || 0, p.y || 0, p.z || 0, p.life > 0 ? p.size * (0.7 + age * 2.4) : 0); look.setXY(i, p.life > 0 ? p.strength * Math.min(1, age * 8) * (1 - age) : 0, (p.a || 0) + age); if (p.fresh) { c.set(p.colour); tint.setXYZ(i, c.r * p.bright, c.g * p.bright, c.b * p.bright); p.fresh = false; }
    });
    place.needsUpdate = look.needsUpdate = tint.needsUpdate = true;
    this.jams.show(race?.jams || [], (g, j) => { g.position.set(j.x, j.y + 0.04, j.z); g.scale.setScalar(Math.min(1, (race.time - j.from) * 5 + 0.2)); });
    this.corks.show(race?.corks || [], (g, k) => { g.position.set(k.x, k.y + 0.8, k.z); const i = race.track.indexAt(k.s); g.rotation.set(0, Math.atan2(race.track.tx[i], race.track.tz[i]), race.time * 16); });
  }
}

// Tyre smoke: soft round pictures that always face you.
function cloud() {
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.instanceCount = PUFFS;
  g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage));
  const picture = drawn('smoke', 128, 128, (c, w, h, random) => { for (let i = 0; i < 26; i++) { const a = random() * TAU, d = random() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 14 + random() * 18, s = c.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, 'rgba(255,255,255,.2)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); } });
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { map: { value: picture }, light: { value: new THREE.Color(1, 1, 1) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 place; attribute vec2 look; attribute vec3 tint; varying vec2 vUv; varying vec3 vTint; varying float vStrength;
      void main() { vUv = uv; vStrength = look.x; vTint = tint; vec4 at = viewMatrix * vec4(place.xyz, 1.0); float c = cos(look.y), s = sin(look.y); at.xy += mat2(c, -s, s, c) * position.xy * place.w; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 light; varying vec2 vUv; varying vec3 vTint; varying float vStrength;
      void main() { gl_FragColor = vec4(light * vTint, texture2D(map, vUv).a * vStrength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  return mesh;
}
// One length of tyre mark: two rows of slanted blocks.
const tread = () => drawn('tread', 64, 64, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(4, 0, w - 8, h); g.fillStyle = '#fff'; for (let y = -16; y < h + 16; y += 16) for (const s of [0, 1]) { g.beginPath(); const x = s ? 34 : 6, up = s ? 7 : -7; g.moveTo(x, y); g.lineTo(x + 24, y + up); g.lineTo(x + 24, y + up + 9); g.lineTo(x, y + 9); g.fill(); } });

function pool(scene, size, make) {
  const things = Array.from({ length: size }, () => { const g = make(); g.visible = false; scene.add(g); return g; });
  return { show(list, place) { things.forEach((g, i) => { g.visible = i < list.length; if (g.visible) place(g, list[i]); }); } };
}
