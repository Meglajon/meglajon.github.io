// A computer rider. It checks that tracks can be finished, sets the pace on the built-in
// ones, and tests yours in the editor.
import { Bike, DT, REACH } from './bike.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// What the robot does this instant. cap is the speed it aims for.
function steer(bike, track, cap) {
  const input = { gas: 0, brake: 0, lean: 0 };
  if (bike.loop === 1 || bike.loop === 2) return { gas: 1, brake: 0, lean: 0 };
  const g = bike.flip, ground = g < 0 ? track.under : track;
  if (bike.grounded) {
    input.gas = bike.vx < cap ? 1 : 0;
    if (bike.vx > cap + 1.5) input.brake = 1;
    const tilt = wrap(bike.angle - ground.slope(bike.x));
    if (tilt > 0.35) input.lean = -1;
    if (tilt < -0.35) input.lean = 1;
    return input;
  }
  let { x, vx } = bike, y = g * bike.y, vy = g * bike.vy;
  for (let i = 0; i < 200 && y > ground.height(x) + 0.75; i++) { x += vx * 0.02; y += vy * 0.02; vy -= 0.24; }
  const want = wrap(ground.slope(x) - bike.angle) - bike.spin * 0.22;
  if (Math.abs(want) > 0.07) input.lean = Math.sign(want);
  input.gas = 1;
  return input;
}

// One attempt. caps holds a target speed for each piece.
export function robotRide(track, caps) {
  const bike = new Bike(track), path = [], stars = new Set();
  for (let tick = 0; tick < 240 * 150; tick++) {
    if (tick % 20 === 0) path.push(+bike.x.toFixed(2), +bike.y.toFixed(2), +bike.angle.toFixed(2));
    const piece = track.pieceAt(bike.x + 1);
    bike.step(steer(bike, track, piece < 0 ? 30 : caps[piece]));
    track.stars.forEach((s, i) => { if (Math.hypot(s.x - bike.x, s.y - bike.y) < REACH) stars.add(i); });
    if (bike.crashed) return { reached: bike.x };
    if (bike.x >= track.finish) return { reached: track.finish, time: tick * DT, path, stars };
  }
  return { reached: bike.x };
}

const better = (a, b) => (a.time || b.time ? (a.time || 1e9) < (b.time || 1e9) : a.reached > b.reached);

// Keeps trying different speeds. quick stops at the first finish.
export function robotBest(track, tries, { quick = false, random = Math.random, seen } = {}) {
  let caps = null, best = { reached: 0 };
  const go = test => {
    const result = robotRide(track, test);
    if (result.time && seen) result.stars.forEach(i => seen.add(i));
    if (!caps || better(result, best)) { best = result; caps = test; }
  };
  for (const c of [12, 8, 10, 14, 16, 18, 24]) { go(track.pieces.map(() => c)); if (quick && best.time) return best; }
  for (let i = 0; i < tries; i++) {
    go(caps.map(c => (random() < 0.2 ? 5 + random() * 20 : c)));
    if (quick && best.time) return best;
  }
  return best;
}
