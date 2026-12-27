// Where a car has been and where it is heading, pieced together from the messages its phone
// sends. Between two messages the car follows a smooth curve through both. Past the newest one
// it is assumed to carry on along the road, which is right far more often than a straight line.
import { PHYSICS } from '../config.js';
import { clamp, lerp, angleGap } from './maths.js';

const KEEP = 1.5;                        // seconds of history
const SURE = 0.4, SETTLE = 0.4;          // guess freely this far ahead, then roll gently to a stop
const LEAP = 3, FASTEST = 34;            // further than this between messages means it was put back

export class Trail {
  constructor(track) { this.track = track; this.clear(); }
  clear(since = -Infinity) { this.list = []; this.since = since; }
  get last() { return this.list[this.list.length - 1]; }

  // Returns true if the car has been picked up and put down somewhere else.
  add(sample) {
    const last = this.last;
    const leapt = Boolean(last) && Math.hypot(sample.x - last.x, sample.z - last.z) > LEAP + FASTEST * (sample.at - last.at);
    if (leapt) this.list = [];
    this.list.push(sample);
    while (this.list.length > 2 && this.list[1].at < sample.at - KEEP) this.list.shift();
    return leapt;
  }

  at(time) {
    const { list } = this;
    if (time >= this.last.at) return this.guess(this.last, time - this.last.at);
    let i = list.length - 1;
    while (i > 0 && list[i - 1].at > time) i--;
    return i ? between(list[i - 1], list[i], time) : list[0];
  }

  guess(from, age) {
    if (age > SURE) age = SURE + SETTLE * (1 - Math.exp((SURE - age) / SETTLE));
    const road = (from.road ||= this.onRoad(from));
    const ahead = age * road.along;
    if (road.off || from.air || from.spin > 0 || from.fallen) {
      const drop = from.air || from.fallen ? from.vy * age - PHYSICS.gravity * age * age * 0.5 : 0;
      return { ...from, x: from.x + from.vx * age, y: from.y + drop, z: from.z + from.vz * age, dist: from.dist + ahead };
    }
    const fade = Math.exp(-age / 0.35), lat = road.lat + road.across * 0.35 * (1 - fade);
    const a = road.start, b = this.spot(from.dist + ahead, lat), turned = angleGap(a.heading, b.heading), c = Math.cos(turned), s = Math.sin(turned);
    return { ...from, x: from.x + b.x - a.x, z: from.z + b.z - a.z, dist: from.dist + ahead, heading: from.heading + turned - road.skew * (1 - fade),
      vx: from.vx * c + from.vz * s, vz: from.vz * c - from.vx * s };
  }

  // How a car is moving compared with the road under it.
  onRoad({ x, z, vx, vz, dist, heading }) {
    const { track } = this, i = track.indexAt(dist), lat = (x - track.x[i]) * track.nx[i] + (z - track.z[i]) * track.nz[i];
    const start = this.spot(dist, lat), before = this.spot(dist - 1, lat), after = this.spot(dist + 1, lat);
    const stretch = clamp(Math.hypot(after.x - before.x, after.z - before.z) / 2, 0.4, 2);      // the inside of a bend is shorter
    const tx = Math.sin(start.heading), tz = Math.cos(start.heading), speed = vx * tx + vz * tz;
    return { lat, start, along: speed / stretch, across: vx * track.nx[i] + vz * track.nz[i], skew: angleGap(start.heading, heading),
      off: Math.abs(lat) > track.w[i] / 2 + 2 || speed < 3 };
  }

  spot(s, lat) {
    const { track } = this, f = s / track.gap, k = Math.floor(f), u = f - k, n = track.n, i = ((k % n) + n) % n, j = (i + 1) % n;
    const mix = list => lerp(list[i], list[j], u);
    return { x: mix(track.x) + mix(track.nx) * lat, z: mix(track.z) + mix(track.nz) * lat, heading: Math.atan2(mix(track.tx), mix(track.tz)) };
  }
}

// A curve that leaves `a` and arrives at `b` at the right speeds.
function between(a, b, time) {
  const gap = b.at - a.at, u = (time - a.at) / gap, u2 = u * u, u3 = u2 * u;
  const curve = (p, v, q, w) => p * (2 * u3 - 3 * u2 + 1) + v * gap * (u3 - 2 * u2 + u) + q * (3 * u2 - 2 * u3) + w * gap * (u3 - u2);
  return { ...(u < 0.5 ? a : b), x: curve(a.x, a.vx, b.x, b.vx), y: curve(a.y, a.vy, b.y, b.vy), z: curve(a.z, a.vz, b.z, b.vz),
    vx: lerp(a.vx, b.vx, u), vy: lerp(a.vy, b.vy, u), vz: lerp(a.vz, b.vz, u), dist: lerp(a.dist, b.dist, u), steer: lerp(a.steer, b.steer, u), heading: a.heading + angleGap(a.heading, b.heading) * u };
}
