// The one 3D picture behind everything: menus, garage and races all draw through here.
import { Kit, THREE, WEAR, makeMaterials } from './kit.js';
import { daylight, enrich } from './realism.js';
import { Lens } from './lens.js';
import { artShelf } from './art.js';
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
    this.lens = new Lens(this.renderer);
    this.canFocus = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(e => this.renderer.extensions.has(e)); this.fancy = this.canFocus;    // the lens needs bright-light pictures
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.scene = new THREE.Scene();
    this.materials = makeMaterials();
    for (const [finish, wear] of Object.entries(WEAR)) enrich(this.materials[finish], wear);
    this.materials.art = artShelf();
    this.shines = new Map();
    this.fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 190 });
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.05; this.sun.shadow.radius = 2.4;
    this.scene.add(this.fill, this.sun, this.sun.target);
    this.effects = new Effects(this.scene, this.materials);
    this.camera = new Camera(); this.guide = new Guide(this.scene);
    this.models = new Map();
    this.buildGarage();
    this.quality = 1; this.slowFor = 0; this.clock = 0;
    this.resize();
  }

  // What paint, china and chrome reflect: a dim room with tall bright windows on the sunny
  // side. Each mood gets its own, tinted to match, and it is only made once.
  shine(look) {
    if (this.shines.has(look)) return this.shines.get(look);
    const room = new THREE.Scene(), tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k), flat = (g, colour, x, y, z, aim = true) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide })); m.position.set(x, y, z); if (aim) m.lookAt(0, 0, 0); room.add(m); return m; };
    const dark = look.dark, [sx, , sz] = look.sunAt, a = Math.atan2(sx, sz);
    flat(new THREE.SphereGeometry(20, 20, 14), tint(look.fill, dark ? 0.10 : 0.34), 0, 0, 0, false);
    flat(new THREE.CircleGeometry(18, 24).rotateX(-Math.PI / 2), tint(look.ground, dark ? 0.2 : 0.5), 0, -5, 0, false);
    flat(new THREE.CircleGeometry(18, 24).rotateX(-Math.PI / 2), tint(look.fill, dark ? 0.12 : 0.62), 0, 12, 0, false);
    // Four panes to a window, so highlights have glazing bars in them.
    for (const [turn, high, power] of dark ? [[0, 6, 2.2], [2.4, 4, 0.9], [-1.9, 5, 0.8]] : [[0, 6.5, 13], [0.62, 6.5, 11], [-0.62, 6.5, 9], [2.7, 6, 2.6]])
      for (const u of [-1, 1]) for (const v of [-1, 1]) flat(new THREE.PlaneGeometry(2.1, 2.7), tint(look.sun, power), Math.sin(a + turn + u * 0.1) * 13, high + v * 1.5, Math.cos(a + turn + u * 0.1) * 13);
    const maker = new THREE.PMREMGenerator(this.renderer), map = maker.fromScene(room, 0.012).texture;
    maker.dispose(); room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    this.shines.set(look, map);
    return map;
  }

  resize(limit = 2) {
    const w = window.innerWidth, h = window.innerHeight;
    this.limit = limit;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, limit) * this.quality);
    this.renderer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.lens.resize(size.x, size.y);
    this.camera.resize(w, h);
  }

  // 'auto' starts with everything on and steps down if the device can't keep up; 'best' never
  // steps down; 'fast' leaves out the lens effects and uses fewer pixels from the start.
  setGraphics(choice) {
    this.choice = choice; this.quality = choice === 'fast' ? 0.75 : 1; this.slowFor = 0;
    this.fancy = this.canFocus && choice !== 'fast'; this.sun.castShadow = true; this.shadowSize(choice === 'fast' ? 1024 : 2048);
    this.resize(this.limit);
  }
  shadowSize(n) { const { shadow } = this.sun; if (shadow.mapSize.x === n) return; shadow.mapSize.set(n, n); shadow.map?.dispose(); shadow.map = null; }
  keepUp(dt) {
    if (dt > 0.2 || this.choice === 'best') return;
    this.slowFor = dt > 1 / 42 ? this.slowFor + dt : Math.max(0, this.slowFor - dt * 0.7);
    if (this.slowFor < 1.6) return;
    this.slowFor = 0;
    if (this.quality > 0.7) this.quality *= 0.84;
    else if (this.fancy) { this.fancy = false; this.quality = 0.85; this.shadowSize(1024); }
    else if (this.quality > 0.5) this.quality *= 0.84;
    else this.sun.castShadow = false;
    this.resize(this.limit);
  }

  setTrack(track) {
    if (this.world?.track === track) return;
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); }
    this.world = new World(track, this.materials);
    this.scene.add(this.world.group);
    const look = this.look = this.world.look;
    this.scene.background = new THREE.Color(look.sky);
    this.scene.fog = new THREE.Fog(look.fog, 95, 330);
    this.sun.color.set(look.sun); this.sun.intensity = look.sunPower;
    this.fill.color.set(look.fill); this.fill.groundColor.set(look.ground); this.fill.intensity = look.fillPower;
    this.effects.cloud.material.uniforms.light.value.set(look.dark ? 0x9a94b0 : 0xfff6ea);
    this.scene.environment = this.shine(look); this.scene.environmentIntensity = look.shine ?? 0.55;
    daylight.uWindow.value = look.window ?? 1; daylight.uShade.value = look.shade ?? 0.24; daylight.uPane.value.set(...(look.pane || [30, 21]));
    daylight.uSun.value.set(...look.sunAt).normalize();
    this.lens.print.uniforms.uWarm.value = look.warm ?? 0; this.lens.print.uniforms.uExposure.value = look.exposure ?? 1; this.lens.print.uniforms.uGlow.value = look.glow ?? 0.5;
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
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 14), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.13, roughness: 0.03, metalness: 0.2, envMapIntensity: 2.4, depthWrite: false }));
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
    this.ghostPaint ||= Object.fromEntries(Object.entries(this.materials).filter(([, m]) => m.isMaterial).map(([k, m]) => { const c = m.clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false; return [k, c]; }));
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
    this.render(this.camera.lens.position.distanceTo(this.camera.at));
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
    const [dx, dy, dz] = this.look.sunAt, snap = 68 / 2048 * 8;           // whole steps stop shadow edges crawling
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
    this.render(tall ? 13.5 : 10.8);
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
    this.world.update(this.clock, dt, race); this.effects.update(race, dt); this.render(26);
  }

  // focus: how far away the thing worth looking at is.
  render(focus = 18) {
    if (this.fancy) this.lens.shoot(this.scene, this.camera.lens, focus); else this.renderer.render(this.scene, this.camera.lens);
  }
}
