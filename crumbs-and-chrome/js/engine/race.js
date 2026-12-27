// One race from countdown to results. The same class runs a solo race and a race
// between phones. Each phone drives its own car; the host's phone also drives the
// bots and decides who has won. Nothing in here touches the screen or the network:
//   events  things worth hearing or seeing (the picture and sound read these)
//   outbox  things the other phones need to know (net/room.js sends these)
import { STEP, COUNTDOWN, PHYSICS, LEVELS, SPEEDS, BREAKAWAY, INPUT_LAG, PLACES_LAG } from '../config.js';
import { carById, paced } from '../data/cars.js';
import { ITEM_IDS, chooseItem, JAM, CORK, FIZZ_TIME, BUBBLE_TIME, PICKUP_RETURN } from '../data/items.js';
import { makeCar, placeCar, stepCar, bumpCarIntoShapes, bumpCarIntoWalls, bumpCars } from './physics.js';
import { Driver } from './bots.js';
import { Trail } from './trail.js';
import { hazardAt, hazardShapes } from './track.js';
import { seeded, wrap, clamp, angleGap } from './maths.js';

const HANDS_OFF = { steer: 0, go: 0, brake: 0 };
const QUIETLY = () => {};
const SPRING = 10;                       // how firmly corrections to other people's cars are made
const TOO_FAR = 7;                       // a correction bigger than this is made at once
const TIDY_UP = 45;                      // seconds everyone else gets once the first person finishes

export class Race {
  constructor({ track, entries, mode = 'race', laps = 3, target = 3, items = true, level = 'lively', speed = 'flat', seed = 1, me = 'me', host = true }) {
    Object.assign(this, { track, mode, laps, target, items: items && mode !== 'trial', level: LEVELS[level], pace: SPEEDS[speed].pace, me, host });
    this.run = seed;                     // tells this race's messages from the last one's
    this.random = seeded(seed + (host ? 0 : 7919));
    this.time = -COUNTDOWN;
    this.goAt = 0;                       // cars are held until this moment
    this.events = []; this.outbox = [];
    this.jams = []; this.corks = [];
    this.taken = track.pickups.map(() => -1);
    this.nextId = 1;
    this.over = null; this.closing = null; this.round = 1; this.roundOver = null;
    this.say = (type, data) => this.events.push({ type, ...data });
    this.cars = entries.map(e => makeCar({ ...e }, paced(carById(e.car), this.pace)));
    this.cars.forEach(car => { car.score = 0; car.laps = 0; car.safe = 0; car.drivers = null; car.trail = new Trail(track); car.input = HANDS_OFF; });
    this.online = entries.some(e => e.owner !== 'bot' && e.owner !== me);
    this.waiting = [];                   // what the player has asked for but the car has not done yet
    this.lineUp(0, this.cars);
    this.mine = car => car.owner === me || (host && car.owner === 'bot');
    this.shapes = [];
  }

  get player() { return this.cars.find(c => c.owner === this.me); }

  lineUp(base, order) {
    order.forEach((car, k) => {
      const back = 3.2 + k * 1.9, dist = base - back;
      placeCar(car, this.track, wrap(dist, this.track.length), k % 2 ? 1.7 : -1.7, dist);
      car.spin = 0; car.ghost = 0; car.out = false; car.trail?.clear(this.time);
      car.laps = Math.max(0, Math.floor(dist / this.track.length));
    });
  }

  driver(car) {
    return (car.drivers ||= new Driver(this.track, car, this.level, seeded(car.id * 977 + 13)));
  }

  // Move the whole race on by one STEP. `controls` is what this phone's player is doing.
  step(controls = HANDS_OFF) {
    const was = this.time;
    this.time += STEP;
    this.countDown(was);
    this.shapes = this.track.hazards.flatMap(h => hazardShapes(h, this.time));
    const held = this.time < this.goAt;
    if (this.online) { this.waiting.push({ ...controls }); controls = this.waiting.length > INPUT_LAG ? this.waiting.shift() : HANDS_OFF; }

    for (const car of this.cars) {
      if (car.out) continue;
      if (!this.mine(car)) { this.followRemote(car); continue; }
      car.safe = Math.max(0, car.safe - STEP);
      if (car.fallen > 0) { this.waitToReturn(car); continue; }
      const auto = car.owner === 'bot' || car.finish !== null;
      let input = held ? HANDS_OFF : auto ? this.driver(car).think(STEP, this.time, this.cars) : controls;
      if (car.finish !== null) input = { ...input, go: input.go * 0.8, use: false };
      car.input = input;
      stepCar(car, input, STEP, this.track, this.say);
      bumpCarIntoShapes(car, this.track.colliders, this.say);
      if (this.shapes.length) bumpCarIntoShapes(car, this.shapes, this.say);
      if (this.track.walls.length) bumpCarIntoWalls(car, this.track.walls, this.say);
      this.towCar(car);
      this.touchThings(car);
      if (input.use && car.item && !car.spin) this.useItem(car);
      if (car.y < -2.5) this.fall(car);
      else if (car.lost > 2.4 || (input.reset && !held)) this.putBack(car);
      this.countLaps(car);
    }
    if (!held) for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      if (this.mine(this.cars[i]) || this.mine(this.cars[j])) bumpCars(this.cars[i], this.cars[j], this.mine, this.say);
    }
    this.moveCorks();
    this.jams = this.jams.filter(j => this.time < j.until);
    this.workOutPlaces();
    if (this.host && !this.over) this.mode === 'breakaway' ? this.judgeBreakaway() : this.judgeRace();
  }

  countDown(was) {
    for (let n = 3; n >= 0; n--) {
      const at = this.goAt - n;
      if (was < at && this.time >= at) this.say('count', { n });
    }
  }

  // ---- being on, off and under things

  towCar(car) {
    // Tucking in close behind someone gives a little extra speed.
    let tow = 0;
    for (const other of this.cars) {
      const gap = other.dist - car.dist;
      if (other !== car && !other.out && gap > 1.5 && gap < 8 && Math.abs(other.lat - car.lat) < 1.3 && other.speed > 10) tow = 1;
    }
    car.tow += (tow - car.tow) * 0.05;
  }

  touchThings(car) {
    if (car.air && car.y > 1.4) return;
    const pad = car.y < 0.4 || car.surface === 'road' ? this.track.boostAt(car.x, car.z) : null;
    if (pad && !car.air && car.boost < 0.5) { car.boost = 0.75; this.say('boost', { car: car.id }); }
    const zone = car.air || car.y > 0.4 ? null : this.track.zoneAt(car.x, car.z);
    if (zone && !car.inZone) this.say('splash', { car: car.id, kind: zone.look });
    car.inZone = Boolean(zone);
    if (this.items) {
      this.track.pickups.forEach((p, i) => {
        if (this.taken[i] > this.time || Math.abs(p.y - car.y) > 1.5 || Math.hypot(p.x - car.x, p.z - car.z) > 1.75) return;
        this.taken[i] = this.time + PICKUP_RETURN;
        this.tell('take', { i, car: car.id });
        if (!car.item && car.finish === null) {
          car.item = chooseItem(this.random, car.place, this.cars.length);
          this.say('item', { car: car.id, item: car.item });
        }
      });
      for (const jam of this.jams) {
        if (jam.car === car.id && this.time < jam.from + JAM.arm + 0.6) continue;
        if (Math.abs(jam.y - car.y) < 0.8 && Math.hypot(jam.x - car.x, jam.z - car.z) < JAM.radius) this.hurt(car, 'jam', jam.id);
      }
    }
    for (const h of this.track.hazards) {
      if (h.kind !== 'pulse' || car.y > 2) continue;
      if (hazardAt(h, this.time).on && Math.hypot(h.x - car.x, h.z - car.z) < h.r) this.hurt(car, h.look, null);
    }
  }

  hurt(car, what, id) {
    if (car.safe > 0 || car.ghost > 0 || car.spin > 0) return;
    if (id) { this.jams = this.jams.filter(j => j.id !== id); this.corks = this.corks.filter(c => c.id !== id); }
    const saved = car.bubble > 0;
    if (saved) car.bubble = 0;
    else {
      // Scenery only makes you wobble. A proper spin is saved for things other racers do to you.
      const gentle = what === 'flame' || what === 'drip', keep = gentle ? 0.72 : 0.4;
      car.spin = gentle ? 0.3 : PHYSICS.spinTime; car.boost = 0; car.vx *= keep; car.vz *= keep;
    }
    car.safe = saved ? 0.8 : car.spin + 1.4;
    this.tell('hit', { car: car.id, what, id, saved });
  }

  fall(car) {
    car.fallen = 1.0; car.item = null; car.boost = 0;
    this.say('fall', { car: car.id, x: car.x, z: car.z });
  }

  waitToReturn(car) {
    car.px = car.x; car.py = car.y; car.pz = car.z; car.pheading = car.heading;
    car.vy -= PHYSICS.gravity * STEP;
    car.x += car.vx * STEP; car.z += car.vz * STEP;
    car.y = Math.max(car.y + car.vy * STEP, PHYSICS.fallDepth * 2);
    car.fallen -= STEP;
    if (car.fallen <= 0) this.putBack(car);
  }

  putBack(car) {
    const { track } = this, i = track.safeIndex(car.near);
    const back = wrap(car.near - i, track.n) * track.gap;
    placeCar(car, track, i * track.gap, 0, car.dist - back);
    car.ghost = PHYSICS.ghostTime; car.safe = PHYSICS.ghostTime;
    this.say('back', { car: car.id });
  }

  // ---- pick-ups

  useItem(car) {
    const item = car.item, fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    car.item = null;
    const id = `${car.id}-${this.nextId++}`;
    if (item === 'fizz') { car.boost = FIZZ_TIME; this.say('boost', { car: car.id, big: true }); }
    if (item === 'bubble') { car.bubble = BUBBLE_TIME; this.say('bubble', { car: car.id }); }
    if (item === 'jam') this.tell('jam', { id, car: car.id, x: car.x - fx * 2.2, y: car.y, z: car.z - fz * 2.2, from: this.time });
    if (item === 'cork') this.tell('cork', { id, car: car.id, s: car.dist + 1.5, lat: car.lat, from: this.time });
  }

  moveCorks() {
    const { track } = this;
    for (const cork of this.corks) {
      const age = this.time - cork.from;
      cork.s += CORK.speed * this.pace * STEP;
      let aim = track.line ? track.line.lat[track.indexAt(cork.s)] : 0, nearest = 16;
      for (const car of this.cars) {
        const gap = car.dist - cork.s;
        if (car.id !== cork.car && !car.out && !car.fallen && gap > -1 && gap < nearest) { nearest = gap; aim = car.lat; }
      }
      cork.lat += (aim - cork.lat) * Math.min(1, 7 * STEP);
      const at = track.pose(cork.s, cork.lat);
      cork.x = at.x; cork.y = at.y; cork.z = at.z;
      if (age > CORK.life) cork.done = true;
      for (const car of this.cars) {
        if (!this.mine(car) || car.id === cork.car || car.out || car.fallen || cork.done) continue;
        if (Math.abs(car.y - cork.y) < 1.6 && Math.hypot(car.x - cork.x, car.z - cork.z) < CORK.radius + 0.6) { this.hurt(car, 'cork', cork.id); cork.done = true; }
      }
    }
    this.corks = this.corks.filter(c => !c.done);
  }

  // ---- laps, places and winning

  countLaps(car) {
    const lap = Math.floor(car.dist / this.track.length);
    if (lap <= car.laps || car.finish !== null) return;
    const over = clamp((car.dist - lap * this.track.length) / Math.max(5, car.speed), 0, STEP);
    const now = this.time - over;
    if (car.laps >= 0 && this.mode !== 'breakaway') {
      car.lastLap = now - car.lapStart;
      if (!car.bestLap || car.lastLap < car.bestLap) car.bestLap = car.lastLap;
      this.say('lap', { car: car.id, lap, time: car.lastLap, best: car.bestLap === car.lastLap });
    }
    car.laps = lap; car.lapStart = now;
    if (this.mode !== 'breakaway' && lap >= this.laps) this.tell('finish', { car: car.id, time: now, best: car.bestLap });
  }

  // Between phones, everyone is compared at the same moment a little while ago, using the same
  // messages. Comparing my car now with yours as last heard of would put us both in front.
  workOutPlaces() {
    const when = this.online ? this.time - PLACES_LAG : this.time, whole = this.mode === 'breakaway' ? Infinity : this.laps * this.track.length;
    for (const car of this.cars) {
      const dist = car.far = this.online && car.trail.last ? car.trail.at(when).dist : car.dist;
      car.crossed = car.finish !== null && car.finish <= when ? car.finish : dist >= whole ? when - (dist - whole) / Math.max(5, car.speed) : Infinity;
    }
    const order = [...this.cars].sort((a, b) => (a.crossed === b.crossed ? 0 : a.crossed - b.crossed) || a.out - b.out || b.far - a.far);
    order.forEach((car, i) => { car.place = i + 1; });
    this.order = order;
  }

  judgeRace() {
    const people = this.cars.filter(c => c.owner !== 'bot');
    const done = people.filter(c => c.finish !== null);
    if (done.length && this.closing === null) this.tell('closing', { at: this.time + (people.length === done.length ? 2.2 : TIDY_UP) });
    if (done.length === people.length && this.closing > this.time + 2.2) this.tell('closing', { at: this.time + 2.2 });
    if (this.closing !== null && this.time >= this.closing) this.tell('end', { results: this.results() });
  }

  results() {
    const whole = this.laps * this.track.length;
    return this.order.map(car => {
      // Bots still driving are given the time they were on course for.
      let time = car.finish, guessed = false;
      if (time === null && car.owner === 'bot') { time = this.time + (whole - car.dist) / Math.max(9, car.dist / Math.max(1, this.time)); guessed = true; }
      return { id: car.id, time, best: car.bestLap || null, guessed };
    }).sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
  }

  judgeBreakaway() {
    if (this.roundOver) {
      if (this.time >= this.roundOver) this.startRound();
      return;
    }
    if (this.time < this.goAt + 1) return;
    const alive = this.cars.filter(c => !c.out);
    const lead = Math.max(...alive.map(c => c.dist)), limit = this.breakawayLimit();
    for (const car of [...alive].sort((a, b) => a.dist - b.dist)) {
      if (this.cars.filter(c => !c.out).length > 1 && lead - car.dist > limit) { this.lastOut = car.id; this.tell('out', { car: car.id }); }
    }
    const left = this.cars.filter(c => !c.out);
    if (left.length > 1) return;
    const winner = left[0], second = this.cars.find(c => c.id === this.lastOut);
    if (second) this.tell('point', { car: second.id, score: second.score + 1 });
    this.tell('point', { car: winner.id, score: winner.score + 2, won: true });
    this.roundOver = this.time + 2.4;
  }

  breakawayLimit() {
    return Math.max(BREAKAWAY.end, BREAKAWAY.start - Math.max(0, this.time - this.goAt) * BREAKAWAY.shrinkPerSecond);
  }

  startRound() {
    this.roundOver = null;
    const winner = this.cars.find(c => !c.out) || this.cars[0];
    if (this.cars.some(c => c.score >= this.target)) {
      const results = [...this.cars].sort((a, b) => b.score - a.score || a.place - b.place).map(c => ({ id: c.id, score: c.score }));
      this.tell('end', { results });
      return;
    }
    const i = this.track.safeIndex(winner.near, 4 + this.cars.length * 2, 16);
    const base = winner.dist - wrap(winner.near - i, this.track.n) * this.track.gap;
    // Whoever is doing worst starts at the front.
    const order = [...this.cars].sort((a, b) => a.score - b.score || a.id - b.id).map(c => c.id);
    this.tell('round', { round: this.round + 1, base, order, goAt: this.time + BREAKAWAY.pause });
  }

  // ---- messages between phones. tell() does something here and queues it for the rest.

  tell(type, data) {
    this.outbox.push({ type, ...data });
    this.hear({ type, ...data });
  }

  hear(message) {
    const car = this.cars.find(c => c.id === message.car);
    switch (message.type) {
      case 'take': this.taken[message.i] = this.time + PICKUP_RETURN; break;
      case 'jam': this.jams.push({ ...message, until: message.from + JAM.life }); break;
      case 'cork': {
        const late = clamp(this.time - message.from, 0, 0.5);
        this.corks.push({ ...message, s: message.s + late * CORK.speed * this.pace, x: car?.x || 0, y: car?.y || 0, z: car?.z || 0 });
        break;
      }
      case 'hit':
        this.jams = this.jams.filter(j => j.id !== message.id);
        this.corks = this.corks.filter(c => c.id !== message.id);
        break;
      case 'finish': if (car) { car.finish = message.time; car.bestLap = message.best; car.item = null; } break;
      case 'closing': this.closing = message.at; break;
      case 'out': if (car) car.out = true; break;
      case 'point': if (car) car.score = message.score; break;
      case 'round':
        this.round = message.round; this.goAt = message.goAt; this.jams = []; this.corks = [];
        this.lineUp(message.base, message.order.map(id => this.cars.find(c => c.id === id)).filter(Boolean));
        this.cars.forEach(c => { c.item = null; c.boost = 0; c.bubble = 0; c.fallen = 0; });
        break;
      case 'end': this.over = message.results; break;
      default: return;
    }
    this.say(message.type, message);
  }

  // A phone has dropped out: the host's bots take over its car.
  handOver(owner) {
    for (const car of this.cars) if (car.owner === owner) { car.owner = 'bot'; car.left = true; }
  }

  // ---- where a car is, squeezed into a short list for sending

  // Sent as it will be when the controls already pressed have taken effect.
  pack(real) {
    const r = v => Math.round(v * 100) / 100, fine = v => Math.round(v * 1000) / 1000;
    const car = this.online ? this.lookAhead(real) : real, at = Math.round((this.time + (this.online ? INPUT_LAG * STEP : 0)) * 1e4) / 1e4;
    const flags = (car.air ? 1 : 0) | (car.fallen > 0 ? 2 : 0) | (car.ghost > 0 ? 4 : 0) | (car.item ? 8 : 0);
    const list = [car.id, fine(car.x), fine(car.y), fine(car.z), fine(car.heading), r(car.vx), r(car.vy), r(car.vz), r(car.dist), r(car.steer),
      flags, r(car.spin), r(car.boost), r(car.bubble), at, car.item ? ITEM_IDS.indexOf(car.item) : -1, r(car.bestLap), this.run];
    if (!(at <= real.trail.last?.at)) real.trail.add(this.sample(list));       // judge ourselves by what we told the others
    return list;
  }

  sample([, x, y, z, heading, vx, vy, vz, dist, steer, flags, spin, , , at]) { return { at, x, y, z, heading, vx, vy, vz, dist, steer, spin, air: Boolean(flags & 1), fallen: Boolean(flags & 2) }; }

  lookAhead(car) {
    if (car.fallen > 0 || car.out) return car;
    const soon = { ...car }, mine = car.owner === this.me && car.finish === null;
    for (let k = 0; k < INPUT_LAG; k++) {
      const input = this.time + (k + 1) * STEP < this.goAt ? HANDS_OFF : (mine && this.waiting[k]) || car.input;
      stepCar(soon, input, STEP, this.track, QUIETLY);
      bumpCarIntoShapes(soon, this.track.colliders, QUIETLY);
      if (this.track.walls.length) bumpCarIntoWalls(soon, this.track.walls, QUIETLY);
    }
    return soon;
  }

  unpack(list) {
    if (!Array.isArray(list) || list.length < 18 || !list.every(Number.isFinite)) return null;
    // Straight after a rematch, a phone may still be sending where it was in the last race.
    if (list[17] !== this.run) return null;
    const car = this.cars.find(c => c.id === list[0]);
    if (!car || this.mine(car) || list[14] <= (car.trail.last?.at ?? car.trail.since) || Math.abs(list[14] - this.time) > 5) return null;
    const [, , , , , , , , , , flags, spin, boost, bubble, , item, bestLap] = list;
    // If this changes where the car ought to be, keep drawing it where it was and ease the
    // difference away, so a correction never shows as a jump.
    const { trail } = car, was = trail.last ? trail.at(this.time) : null, leapt = trail.add(this.sample(list)), now = trail.at(this.time);
    const old = car.off, off = was && !leapt && { x: was.x + old.x - now.x, y: was.y + old.y - now.y, z: was.z + old.z - now.z, heading: angleGap(now.heading, was.heading + old.heading),
      vx: was.vx + old.vx - now.vx, vz: was.vz + old.vz - now.vz, turn: old.turn, snap: false };
    car.off = off && Math.hypot(off.x, off.z) < TOO_FAR ? off : { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, turn: 0, snap: true };
    Object.assign(car, { spin, boost, bubble, bestLap, air: Boolean(flags & 1), fallen: flags & 2 ? 1 : 0, ghost: flags & 4 ? 1 : 0, item: ITEM_IDS[item] || null });
    return car;
  }

  // Someone else's car: put it where their phone says it should be by now.
  followRemote(car) {
    car.px = car.x; car.py = car.y; car.pz = car.z; car.pheading = car.heading;
    if (!car.trail.last || !car.off) return;
    // The difference is drawn in by a soft spring, so the car's speed never changes suddenly either.
    const p = car.trail.at(this.time), { off } = car, pull = (at, speed) => speed - (SPRING * SPRING * at + 2 * SPRING * speed) * STEP;
    off.vx = pull(off.x, off.vx); off.vz = pull(off.z, off.vz); off.turn = pull(off.heading, off.turn);
    off.x += off.vx * STEP; off.z += off.vz * STEP; off.heading += off.turn * STEP; off.y *= 0.88;
    car.x = p.x + off.x; car.y = p.y + off.y; car.z = p.z + off.z; car.heading = p.heading + off.heading;
    if (!car.air && !car.fallen) { const ground = this.track.groundAt(car.x, car.z, car.y, PHYSICS.stepUp); if (ground && Math.abs(ground.y - car.y) < 0.8) car.y = ground.y; }
    if (off.snap) { off.snap = false; car.px = car.x; car.py = car.y; car.pz = car.z; car.pheading = car.heading; }
    Object.assign(car, { vx: p.vx, vy: p.vy, vz: p.vz, dist: p.dist });
    car.steer += (p.steer - car.steer) * 0.3;
    const here = this.track.locate(car.x, car.z, this.track.indexAt(car.dist), 12);
    car.near = here.i; car.lat = here.lat;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    car.speed = car.vx * fx + car.vz * fz;
    car.slide = car.air ? 0 : car.vx * -fz + car.vz * fx;
    if (car.boost) car.boost = Math.max(0, car.boost - STEP);
    if (car.spin) car.spin = Math.max(0, car.spin - STEP);
  }
}
