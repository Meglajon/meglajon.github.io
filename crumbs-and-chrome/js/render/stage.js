// The one 3D picture behind everything: menus, garage and races all draw through here.
import { Kit, THREE, makeMaterials } from './kit.js';
import { World } from './world.js';
import { Effects } from './effects.js';
import { Camera } from './camera.js';
import { Guide } from './guide.js';
import { buildCar, freeCar } from './carmesh.js';
import { nameTag } from './textures.js';
import { colourById } from '../data/cars.js';
import { angleGap, clamp, lerp } from '../engine/maths.js';

const GARAGE = new THREE.Vector3(0, 300, 0);

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.scene = new THREE.Scene();
    this.materials = makeMaterials();
    this.scene.environment = this.makeShine();
    this.fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 150 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.fill, this.sun, this.sun.target);
    this.effects = new Effects(this.scene, this.materials);
    this.camera = new Camera(); this.guide = new Guide(this.scene);
    this.models = new Map();
    this.buildGarage();
    this.quality = 1; this.slowFor = 0; this.clock = 0;
    this.resize();
  }

  // Something for paint and chrome to reflect: a warm room with bright windows.
  makeShine() {
    const room = new THREE.Scene(), light = (w, h, x, y, z, power, colour) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8c8f96, side: THREE.BackSide })));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 20), new THREE.MeshBasicMaterial({ color: 0x5a4a40, side: THREE.DoubleSide })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; room.add(floor);
    light(14, 5, 0, 13, 5, 7, 0xffffff); light(5, 8, 13, 5, -4, 5, 0xfff0d8); light(5, 8, -13, 6, 2, 4, 0xdcebff);
    const maker = new THREE.PMREMGenerator(this.renderer), map = maker.fromScene(room, 0.03).texture;
    maker.dispose();
    return map;
  }

  resize(limit = 2) {
    const w = window.innerWidth, h = window.innerHeight;
    this.limit = limit;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, limit) * this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.resize(w, h);
  }

  // Slow phones get fewer pixels, then no shadows, rather than a jerky race.
  keepUp(dt) {
    if (dt > 0.2) return;
    this.slowFor = dt > 1 / 42 ? this.slowFor + dt : Math.max(0, this.slowFor - dt * 0.7);
    if (this.slowFor < 1.6) return;
    this.slowFor = 0;
    if (this.quality > 0.5) { this.quality *= 0.8; this.resize(this.limit); } else if (this.sun.castShadow) this.sun.castShadow = false;
  }

  setTrack(track) {
    if (this.world?.track === track) return;
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); }
    this.world = new World(track, this.materials);
    this.scene.add(this.world.group);
    const look = this.look = this.world.look;
    this.scene.background = new THREE.Color(look.sky);
    this.scene.fog = new THREE.Fog(look.fog, 95, 330);
    this.sun.color.set(look.sun); this.sun.intensity = look.sunPower * 0.86;
    this.fill.color.set(look.fill); this.fill.groundColor.set(look.ground); this.fill.intensity = look.fillPower * 0.62;
    this.scene.environmentIntensity = look.dark ? 0.45 : 0.62;
    this.tall = track.colliders.filter(c => c.h > 6);
    this.effects.clearSkids();
    this.camera.cut();
  }

  setCars(race, showNames) {
    this.clearCars();
    for (const car of race.cars) {
      const colour = colourById(car.colour), mesh = buildCar(car.car, colour.hex, this.materials);
      const holder = new THREE.Group(); holder.add(mesh);
      if (showNames || car.owner === race.me) {
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTag(car.owner === race.me ? 'You' : car.name, `#${colour.hex.toString(16).padStart(6, '0')}`), depthTest: false, transparent: true }));
        tag.scale.set(4.2, 1.05, 1); tag.position.y = 2.7; tag.renderOrder = 10; holder.add(tag); holder.userData.tag = tag;
      }
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 14), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.3, roughness: 0.05, envMapIntensity: 1.8, depthWrite: false }));
      bubble.position.y = 0.6; bubble.visible = false; holder.add(bubble); holder.userData.bubble = bubble;
      this.scene.add(holder); this.models.set(car.id, { holder, mesh });
    }
    this.camera.cut();
  }

  clearCars() {
    for (const { holder, mesh } of this.models.values()) {
      this.scene.remove(holder); freeCar(mesh);
      const { tag, bubble } = holder.userData; tag?.material.map.dispose(); tag?.material.dispose(); bubble.geometry.dispose(); bubble.material.dispose();
    }
    this.models.clear(); this.setGhost(null); this.guide.hide();
  }

  // The see-through car in a time trial.
  setGhost(carId) {
    if (this.ghost) { this.scene.remove(this.ghost); freeCar(this.ghost); this.ghost = null; }
    if (!carId) return;
    this.ghostPaint ||= Object.fromEntries(Object.entries(this.materials).map(([k, m]) => { const c = m.clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false; return [k, c]; }));
    this.ghost = buildCar(carId, 0xdfe9ff, this.ghostPaint);
    this.ghost.traverse(o => { o.castShadow = false; });
    this.ghost.visible = false; this.scene.add(this.ghost);
  }
  moveGhost(pose) {
    if (!this.ghost) return;
    this.ghost.visible = Boolean(pose);
    if (pose) { this.ghost.position.set(pose[0], pose[1] + 0.03, pose[2]); this.ghost.rotation.y = pose[3]; }
  }

  // mix: how far we are between the last two engine steps, so movement stays smooth on any screen.
  drawRace(race, mix, dt, focus) {
    this.clock += dt;
    let watched = null;
    for (const car of race.cars) {
      const model = this.models.get(car.id);
      if (!model) continue;
      const x = lerp(car.px, car.x, mix), y = lerp(car.py, car.y, mix), z = lerp(car.pz, car.z, mix), heading = car.pheading + angleGap(car.pheading, car.heading) * mix;
      const { holder, mesh } = model;
      holder.visible = !car.out && !(car.ghost > 0 && Math.sin(this.clock * 26) > 0.35);
      holder.position.set(x, y + 0.03, z);
      this.poseCar(mesh, car, heading, race.track, dt);
      const { tag, bubble } = holder.userData;
      bubble.visible = car.bubble > 0 && (car.bubble > 1.5 || Math.sin(this.clock * 18) > 0); if (bubble.visible) bubble.scale.setScalar(1 + Math.sin(this.clock * 7) * 0.04);
      if (tag) tag.visible = car !== focus && !car.fallen;
      if (!car.out && !car.fallen) this.effects.trail(car, x, y, z, heading, dt);
      if (car === focus) watched = { car, x, y, z, heading };
    }
    if (watched) { this.camera.follow(watched.car, watched.x, watched.y, watched.z, watched.heading, dt, this.tall); this.light(this.camera.at.x, this.camera.at.z); }
    if (watched?.car.owner === race.me) this.guide.update(watched.car, race.track, watched.x, watched.y, watched.z, watched.heading, dt); else this.guide.hide();
    this.world.knockLoose(race.cars, Math.min(dt, 0.04), this.onKnock);
    this.world.update(this.clock, dt, race);
    this.effects.update(race, dt);
    this.render();
  }

  poseCar(mesh, car, heading, track, dt) {
    const u = mesh.userData, ease = 1 - Math.exp(-11 * dt);
    let pitch = 0;
    if (car.air) pitch = clamp(-car.vy * 0.022, -0.35, 0.35);
    else if (car.y > 0.05) { const facing = Math.sin(heading) * track.tx[car.near] + Math.cos(heading) * track.tz[car.near]; pitch = -Math.atan(track.slope[car.near]) * Math.sign(facing); }
    if (car.fallen) pitch = u.pitch + 3 * dt / ease;
    u.pitch += (pitch - u.pitch) * ease;
    u.lean += (clamp(car.slide * 0.013 + car.steer * car.speed * 0.0035, -0.17, 0.17) - u.lean) * ease;
    u.roll = (u.roll + (car.speed * dt) / 0.3) % (Math.PI * 200);
    mesh.rotation.set(u.pitch, heading, 0, 'YXZ');
    u.body.rotation.z = u.lean; u.body.position.y = car.air ? 0.05 : Math.sin(u.roll * 1.7) * 0.008;
    for (const w of u.wheels) { w.spinner.rotation.x = u.roll; if (w.front) w.holder.rotation.y = -car.steer * 0.45; }
  }

  light(x, z) {
    const [dx, dy, dz] = this.look.sunAt, snap = 60 / 1024 * 8;           // whole steps stop shadow edges crawling
    x = Math.round(x / snap) * snap; z = Math.round(z / snap) * snap;
    this.sun.position.set(x + dx, dy, z + dz); this.sun.target.position.set(x, 0, z);
  }

  react(event, race, me) {
    this.effects.react(event, race);
    if (event.car === me?.id) {
      if (event.type === 'bump') this.camera.shake = Math.min(1, this.camera.shake + event.hard * 0.05);
      if (event.type === 'land') this.camera.shake = Math.min(1, event.hard * 0.05);
      if (event.type === 'hit' && !event.saved) this.camera.shake = 1;
      if (event.type === 'back') { this.camera.cut(); this.guide.returned(); }
    }
    if (event.type === 'round') this.camera.cut();
  }

  // ---- menus

  buildGarage() {
    const k = new Kit();
    k.cyl(3.1, 3.3, 0.5, 0xf4ead6, { f: 'gloss', n: 48 }); k.ring(3.15, 0.1, 0xe0b04a, { y: 0.5, f: 'metal', n: 48 });
    k.cyl(2.8, 2.8, 0.06, 0xd2513b, { y: 0.48, n: 48 }); k.cyl(2.3, 2.3, 0.08, 0xf4ead6, { y: 0.48, n: 48 });
    this.garage = k.build(this.materials); this.garage.position.copy(GARAGE); this.garage.visible = false;
    this.scene.add(this.garage);
  }

  drawGarage(carId, colourId, dt) {
    this.clock += dt;
    const key = `${carId}/${colourId}`;
    if (this.showing !== key) {
      if (this.showCar) { this.garage.remove(this.showCar); freeCar(this.showCar); }
      this.showCar = buildCar(carId, colourById(colourId).hex, this.materials);
      this.showCar.scale.setScalar(1.75); this.showCar.position.y = 0.56; this.garage.add(this.showCar); this.showing = key; this.hop = 1;
    }
    this.hop = Math.max(0, this.hop - dt * 2.6);
    this.garage.visible = true; if (this.world) this.world.group.visible = false;
    this.showCar.position.y = 0.56 + Math.sin(this.hop * Math.PI) * 0.5;
    this.garage.rotation.y = this.clock * 0.55;
    const tall = this.camera.portrait;
    this.camera.orbit(GARAGE.x, GARAGE.y, GARAGE.z, 0.3, tall ? 12.5 : 10, tall ? 5.4 : 4.2, tall ? 0 : 2.7, tall ? -2.7 : -0.2);
    this.light(0, 0); this.sun.position.y += GARAGE.y; this.sun.target.position.y = GARAGE.y;
    const fog = this.scene.fog, sky = this.scene.background; this.scene.fog = null;
    this.render();
    this.scene.fog = fog; this.scene.background = sky; this.sun.target.position.y = 0; this.garage.visible = false; if (this.world) this.world.group.visible = true;
  }

  drawTour(race, mix, dt) {
    if (race) {
      for (const car of race.cars) {
        const model = this.models.get(car.id); if (!model) continue;
        const heading = car.pheading + angleGap(car.pheading, car.heading) * mix;
        model.holder.visible = true; model.holder.position.set(lerp(car.px, car.x, mix), lerp(car.py, car.y, mix) + 0.03, lerp(car.pz, car.z, mix));
        this.poseCar(model.mesh, car, heading, race.track, dt);
        this.effects.trail(car, model.holder.position.x, model.holder.position.y, model.holder.position.z, heading, dt);
      }
    }
    this.clock += dt;
    this.camera.tour(this.world.track, this.clock);
    const d = new THREE.Vector3(); this.camera.lens.getWorldDirection(d);
    this.light(this.camera.lens.position.x + d.x * 20, this.camera.lens.position.z + d.z * 20);
    if (race) this.world.knockLoose(race.cars, Math.min(dt, 0.04));
    this.world.update(this.clock, dt, race); this.effects.update(race, dt); this.render();
  }

  render() { this.renderer.render(this.scene, this.camera.lens); }
}
