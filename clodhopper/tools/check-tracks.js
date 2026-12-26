// Rides every built-in and shared track with a computer rider, to prove each can be finished.
//   npm run check   says which tracks can be finished, and how fast
//   npm run pace    also saves the rides, which become the pace rider in the game
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Bike, DT } from '../js/bike.js';
import { Track, readLayout } from '../js/track.js';
import { TRACKS } from '../data/tracks.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function steer(bike, track, cap) {
  const input = { gas: 0, brake: 0, lean: 0 };
  if (bike.grounded) {
    input.gas = bike.vx < cap ? 1 : 0;
    if (bike.vx > cap + 1.5) input.brake = 1;
    const tilt = wrap(bike.angle - track.slope(bike.x));
    if (tilt > 0.35) input.lean = -1;
    if (tilt < -0.35) input.lean = 1;
    return input;
  }
  let { x, y, vx, vy } = bike;
  for (let i = 0; i < 200 && y > track.height(x) + 0.75; i++) { x += vx * 0.02; y += vy * 0.02; vy -= 0.24; }
  const want = wrap(track.slope(x) - bike.angle) - bike.spin * 0.22;
  if (Math.abs(want) > 0.07) input.lean = Math.sign(want);
  input.gas = 1;
  return input;
}

function ride(track, caps) {
  const bike = new Bike(track), path = [];
  for (let tick = 0; tick < 240 * 150; tick++) {
    if (tick % 20 === 0) path.push(+bike.x.toFixed(2), +bike.y.toFixed(2), +bike.angle.toFixed(2));
    const piece = track.pieceAt(bike.x + 1);
    bike.step(steer(bike, track, piece < 0 ? 30 : caps[piece]));
    if (bike.crashed) return { reached: bike.x };
    if (bike.x >= track.finish) return { reached: track.finish, time: tick * DT, path };
  }
  return { reached: bike.x };
}

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const better = (a, b) => (a.time || b.time ? (a.time || 1e9) < (b.time || 1e9) : a.reached > b.reached);

function bestRide(track, tries) {
  let caps = track.pieces.map(() => 12), best = ride(track, caps);
  for (const c of [8, 10, 14, 16, 18, 24]) {
    const test = track.pieces.map(() => c), result = ride(track, test);
    if (better(result, best)) { best = result; caps = test; }
  }
  for (let i = 0; i < tries; i++) {
    const test = caps.map(c => (random() < 0.2 ? 5 + random() * 20 : c)), result = ride(track, test);
    if (better(result, best)) { best = result; caps = test; }
  }
  return best;
}

const write = process.argv.includes('--write'), pace = {};
let failed = 0;
const report = (name, layout, tries) => {
  const pieces = readLayout(layout);
  if (!pieces) { failed++; console.log(`BAD LAYOUT  ${name}`); return null; }
  const track = new Track(pieces), best = bestRide(track, tries);
  if (!best.time) failed++;
  console.log(best.time ? `ok   ${best.time.toFixed(2)}s` : `stuck at ${best.reached.toFixed(0)} m`,
    ` ${name}, ${track.finish} m`);
  return best;
};
for (const t of TRACKS) {
  const best = report(t.name, t.layout, 700);
  if (best?.time) pace[t.id] = { time: +best.time.toFixed(2), path: best.path };
}
const folder = new URL('../tracks/', import.meta.url);
for (const file of readdirSync(folder).filter(f => f.endsWith('.json'))) {
  const t = JSON.parse(readFileSync(new URL(file, folder)));
  report(`${t.name} (${file})`, t.layout, 200);
}
if (write) writeFileSync(new URL('../data/pace.json', import.meta.url), JSON.stringify(pace));
process.exitCode = failed ? 1 : 0;
