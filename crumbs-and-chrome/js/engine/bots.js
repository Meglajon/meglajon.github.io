// The computer drivers. Each one follows the racing line in its own slightly wobbly
// way, looks out for traffic and moving hazards, and uses whatever it picks up.
import { racingLine, speedPlan } from './line.js';
import { hazardShapes } from './track.js';
import { angleGap, clamp, wrap } from './maths.js';

export class Driver {
  constructor(track, car, level, random) {
    track.line ||= racingLine(track);
    this.track = track; this.car = car; this.level = level; this.random = random;
    this.plan = speedPlan(track, track.line, car.spec);
    this.pace = level.pace * (0.985 + random() * 0.03);
    this.touch = 0.98 + random() * 0.04;
    this.drift = random() * 100;
    this.shift = 0; this.stuck = 0; this.reversing = 0; this.itemWait = 1 + random() * 3;
    this.input = { steer: 0, go: 1, brake: 0, use: false };
  }

  think(dt, time, cars) {
    const { track, car, input, level } = this, line = track.line;
    input.use = false;
    if (this.reversing > 0) {
      this.reversing -= dt;
      input.go = 0; input.brake = 1; input.steer = this.backSteer;
      return input;
    }
    const speed = Math.max(4, Math.abs(car.speed));
    const ahead = Math.round((3.2 + speed * 0.24) / track.gap);
    const aim = wrap(car.near + ahead, track.n);

    // A slow weave that is bigger for gentler drivers, plus stepping round other cars.
    const weave = Math.sin(time * 0.7 + this.drift) * level.wobble * track.w[aim] * 0.42;
    let want = 0;
    for (const other of cars) {
      if (other === car || other.out || other.fallen) continue;
      const gap = other.dist - car.dist;
      if (gap > 0.5 && gap < 7 && Math.abs(other.lat - car.lat) < 2.1 && other.speed < car.speed + 1) want += car.lat >= other.lat ? 1.7 : -1.7;
    }
    let slow = 1;
    for (const hazard of track.hazards) {
      if (hazard.kind === 'pulse') continue;
      const dx = track.x[aim] - hazard.x;
      if (hazard.kind === 'slide' && Math.abs(dx) > 40) continue;
      for (const shape of hazardShapes(hazard, time + ahead * track.gap / speed)) {
        const px = shape.x - track.x[aim], pz = shape.z - track.z[aim];
        const along = px * track.tx[aim] + pz * track.tz[aim], across = px * track.nx[aim] + pz * track.nz[aim];
        const size = shape.r || Math.max(shape.hw, shape.hd);
        if (Math.abs(along) > size + 2.5 || Math.abs(across) > track.w[aim] / 2 + size) continue;
        const side = across > line.lat[aim] ? -1 : 1, room = side > 0 ? track.w[aim] / 2 - across - size : track.w[aim] / 2 + across - size;
        if (room > 2.2) want += side * 2.4; else slow = Math.min(slow, 0.45);
      }
    }
    this.shift += (want - this.shift) * Math.min(1, 5 * dt);
    const edge = track.w[aim] / 2 - 1.1;
    const calm = track.open[aim] || track.h[aim] > 0.3 ? 0.25 : 1;     // no weaving on bridges
    const lat = clamp(line.lat[aim] + (weave + this.shift) * calm, -edge, edge);
    const tx = track.x[aim] + track.nx[aim] * lat, tz = track.z[aim] + track.nz[aim] * lat;
    const off = angleGap(car.heading, Math.atan2(tx - car.x, tz - car.z));
    input.steer = clamp(-off * 3.1, -1, 1);

    let limit = this.plan[wrap(car.near + Math.round(speed * 0.07), track.n)] * this.pace * slow * this.courtesy(cars);
    if (Math.abs(off) > 0.9) limit = Math.min(limit, 9);
    const jumpSoon = track.open[wrap(car.near + 9, track.n)] || track.open[car.near] || track.open[wrap(car.near + 4, track.n)];
    if (jumpSoon) limit = Math.max(limit, car.spec.top * 0.97);         // half-hearted jumps end on the floor
    // On the straights easier drivers simply don't put their foot right down.
    const cruise = jumpSoon ? limit : Math.min(limit, car.spec.top * this.touch * (level.top < 1 ? level.top : 2));
    input.go = car.speed < cruise ? 1 : 0;
    input.brake = car.speed > limit * 1.12 ? 1 : 0;

    this.stuck = Math.abs(car.speed) < 1.6 && !car.air && !car.spin ? this.stuck + dt : 0;
    if (this.stuck > 0.7) { this.stuck = 0; this.reversing = 0.75; this.backSteer = -Math.sign(input.steer || 1); }
    if (car.item) this.useItem(dt, cars, aim); else this.itemWait = 0.6 + this.random() * 3;
    return input;
  }

  // Nobody enjoys a computer car vanishing into the distance, so leaders wait a little.
  courtesy(cars) {
    let person = -Infinity;
    for (const c of cars) if (c.owner !== 'bot' && !c.out && c.finish === null) person = Math.max(person, c.dist);
    return person === -Infinity ? 1 : 1 - this.level.wait * clamp((this.car.dist - person - 5) / 45, 0, 1);
  }

  useItem(dt, cars, aim) {
    const { car, track, input } = this;
    if ((this.itemWait -= dt) > 0) return;
    const gaps = cars.filter(c => c !== car && !c.out).map(c => c.dist - car.dist);
    if (car.item === 'fizz') input.use = track.line.bend[aim] < 0.03 && !car.air;
    else if (car.item === 'jam') input.use = gaps.some(g => g < -2 && g > -14);
    else if (car.item === 'cork') input.use = gaps.some(g => g > 4 && g < 26);
    else input.use = true;
    if (input.use && this.random() > this.level.chance) { input.use = false; this.itemWait = 2.5; }
    else if (input.use) this.itemWait = 1;
  }
}
