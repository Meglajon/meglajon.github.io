// How a car drives, slides, flies and falls. Works on plain numbers only, so the
// same code runs on phones, in the bots' practice laps and in the balance tool.
import { PHYSICS as P, SURFACES } from '../config.js';
import { clamp } from './maths.js';

export function makeCar(entry, spec) {
  return {
    ...entry, spec,
    x: 0, y: 0, z: 0, heading: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, pheading: 0,
    air: false, airTime: 0, spin: 0, boost: 0, bubble: 0, ghost: 0, fallen: 0, lost: 0, tow: 0,
    item: null, near: 0, dist: 0, lat: 0, surface: 'road', steer: 0, speed: 0, slide: 0, gas: 0,
    lapStart: 0, lastLap: 0, bestLap: 0, finish: null, out: false, place: 1,
  };
}

export function placeCar(car, track, s, lat = 0, dist = s) {
  const pose = track.pose(s, lat);
  Object.assign(car, { x: pose.x, z: pose.z, y: pose.y, heading: pose.heading, near: pose.i, dist, lat,
    vx: 0, vy: 0, vz: 0, air: false, airTime: 0, spin: 0, boost: 0, fallen: 0, lost: 0, tow: 0, speed: 0, slide: 0, surface: 'road' });
  car.px = car.x; car.py = car.y; car.pz = car.z; car.pheading = car.heading;
}

// input: { steer: -1..1, go: 0..1, brake: 0..1 }. `say(type, data)` reports bumps, landings and so on.
export function stepCar(car, input, dt, track, say) {
  const spec = car.spec;
  car.px = car.x; car.py = car.y; car.pz = car.z; car.pheading = car.heading;
  car.boost = Math.max(0, car.boost - dt);
  car.bubble = Math.max(0, car.bubble - dt);
  car.ghost = Math.max(0, car.ghost - dt);
  const spinning = car.spin > 0;
  car.spin = Math.max(0, car.spin - dt);

  const fx = Math.sin(car.heading), fz = Math.cos(car.heading);   // forwards
  const rx = -fz, rz = fx;                                        // to the right
  let forward = car.vx * fx + car.vz * fz;
  let sideways = car.vx * rx + car.vz * rz;

  const offRoad = !car.air && car.surface === 'table';
  const zone = car.air || car.y > 0.4 ? null : track.zoneAt(car.x, car.z);
  const surface = SURFACES[zone ? zone.kind : car.surface];
  const boosting = car.boost > 0;
  const surfaceTop = boosting ? 1 : surface.top ?? spec.rough;
  const top = spec.top * surfaceTop * (boosting ? P.boostTop : 1 + car.tow * (P.slipstream - 1));

  if (!car.air) {
    const go = spinning ? 0 : input.go, brake = spinning ? 0.25 : input.brake;
    car.gas = go;
    // Pushing the slider part of the way holds a middling speed rather than creeping up to full.
    const aim = top * (0.3 + 0.7 * go);
    if (boosting) forward += P.boostPush * spec.pace * dt * clamp(1 - forward / top, 0, 1) * 3;
    if (go > 0 && forward < aim) forward += spec.accel * (0.35 + 0.65 * go) * dt * (1 - Math.pow(clamp(forward / aim, 0, 1), 2.4));
    else if (go > 0 && forward < top) forward -= (forward - aim) * Math.min(1, P.coast * dt);
    if (forward > top) forward -= (forward - top) * Math.min(1, (surface.drag + 1.6) * dt);
    if (brake > 0) {
      if (forward > 0.4) forward = Math.max(0, forward - P.brake * brake * dt);
      else if (!spinning) forward = Math.max(-P.reverseTop, forward - spec.accel * 0.6 * brake * dt);
    } else if (!go) forward -= forward * P.coast * dt;
    if (surface.drag && !boosting) forward -= forward * surface.drag * dt * 0.12;

    const grip = spec.grip * surface.grip * (spinning ? 0.25 : 1);
    const kept = Math.exp(-grip * dt);
    const lost = Math.abs(sideways) * (1 - kept);
    sideways *= kept;
    forward += Math.sign(forward || 1) * lost * 0.45;             // tyres turn some of the slide into drive
  }

  // Steering builds up as the car starts to roll and eases off a little at full speed.
  const roll = clamp(Math.abs(forward) / 5, 0, 1) * Math.sign(forward || 1);
  const ease = 1 - 0.22 * clamp(Math.abs(forward) / spec.top, 0, 1);
  const wanted = spinning ? 0 : input.steer;
  car.steer += (wanted - car.steer) * Math.min(1, 14 * dt);
  car.heading -= car.steer * spec.turn * roll * ease * (car.air ? 0.35 : 1) * dt;
  if (spinning) car.heading += 11 * dt * (car.id % 2 ? 1 : -1) * Math.min(1, car.spin * 2);

  car.vx = fx * forward + rx * sideways;
  car.vz = fz * forward + rz * sideways;
  car.x += car.vx * dt; car.z += car.vz * dt;
  car.speed = forward; car.slide = car.air ? 0 : sideways;

  moveUpAndDown(car, dt, track, say);
  followRoad(car, dt, track, say);
}

function moveUpAndDown(car, dt, track, say) {
  const ground = track.groundAt(car.x, car.z, car.y, P.stepUp);
  if (!car.air) {
    // Where the car would be a moment from now if nothing held it up. If the ground is
    // at least that high it is still touching; if the ground has dropped away, it flies.
    const free = car.y + (car.vy - P.gravity * car.spec.gravity * dt) * dt;
    if (ground && ground.y >= free - 0.03) {
      const climb = Math.hypot(car.vx, car.vz) * 0.5;
      car.vy = clamp((ground.y - car.y) / dt, -climb, climb);
      car.y = ground.y;
    } else {
      car.air = true; car.airTime = 0;
      say('jump', { car: car.id, up: car.vy });
    }
  }
  if (car.air) {
    car.airTime += dt;
    car.vy -= P.gravity * car.spec.gravity * dt;
    car.y += car.vy * dt;
    if (ground && car.vy <= 0 && car.y <= ground.y) {
      const hard = -car.vy;
      car.y = ground.y; car.air = false; car.vy = 0;
      if (car.airTime > 0.12) say('land', { car: car.id, hard });
    }
  }
}

function followRoad(car, dt, track, say) {
  const here = track.locate(car.x, car.z, car.near);
  let moved = here.i - car.near;
  if (moved > track.n / 2) moved -= track.n;
  if (moved < -track.n / 2) moved += track.n;
  const lapsDone = Math.round((car.dist - here.s) / track.length);
  car.dist = lapsDone * track.length + here.s;
  car.near = here.i; car.lat = here.lat;
  const edge = track.w[here.i] / 2;
  const onRoad = Math.abs(here.lat) < edge + 0.3 && here.dist < edge + 1.5 && !track.open[here.i];
  car.surface = onRoad || car.y > 0.3 ? 'road' : 'table';
  // Too far from the road for too long, whether lost or taking a sneaky short cut.
  car.lost = here.dist > edge + 7 ? car.lost + dt : 0;
}

export function bumpCarIntoShapes(car, shapes, say) {
  for (const shape of shapes) {
    if (car.y > shape.y + shape.h - 0.1 || car.y + P.carHeight < shape.y) continue;
    const hit = shape.box ? pushOutOfBox(car, shape) : pushOutOfCircle(car, shape);
    if (hit) bounce(car, hit.nx, hit.nz, hit.deep, shape, say);
  }
}

function pushOutOfCircle(car, c) {
  const dx = car.x - c.x, dz = car.z - c.z, reach = c.r + P.carRadius, d2 = dx * dx + dz * dz;
  if (d2 >= reach * reach) return null;
  const d = Math.sqrt(d2) || 0.01;
  return { nx: dx / d, nz: dz / d, deep: reach - d };
}

function pushOutOfBox(car, b) {
  const s = Math.sin(b.rot), c = Math.cos(b.rot);
  const dx = car.x - b.x, dz = car.z - b.z;
  const u = dx * c - dz * s, v = dx * s + dz * c;                 // into the box's own directions
  const cu = clamp(u, -b.hw, b.hw), cv = clamp(v, -b.hd, b.hd);
  let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv), deep;
  if (d > P.carRadius) return null;
  if (d > 1e-4) { nu /= d; nv /= d; deep = P.carRadius - d; }
  else {                                                          // the middle of the car is inside
    const eu = b.hw - Math.abs(u), ev = b.hd - Math.abs(v);
    if (eu < ev) { nu = Math.sign(u) || 1; nv = 0; deep = eu + P.carRadius; }
    else { nu = 0; nv = Math.sign(v) || 1; deep = ev + P.carRadius; }
  }
  return { nx: nu * c + nv * s, nz: -nu * s + nv * c, deep };
}

export function bumpCarIntoWalls(car, walls, say) {
  for (const w of walls) {
    const ex = w.bx - w.ax, ez = w.bz - w.az, len2 = ex * ex + ez * ez || 1;
    const t = clamp(((car.x - w.ax) * ex + (car.z - w.az) * ez) / len2, 0, 1);
    const dx = car.x - (w.ax + ex * t), dz = car.z - (w.az + ez * t), d = Math.hypot(dx, dz) || 0.01;
    if (d < P.carRadius) bounce(car, dx / d, dz / d, P.carRadius - d, null, say);
  }
}

function bounce(car, nx, nz, deep, shape, say) {
  car.x += nx * deep; car.z += nz * deep;
  const into = -(car.vx * nx + car.vz * nz);
  if (into <= 0 && !shape?.hazard) return;
  if (into > 0) {
    const back = into * 1.32;
    car.vx += nx * back; car.vz += nz * back;
    // Glancing blows turn the nose along the wall rather than stopping the car dead.
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const side = nx * -fz + nz * fx;
    car.heading -= clamp(side * into * 0.02, -0.12, 0.12);
  }
  if (shape?.hazard) { car.vx += nx * 3; car.vz += nz * 3; }
  if (into > 3) say('bump', { car: car.id, hard: into, x: car.x, z: car.z });
}

// Two cars meeting. Heavier cars move less. Only cars this phone is in charge of are moved.
export function bumpCars(a, b, mine, say) {
  if (a.ghost || b.ghost || a.fallen || b.fallen || a.out || b.out || Math.abs(a.y - b.y) > 1.2) return;
  const dx = a.x - b.x, dz = a.z - b.z, reach = P.carRadius * 2, d2 = dx * dx + dz * dz;
  if (d2 >= reach * reach || d2 === 0) return;
  const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, deep = reach - d;
  const total = a.spec.weight + b.spec.weight, shareA = b.spec.weight / total, shareB = a.spec.weight / total;
  const into = -((a.vx - b.vx) * nx + (a.vz - b.vz) * nz);
  const kick = Math.max(0, into) * 1.35;
  if (mine(a)) { a.x += nx * deep * shareA; a.z += nz * deep * shareA; a.vx += nx * kick * shareA; a.vz += nz * kick * shareA; }
  if (mine(b)) { b.x -= nx * deep * shareB; b.z -= nz * deep * shareB; b.vx -= nx * kick * shareB; b.vz -= nz * kick * shareB; }
  if (into > 3) say('bump', { car: mine(a) ? a.id : b.id, hard: into, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
}
