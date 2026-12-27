// Works out a good line round a track: wide in, tight at the middle, wide out, and
// around anything in the way. The bots follow it, and the track checker uses it to
// prove that every track can be driven.
import { insideZone } from './track.js';
import { PHYSICS } from '../config.js';
import { clamp, wrap } from './maths.js';

const LANES = 11, SPREAD = 0.74, EVERY = 3;

export function racingLine(track) {
  const count = Math.floor(track.n / EVERY);
  const spot = k => wrap(Math.round((k * track.n) / count), track.n);
  const laneLat = (i, lane) => ((lane / (LANES - 1)) * 2 - 1) * SPREAD * (track.w[i] / 2);
  const px = [], pz = [], cost = [];
  for (let k = 0; k < count; k++) {
    const i = spot(k);
    px.push([]); pz.push([]); cost.push([]);
    for (let lane = 0; lane < LANES; lane++) {
      const lat = laneLat(i, lane), x = track.x[i] + track.nx[i] * lat, z = track.z[i] + track.nz[i] * lat;
      px[k].push(x); pz[k].push(z); cost[k].push(spotCost(track, i, x, z, lat));
    }
  }
  // Cheapest path from each pair of neighbouring lanes to the next, over two laps so
  // the join at the start line is smooth.
  let best = Array(LANES * LANES).fill(0);
  const from = [];
  for (let step = 0; step < count * 2; step++) {
    const a = wrap(step - 2, count), b = wrap(step - 1, count), c = wrap(step, count);
    const next = Array(LANES * LANES).fill(Infinity), back = new Uint8Array(LANES * LANES);
    for (let la = 0; la < LANES; la++) for (let lb = Math.max(0, la - 2); lb <= Math.min(LANES - 1, la + 2); lb++) {
      const so = best[la * LANES + lb];
      if (so === Infinity) continue;
      const ax = px[b][lb] - px[a][la], az = pz[b][lb] - pz[a][la], al = Math.hypot(ax, az) || 1;
      for (let lc = Math.max(0, lb - 2); lc <= Math.min(LANES - 1, lb + 2); lc++) {
        const bx = px[c][lc] - px[b][lb], bz = pz[c][lc] - pz[b][lb], bl = Math.hypot(bx, bz) || 1;
        const bend = (ax * bz - az * bx) / (al * bl) / ((al + bl) / 2);
        const total = so + cost[c][lc] + bl * 0.35 + bend * bend * 900;
        const key = lb * LANES + lc;
        if (total < next[key]) { next[key] = total; back[key] = la; }
      }
    }
    best = next; from.push(back);
  }
  let key = best.indexOf(Math.min(...best)), lb = Math.floor(key / LANES), lc = key % LANES;
  const lanes = [];
  for (let step = count * 2 - 1; step >= 0; step--) {
    lanes[step] = lc;
    const la = from[step][lb * LANES + lc];
    lc = lb; lb = la;
  }
  const coarse = Array.from({ length: count }, (_, k) => laneLat(spot(k), lanes[k + Math.floor(count / 2) >= count ? k : k + count]));
  let lat = new Float32Array(track.n);
  for (let i = 0; i < track.n; i++) {
    const f = (i / track.n) * count, k = Math.floor(f);
    lat[i] = coarse[k % count] + (coarse[(k + 1) % count] - coarse[k % count]) * (f - k);
  }
  for (let pass = 0; pass < 6; pass++) {
    const was = lat; lat = new Float32Array(track.n);
    for (let i = 0; i < track.n; i++) lat[i] = (was[wrap(i - 2, track.n)] + was[wrap(i - 1, track.n)] + was[i] + was[wrap(i + 1, track.n)] + was[wrap(i + 2, track.n)]) / 5;
  }
  const line = { lat, x: new Float32Array(track.n), z: new Float32Array(track.n), bend: new Float32Array(track.n), clear: true };
  for (let i = 0; i < track.n; i++) {
    line.x[i] = track.x[i] + track.nx[i] * lat[i];
    line.z[i] = track.z[i] + track.nz[i] * lat[i];
    if (spotCost(track, i, line.x[i], line.z[i], lat[i]) > 400) { line.clear = false; line.blockedAt ??= [Math.round(line.x[i]), Math.round(line.z[i])]; }
  }
  const D = 4;
  for (let i = 0; i < track.n; i++) {
    const a = wrap(i - D, track.n), b = wrap(i + D, track.n);
    const ax = line.x[i] - line.x[a], az = line.z[i] - line.z[a], bx = line.x[b] - line.x[i], bz = line.z[b] - line.z[i];
    line.bend[i] = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / D;
  }
  return line;
}

function spotCost(track, i, x, z, lat) {
  let cost = 0;
  const y = track.h[i] + (track.open[i] ? 1.2 : 0);          // cars are well up in the air over a gap
  for (const c of track.colliders) {
    if (y > c.y + c.h - 0.1) continue;
    const d = c.box ? boxDistance(c, x, z) : Math.hypot(x - c.x, z - c.z) - c.r;
    if (d < PHYSICS.carRadius + 0.15) cost += 500;
    else if (d < PHYSICS.carRadius + 1.2) cost += 6;
  }
  if (y < 0.3) {
    for (const zone of track.zones) if (insideZone(zone, x, z, 0.5)) cost += zone.kind === 'stick' ? 14 : 3;
    if (!track.open[i] && !track.onTable(x, z)) cost += 500;
  }
  for (const w of track.walls) {
    const ex = w.bx - w.ax, ez = w.bz - w.az;
    const t = clamp(((x - w.ax) * ex + (z - w.az) * ez) / (ex * ex + ez * ez || 1), 0, 1);
    if (Math.hypot(x - w.ax - ex * t, z - w.az - ez * t) < PHYSICS.carRadius + 0.2) cost += 500;
  }
  for (const h of track.hazards) if (h.kind === 'pulse' && Math.hypot(x - h.x, z - h.z) < h.r + 1) cost += 10;
  for (const b of track.boosts) {
    const near = Math.abs(wrap(i - b.i + track.n / 2, track.n) - track.n / 2);
    if (near < 4 && Math.abs(lat - b.lat) < b.half) cost -= 6;
  }
  return cost;
}

export function boxDistance(b, x, z) {
  const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z;
  const u = Math.abs(dx * c - dz * s) - b.hw, v = Math.abs(dx * s + dz * c) - b.hd;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v));
}

// The fastest a given car can sensibly be going at each point on the line.
export function speedPlan(track, line, spec) {
  const plan = new Float32Array(track.n);
  for (let i = 0; i < track.n; i++) {
    const bend = Math.max(line.bend[i], 1e-4);
    // Steering runs out first, then tyres.
    const steer = (spec.turn * 0.74) / bend, tyres = Math.sqrt((spec.grip * 5.6) / bend);
    plan[i] = Math.min(spec.top * PHYSICS.boostTop, steer, tyres);
  }
  for (let pass = 0; pass < 2; pass++) for (let i = track.n - 1; i >= 0; i--) {
    const after = plan[(i + 1) % track.n];
    plan[i] = Math.min(plan[i], Math.sqrt(after * after + 2 * 24 * track.gap));
  }
  return plan;
}
