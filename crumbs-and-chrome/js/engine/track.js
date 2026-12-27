// Turns a track description from js/data/tracks into something you can drive on:
// a road sampled every unit, tables with edges to fall off, and things to hit.
import { clamp, lerp, wrap, insidePolygon, TAU } from './maths.js';
import { footprint } from '../data/props.js';

const CELL = 4;
const cellKey = (x, z) => Math.round(x / CELL) * 1000 + Math.round(z / CELL);

export class Track {
  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.sampleRoad(def.road, def.width || 8);
    this.tables = def.tables;
    this.holes = def.holes || [];
    this.zones = (def.zones || []).map(z => ({ rot: 0, rz: z.rx, ...z }));
    this.hazards = def.hazards || [];
    this.props = def.props;
    this.colliders = this.props.map(p => footprint(p)).filter(Boolean);
    this.walls = [];
    for (const loop of def.walls || []) {
      loop.forEach((a, i) => {
        const b = loop[(i + 1) % loop.length];
        this.walls.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1] });
      });
    }
    this.boosts = (def.boosts || []).map(([at, lat = 0]) => {
      const i = this.indexAt(at * this.length);
      return { i, s: i * this.gap, lat, x: this.x[i] + this.nx[i] * lat, z: this.z[i] + this.nz[i] * lat,
               rot: Math.atan2(this.tx[i], this.tz[i]), half: 1.7, long: 2.6 };
    });
    // Each row of pick-ups spreads three across the road.
    this.pickups = (def.pickups || []).flatMap(at => {
      const i = this.indexAt(at * this.length);
      return [-0.55, 0, 0.55].map(f => {
        const lat = (f * this.w[i]) / 2;
        return { x: this.x[i] + this.nx[i] * lat, z: this.z[i] + this.nz[i] * lat, y: this.h[i] };
      });
    });
  }

  // A smooth closed curve through the control points, then even samples along it.
  // A control point is [x, z] or [x, z, { h: height, w: width, gap: true }].
  // Height and width change steadily between points; a gap has no road until the next point.
  sampleRoad(points, width) {
    const n = points.length;
    const at = i => points[wrap(i, n)];
    const fine = [];
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const a = p1[2] || {}, b = p2[2] || {};
      const knot = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1e-3;
      const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
      const steps = 40;
      for (let k = 0; k < steps; k++) {
        const u = k / steps, t = lerp(t1, t2, u);
        const curve = d => {
          const A1 = (p0[d] * (t1 - t) + p1[d] * t) / t1;
          const A2 = (p1[d] * (t2 - t) + p2[d] * (t - t1)) / (t2 - t1);
          const A3 = (p2[d] * (t3 - t) + p3[d] * (t - t2)) / (t3 - t2);
          const B1 = (A1 * (t2 - t) + A2 * t) / t2;
          const B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1);
          return (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1);
        };
        fine.push({ x: curve(0), z: curve(1), h: lerp(a.h || 0, b.h || 0, u),
                    w: lerp(a.w || width, b.w || width, u), gap: Boolean(a.gap) });
      }
    }
    const along = [0];
    for (let i = 0; i < fine.length; i++) {
      const p = fine[i], q = fine[(i + 1) % fine.length];
      along.push(along[i] + Math.hypot(q.x - p.x, q.z - p.z));
    }
    this.length = along[fine.length];
    this.n = Math.round(this.length);
    this.gap = this.length / this.n;
    for (const name of ['x', 'z', 'h', 'w', 'tx', 'tz', 'nx', 'nz', 'bend', 'slope']) this[name] = new Float32Array(this.n);
    this.open = new Uint8Array(this.n);           // 1 where the road is missing
    for (let i = 0, f = 0; i < this.n; i++) {
      const s = i * this.gap;
      while (along[f + 1] < s) f++;
      const u = (s - along[f]) / (along[f + 1] - along[f] || 1);
      const p = fine[f], q = fine[(f + 1) % fine.length];
      this.x[i] = lerp(p.x, q.x, u); this.z[i] = lerp(p.z, q.z, u);
      this.h[i] = lerp(p.h, q.h, u); this.w[i] = lerp(p.w, q.w, u);
      this.open[i] = p.gap ? 1 : 0;
    }
    for (let i = 0; i < this.n; i++) {
      const a = wrap(i - 1, this.n), b = wrap(i + 1, this.n);
      const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], d = Math.hypot(dx, dz) || 1;
      this.tx[i] = dx / d; this.tz[i] = dz / d;
      this.nx[i] = -dz / d; this.nz[i] = dx / d;   // points to the driver's right
    }
    for (let i = 0; i < this.n; i++) {
      const a = wrap(i - 2, this.n), b = wrap(i + 2, this.n);
      const turn = this.tx[a] * this.tz[b] - this.tz[a] * this.tx[b];
      this.bend[i] = Math.asin(clamp(turn, -1, 1)) / (4 * this.gap);   // positive bends right
      this.slope[i] = this.open[i] ? 0 : (this.h[wrap(i + 1, this.n)] - this.h[i]) / this.gap;
    }
    // Raised road, filed by position so crossing over and under yourself works.
    this.raised = new Map();
    for (let i = 0; i < this.n; i++) {
      if (this.h[i] < 0.02 || this.open[i]) continue;
      const key = cellKey(this.x[i], this.z[i]);
      if (!this.raised.has(key)) this.raised.set(key, []);
      this.raised.get(key).push(i);
    }
  }

  indexAt(s) { return wrap(Math.round(s / this.gap), this.n); }

  // Nearest point on the road, looking only a little way either side of where the car
  // last was. That is what stops anyone cutting straight across the table.
  locate(x, z, near, reach = 7) {
    let best = near, bestD = Infinity;
    for (let k = -reach; k <= reach; k++) {
      const i = wrap(near + k, this.n);
      const d = (x - this.x[i]) ** 2 + (z - this.z[i]) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    const dx = x - this.x[best], dz = z - this.z[best];
    return { i: best, s: best * this.gap + clamp(dx * this.tx[best] + dz * this.tz[best], -1, 1),
             lat: dx * this.nx[best] + dz * this.nz[best], dist: Math.sqrt(bestD) };
  }

  nearestAnywhere(x, z) { return this.locate(x, z, 0, Math.ceil(this.n / 2)); }

  onTable(x, z) {
    if (!this.tables.some(t => insidePolygon(t, x, z))) return false;
    return !this.holes.some(h => insidePolygon(h, x, z));
  }

  // The highest thing underneath a car at height y. Returns { y, raised } or null for thin air.
  groundAt(x, z, y, stepUp) {
    let top = null;
    if (this.raised.size) {
      const cx = Math.round(x / CELL), cz = Math.round(z / CELL);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const list = this.raised.get((cx + a) * 1000 + cz + b);
        if (!list) continue;
        for (const i of list) {
          const dx = x - this.x[i], dz = z - this.z[i];
          const along = dx * this.tx[i] + dz * this.tz[i];
          if (along < -0.6 * this.gap || along > 0.6 * this.gap) continue;
          if (Math.abs(dx * this.nx[i] + dz * this.nz[i]) > this.w[i] / 2 + 0.3) continue;
          const h = this.h[i] + this.slope[i] * along;
          if (h <= y + stepUp && (!top || h > top.y)) top = { y: h, raised: true, i };
        }
      }
    }
    if ((!top || top.y < 0) && y > -stepUp && this.onTable(x, z)) top = { y: 0, raised: false };
    return top;
  }

  zoneAt(x, z) {
    for (const zone of this.zones) if (insideZone(zone, x, z)) return zone;
    return null;
  }

  boostAt(x, z) {
    return this.boosts.find(b => {
      const dx = x - b.x, dz = z - b.z, i = b.i;
      return Math.abs(dx * this.tx[i] + dz * this.tz[i]) < b.long / 2 + 0.5 && Math.abs(dx * this.nx[i] + dz * this.nz[i]) < b.half + 0.3;
    });
  }

  // Somewhere sensible to put a car back: solid road with enough run-up for any jump.
  safeIndex(i, behind = 3, ahead = 20) {
    for (let k = 0; k < this.n; k++) {
      const j = wrap(i - k, this.n);
      let ok = true;
      for (let a = -behind; a <= ahead && ok; a++) if (this.open[wrap(j + a, this.n)]) ok = false;
      if (ok && this.hazards.every(h => h.kind !== 'pulse' || Math.hypot(h.x - this.x[j], h.z - this.z[j]) > h.r + 3)) return j;
    }
    return i;
  }

  // A gently averaged point on the road, exact to any fraction of a unit. pose() snaps to the
  // nearest sample, which is fine for placing a car but would make a slow camera judder.
  glide(s, spread = 9) {
    let x = 0, z = 0;
    for (let k = -2; k <= 2; k++) {
      const f = wrap(s + (k * spread) / 2, this.length) / this.gap, i = Math.floor(f) % this.n, j = (i + 1) % this.n, u = f - Math.floor(f);
      x += lerp(this.x[i], this.x[j], u) / 5; z += lerp(this.z[i], this.z[j], u) / 5;
    }
    return { x, z };
  }

  pose(s, lat = 0) {
    const i = this.indexAt(s);
    return { i, x: this.x[i] + this.nx[i] * lat, z: this.z[i] + this.nz[i] * lat, y: this.h[i],
             heading: Math.atan2(this.tx[i], this.tz[i]) };
  }
}

export function insideZone(zone, x, z, grow = 0) {
  const dx = x - zone.x, dz = z - zone.z, c = Math.cos(zone.rot), s = Math.sin(zone.rot);
  const u = dx * c + dz * s, v = -dx * s + dz * c;
  // The wobble matches the outline drawn by render/trackmesh.js.
  const reach = zoneWobble(zone, Math.atan2(v / zone.rz, u / zone.rx));
  return Math.hypot(u / (zone.rx * reach + grow), v / (zone.rz * reach + grow)) < 1;
}

export const zoneWobble = (zone, a) =>
  1 + 0.07 * Math.sin(a * 3 + zone.x) + 0.05 * Math.sin(a * 5 + zone.z) - 0.04 * Math.cos(a * 2 + zone.x);

// Where a moving hazard is at a given race time. Everyone works this out for
// themselves from the shared clock, so nothing about hazards is ever sent.
export function hazardAt(hazard, time) {
  const t = time + (hazard.offset || 0);
  if (hazard.kind === 'slide') {                       // back and forth between two spots
    const wave = Math.sin((t / hazard.every) * TAU);
    const f = (wave + 1) / 2;
    return { x: lerp(hazard.x, hazard.x2, f), z: lerp(hazard.z, hazard.z2, f), rot: hazard.rot || 0,
             roll: f * Math.hypot(hazard.x2 - hazard.x, hazard.z2 - hazard.z), on: true };
  }
  if (hazard.kind === 'mover') {                       // round and round a loop
    const path = (hazard.track ||= makeLoop(hazard.path));
    return { ...pointOnLoop(path, wrap(t * hazard.speed, path.length)), on: true, travelled: t * hazard.speed };
  }
  if (hazard.kind === 'pulse') {                       // on for a while, then off
    const phase = wrap(t, hazard.every) / hazard.every;
    const on = phase < hazard.share;
    return { x: hazard.x, z: hazard.z, rot: hazard.rot || 0, on, phase, warn: !on && phase > 1 - 0.7 / hazard.every };
  }
  return { x: hazard.x, z: hazard.z, rot: hazard.rot || 0, on: true };
}

function makeLoop(points) {
  const road = Object.create(Track.prototype);
  road.sampleRoad(points, 1);
  return road;
}
export function pointOnLoop(loop, s) {
  const f = wrap(s, loop.length) / loop.gap, i = Math.floor(f) % loop.n, j = (i + 1) % loop.n, u = f - Math.floor(f);
  return { x: lerp(loop.x[i], loop.x[j], u), z: lerp(loop.z[i], loop.z[j], u), rot: Math.atan2(loop.tx[i], loop.tz[i]) };
}

// The solid shapes a hazard is made of right now.
export function hazardShapes(hazard, time) {
  const now = hazardAt(hazard, time);
  if (!now.on) return [];
  if (hazard.kind === 'mover') {
    return Array.from({ length: hazard.cars || 1 }, (_, k) => {
      const p = pointOnLoop(hazard.track, now.travelled - k * (hazard.spacing || 5));
      return { box: true, x: p.x, z: p.z, rot: p.rot, hw: hazard.w / 2, hd: hazard.d / 2, y: 0, h: 3, hazard };
    });
  }
  if (hazard.kind === 'slide') {
    return [hazard.r ? { x: now.x, z: now.z, r: hazard.r, y: 0, h: 3, hazard }
      : { box: true, x: now.x, z: now.z, rot: now.rot, hw: hazard.w / 2, hd: hazard.d / 2, y: 0, h: 3, hazard }];
  }
  return [];
}
