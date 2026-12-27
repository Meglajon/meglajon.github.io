// Proves every track can be driven: nothing solid on the road that can't be passed, road
// always on a table, no two stretches on top of each other, and a bot gets round cleanly.
//   node tools/check-tracks.js            check
//   node tools/check-tracks.js plan.html  also draw every track from above
import { writeFileSync } from 'node:fs';
import { TRACKS } from '../js/data/tracks/index.js';
import { CARS } from '../js/data/cars.js';
import { Track, zoneWobble, hazardAt, hazardShapes } from '../js/engine/track.js';
import { racingLine, boxDistance } from '../js/engine/line.js';
import { Race } from '../js/engine/race.js';
import { STEP } from '../js/config.js';
import { wrap } from '../js/engine/maths.js';

let faults = 0;
const drawings = [];
for (const def of TRACKS) {
  const track = new Track(def), problems = [];
  const line = track.line = racingLine(track);
  if (!line.clear) problems.push(`road blocked near ${line.blockedAt}`);
  for (let i = 0; i < track.n; i += 2) {
    if (!track.open[i] && track.h[i] < 0.05) for (const side of [-0.5, 0.5]) {
      const x = track.x[i] + track.nx[i] * track.w[i] * side, z = track.z[i] + track.nz[i] * track.w[i] * side;
      if (!track.onTable(x, z)) { problems.push(`road hangs off the table at ${x.toFixed(0)},${z.toFixed(0)}`); i += 12; break; }
    }
    if (Math.abs(track.bend[i]) > 0.24) { problems.push(`very tight bend at ${track.x[i].toFixed(0)},${track.z[i].toFixed(0)}`); i += 12; continue; }
    for (let j = i + 24; j < track.n - Math.max(0, 24 - i); j += 2) {
      const d = Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]);
      if (d < (track.w[i] + track.w[j]) / 2 + 0.4 && Math.abs(track.h[i] - track.h[j]) < 1.7 && !track.open[i] && !track.open[j]) {
        problems.push(`road overlaps itself at ${track.x[i].toFixed(0)},${track.z[i].toFixed(0)}`); i += 14; break;
      }
    }
  }
  // The starting grid has to be the same for everyone.
  for (let d = -18; d <= 10; d++) {
    const p = track.pose(wrap(d, track.length)), zone = track.zones.find(z => Math.hypot(z.x - p.x, z.z - p.z) < Math.max(z.rx, z.rz) + 3);
    const near = zone || track.hazards.find(h => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].some(t => { const q = hazardAt(h, t); return Math.hypot(q.x - p.x, q.z - p.z) < 5; }));
    if (near) { problems.push(`${near.look} on the starting grid`); break; }
  }
  // Rolling things must always leave a decent way past, or they spoil the flow. (Trains are
  // meant to block the road for a moment, so they are left out.)
  for (const h of track.hazards) {
    const pulse = h.kind === 'pulse';
    if (h.kind === 'mover') continue;
    let tightest = 99;
    for (let k = 0; k < 48; k++) {
      const shapes = pulse ? [{ x: h.x, z: h.z, r: h.r - 0.95 }] : hazardShapes(h, (k / 48) * h.every);
      for (let i = 0; i < track.n; i++) {
        if (Math.hypot(track.x[i] - shapes[0].x, track.z[i] - shapes[0].z) > 14) continue;
        let clear = 0, most = 0;
        for (let lat = -track.w[i] / 2; lat <= track.w[i] / 2; lat += 0.25) {
          const x = track.x[i] + track.nx[i] * lat, z = track.z[i] + track.nz[i] * lat;
          clear = shapes.every(s => (s.box ? boxDistance(s, x, z) : Math.hypot(x - s.x, z - s.z) - s.r) > 0.95) ? clear + 0.25 : 0;
          most = Math.max(most, clear);
        }
        tightest = Math.min(tightest, most);
      }
      if (pulse) break;
    }
    if (tightest < 3.2) problems.push(`${h.look} leaves only ${tightest.toFixed(1)} of clear road`);
  }
  const onRoad = track.colliders.filter(c => {
    const at = track.nearestAnywhere(c.x, c.z), size = c.r || Math.min(c.hw, c.hd);
    return at.dist < track.w[at.i] / 2 + size - 0.4 && track.h[at.i] < 0.4 && !track.open[at.i];
  }).map(c => `${c.type}@${c.x},${c.z}`);
  if (onRoad.length) problems.push(`on the road: ${onRoad.join(' ')}`);

  const race = new Race({ track, entries: [{ id: 0, name: 'Test', car: 'pip', owner: 'bot' }], laps: 3, level: 'fierce', items: false });
  let falls = 0, bumps = 0, lost = 0, laps = [], heat = [];
  while (race.time < 200 && race.cars[0].laps < 3) {
    race.step();
    for (const e of race.events) {
      if (e.type === 'fall') { falls++; heat.push([race.cars[0].x, race.cars[0].z]); }
      if (e.type === 'back') lost++;
      if (e.type === 'bump' && e.hard > 5) { bumps++; heat.push([race.cars[0].x, race.cars[0].z]); }
      if (e.type === 'lap') laps.push(e.time.toFixed(2));
    }
    race.events.length = 0;
    if (!drawings.path) drawings.path = [];
    if (Math.round(race.time / STEP) % 6 === 0) drawings.path.push([race.cars[0].x, race.cars[0].z]);
  }
  // Slower speeds must clear every jump too.
  for (const speed of ['steady', 'quick']) {
    const slow = new Race({ track, speed, entries: [{ id: 0, name: 'Test', car: 'pip', owner: 'bot' }], laps: 3, level: 'fierce', items: false });
    let fell = 0;
    while (slow.time < 200 && slow.cars[0].laps < 3) { slow.step(); fell += slow.events.filter(e => e.type === 'fall').length; slow.events.length = 0; }
    if (fell || slow.cars[0].laps < 3) problems.push(`trouble at ${speed} speed: ${fell} falls`);
    laps.push(`${speed} ${slow.cars[0].bestLap.toFixed(1)}`);
  }
  if (laps.length < 5) problems.push('the test driver never finished');
  if (falls) problems.push(`the test driver fell off ${falls} times`);
  faults += problems.length;
  console.log(`${def.name.padEnd(20)} ${track.length.toFixed(0)} long  laps ${laps.join(' ')}  bumps ${bumps}  put back ${lost}  ${problems.length ? '\n   ! ' + problems.join('\n   ! ') : 'ok'}`);
  drawings.push(draw(track, drawings.path, heat)); drawings.path = null;
}
if (process.argv[2]) writeFileSync(process.argv[2], `<body style="margin:0;background:#222;display:grid;grid-template-columns:1fr 1fr;gap:6px">${drawings.join('')}</body>`);
process.exitCode = faults ? 1 : 0;

function draw(track, path, heat) {
  const poly = (pts, style) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" ${style}/>`;
  const out = [];
  for (const t of track.tables) out.push(poly(t, 'fill="#efe3cc"'));
  for (const h of track.holes) out.push(poly(h, 'fill="#335"'));
  for (let i = 0; i < track.n; i++) {
    const j = wrap(i + 1, track.n);
    if (track.open[i]) continue;
    out.push(`<line x1="${track.x[i]}" y1="${track.z[i]}" x2="${track.x[j]}" y2="${track.z[j]}" stroke="hsl(${200 - track.h[i] * 60} 50% 60%)" stroke-width="${track.w[i]}"/>`);
  }
  for (const w of track.walls) out.push(`<line x1="${w.ax}" y1="${w.az}" x2="${w.bx}" y2="${w.bz}" stroke="#a33" stroke-width=".6"/>`);
  for (const z of track.zones) out.push(poly(Array.from({ length: 24 }, (_, k) => {
    const a = (k / 24) * Math.PI * 2, r = zoneWobble(z, a), u = Math.cos(a) * z.rx * r, v = Math.sin(a) * z.rz * r;
    return [z.x + u * Math.cos(z.rot) - v * Math.sin(z.rot), z.z + u * Math.sin(z.rot) + v * Math.cos(z.rot)];
  }), `fill="${z.kind === 'slip' ? '#7df' : '#a50'}" opacity=".7"`));
  for (const c of track.colliders) {
    out.push(c.box ? `<rect x="${-c.hw}" y="${-c.hd}" width="${c.hw * 2}" height="${c.hd * 2}" transform="translate(${c.x} ${c.z}) rotate(${-c.rot * 57.2958})" fill="#c66"/>` : `<circle cx="${c.x}" cy="${c.z}" r="${c.r}" fill="#c66"/>`);
    out.push(`<text x="${c.x}" y="${c.z}" font-size="1.8" text-anchor="middle">${c.type}</text>`);
  }
  for (const h of track.hazards) for (let t = 0; t < 12; t += 0.5) { const p = hazardAt(h, t); out.push(`<circle cx="${p.x}" cy="${p.z}" r="${h.r || 1}" fill="none" stroke="#f0f" stroke-width=".25"/>`); }
  for (const b of track.boosts) out.push(`<circle cx="${b.x}" cy="${b.z}" r="1.4" fill="#fd0"/>`);
  for (const p of track.pickups) out.push(`<circle cx="${p.x}" cy="${p.z}" r=".7" fill="#0a0"/>`);
  out.push(`<polyline points="${path.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="#000" stroke-width=".25"/>`);
  for (const p of heat) out.push(`<circle cx="${p[0]}" cy="${p[1]}" r="1" fill="none" stroke="red" stroke-width=".5"/>`);
  out.push(`<circle cx="${track.x[0]}" cy="${track.z[0]}" r="1.6" fill="#0f0"/><text x="-70" y="-50" font-size="4" fill="#fff">${track.def.name}</text>`);
  return `<svg viewBox="-76 -56 152 112">${out.join('')}</svg>`;
}
