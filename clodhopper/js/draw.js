// Everything painted on the canvas: sky, ground, bikes, dust.
import { STEP } from './track.js';
import { WHEEL, ANCHORS } from './bike.js';
import { THEMES, roadside, chance } from './scenery.js';

export function drawWorld(c, w, h, view, scene) {
  const T = THEMES[scene.theme] || THEMES.farm, { track } = scene, m = view.scale;
  const sx = x => (x - view.x) * m + w / 2, sy = y => h * view.level - (y - view.y) * m;
  const left = view.x - w / 2 / m, right = view.x + w / 2 / m;

  const sky = c.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, T.sky[0]); sky.addColorStop(1, T.sky[1]);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  if (scene.theme === 'night') {
    c.fillStyle = '#ffffffaa';
    for (let i = 0; i < 60; i++) c.fillRect(chance(i) * w, chance(i + 90) * h * 0.55, 1.6, 1.6);
  }
  c.fillStyle = T.sun; c.beginPath(); c.arc(w * 0.8, h * 0.2, Math.min(w, h) * 0.075, 0, 7); c.fill();
  if (scene.theme !== 'night') {
    c.fillStyle = '#ffffffb0';
    for (let i = 0; i < 6; i++) {
      const x = ((chance(i) * 1.6 * w - view.x * 3) % (w * 1.6) + w * 1.6) % (w * 1.6) - w * 0.3, y = h * (0.08 + chance(i + 9) * 0.26), r = 13 + chance(i + 4) * 15;
      c.beginPath(); c.ellipse(x, y, r * 2.4, r * 0.55, 0, 0, 7); c.ellipse(x - r * 0.4, y - r * 0.4, r, r * 0.7, 0, 0, 7); c.ellipse(x + r * 0.7, y - r * 0.25, r * 0.8, r * 0.5, 0, 0, 7); c.fill();
    }
  }
  const hills = (colour, drift, base, tall, wide, seed) => {
    c.fillStyle = colour; c.beginPath(); c.moveTo(0, h);
    const flat = scene.theme === 'beach' && seed === 1;
    for (let x = 0; x <= w + 12; x += 12) {
      const p = (x + view.x * drift) / wide + seed;
      c.lineTo(x, h * base + view.y * drift * 0.3 - (flat ? 0 : (Math.sin(p) + Math.sin(p * 2.3 + seed) * 0.5) * tall));
    }
    c.lineTo(w, h); c.fill();
  };
  hills(blendColour(T.far, T.sky[1], 0.55), 1.4, view.level - 0.17, 44, 260, 2);
  hills(T.far, 3, view.level - 0.1, 30, 170, 1);
  hills(blendColour(T.near, T.far, 0.55), 6, view.level - 0.045, 20, 120, 4);
  // A middle distance of trees and stands, smaller and hazier than the ones by the track
  const mid = m * 0.42, drift = 0.36, base = h * (view.level + 0.015) + view.y * m * 0.12;
  c.save(); c.globalAlpha = 0.72;
  const first = Math.floor((view.x * drift * m - w) / (5.5 * mid)), last = Math.ceil((view.x * drift * m + w) / (5.5 * mid));
  for (let i = first; i <= last; i++) {
    if (chance(i + 400) < 0.3) continue;
    const item = roadside(scene.theme, i + 900), x = i * 5.5 * mid + chance(i + 33) * 60 - view.x * drift * m + w / 2;
    if (x < -90 || x > w + 90) continue;
    c.save(); c.translate(x, base + 5); c.scale(mid, -mid); item.draw(c, item.k); c.restore();
  }
  c.restore();
  const haze = c.createLinearGradient(0, base - h * 0.16, 0, base);
  haze.addColorStop(0, T.sky[1] + '00'); haze.addColorStop(1, T.sky[1] + '55');
  c.fillStyle = haze; c.fillRect(0, base - h * 0.16, w, h * 0.16);
  c.fillStyle = T.near; c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w + 14; x += 14) c.lineTo(x, base + Math.sin((x + view.x * m * 0.5) / 90) * 4);
  c.lineTo(w, h); c.fill();

  for (let i = Math.floor(left / 7) - 1; i * 7 < right + 6; i++) {
    const item = roadside(scene.theme, i);
    if (item.x < -4) continue;
    c.save(); c.translate(sx(item.x), sy(Math.min(track.height(item.x - 0.8), track.height(item.x + 0.8)) + 0.28));
    c.scale(m, -m); item.draw(c, item.k); c.restore();
  }

  drawGate(c, sx, sy, m, track, track.finish);

  const from = Math.max(0, Math.floor(left / STEP) - 2), to = Math.min(track.ys.length - 1, Math.ceil(right / STEP) + 2);
  const layer = (colour, depth, smooth) => {
    c.fillStyle = colour; c.beginPath(); c.moveTo(Math.min(0, sx(from * STEP)) - 5, h + 5);
    if (from === 0) c.lineTo(-5, sy(track.ys[0] * smooth - depth));
    for (let i = from; i <= to; i++) c.lineTo(sx(i * STEP), sy(track.ys[i] * smooth - depth + (depth ? Math.sin(i * 0.11 + depth) * 0.12 : 0)));
    c.lineTo(w + 5, sy(track.ys[to] * smooth - depth)); c.lineTo(w + 5, h + 5); c.fill();
  };
  const line = (colour, width, drop) => {
    c.strokeStyle = colour; c.lineWidth = width * m; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(-9, sy(track.ys[from] - drop));
    for (let i = from; i <= to; i++) c.lineTo(sx(i * STEP), sy(track.ys[i] - drop));
    c.lineTo(w + 9, sy(track.ys[to] - drop)); c.stroke();
  };
  // The riding surface has width: a verge behind, the packed dirt with ruts, then the cut face.
  layer(T.soil, 0, 1);
  line(T.tuft, 0.34, -0.5);
  line(blendColour(T.edge, '#ffffff', 0.12), 0.42, -0.3); line(T.edge, 0.42, -0.06);
  line(blendColour(T.edge, T.soil, 0.55), 0.07, -0.2); line(blendColour(T.edge, T.soil, 0.55), 0.09, 0.03);
  layer(T.deep, 1.3, 1); layer(T.deeper, 3.4, 1);
  line(blendColour(T.edge, '#ffffff', 0.35), 0.05, 0.2);
  const deepShade = c.createLinearGradient(0, h * 0.62, 0, h); deepShade.addColorStop(0, '#00000000'); deepShade.addColorStop(1, '#00000055');
  c.fillStyle = deepShade; c.fillRect(0, h * 0.62, w, h * 0.38);
  for (let i = Math.floor(left * 1.6); i < right * 1.6; i++) {
    const x = i / 1.6, d = 0.7 + chance(i) * 4, r = (0.06 + chance(i + 3) * 0.13) * m;
    if (x < 0) continue;
    c.fillStyle = '#ffffff1c'; c.beginPath(); c.ellipse(sx(x), sy(track.height(x) - d), r * 1.4, r, 0, 0, 7); c.fill();
    if (chance(i + 70) > 0.62) {
      c.strokeStyle = T.tuft; c.lineWidth = 0.05 * m; const y = track.height(x) + 0.5;
      for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(sx(x + k * 0.05), sy(y - 0.03)); c.lineTo(sx(x + k * 0.16), sy(y + 0.24)); c.stroke(); }
    }
  }
  for (const s of track.spans) {
    if (s.piece.type !== 'm' || s.end < left || s.x > right) continue;
    c.fillStyle = '#3b2212'; c.beginPath(); c.ellipse(sx((s.x + s.end) / 2), sy(s.level + 0.1), (s.end - s.x) / 2 * m, 0.34 * m, 0, 0, 7); c.fill();
    c.fillStyle = '#7b5636'; c.beginPath(); c.ellipse(sx((s.x + s.end) / 2 - s.piece.len * 0.1), sy(s.level + 0.2), (s.end - s.x) / 4 * m, 0.06 * m, 0, 0, 7); c.fill();
  }
  for (const s of track.spans) {
    if (s.end < left || s.x > right) continue;
    if (s.piece.type === 'z') {
      c.fillStyle = '#240f07'; c.beginPath(); c.moveTo(sx(s.x + 0.2), sy(s.level + 0.42)); c.lineTo(sx(s.end), sy(s.level + 0.42)); c.lineTo(sx(s.end - 0.2), sy(s.level - 0.18)); c.lineTo(sx(s.x), sy(s.level - 0.18)); c.fill();
      const run = ((scene.time || 0) * 3) % 1.3;
      c.strokeStyle = '#e4f222'; c.lineWidth = 0.14 * m; c.lineJoin = 'miter';
      for (let x = s.x + 0.3 + run; x < s.end - 0.7; x += 1.3) { c.beginPath(); c.moveTo(sx(x), sy(s.level + 0.36)); c.lineTo(sx(x + 0.42), sy(s.level + 0.12)); c.lineTo(sx(x), sy(s.level - 0.12)); c.stroke(); }
    } else if (s.piece.type === 'c') {
      for (let k = 0; k < s.piece.count * 2; k++) { const x = s.x + (k + 0.5 + chance(k) * 0.4) / (s.piece.count * 2) * s.piece.len, r = (0.16 + chance(k + 5) * 0.2) * m; c.fillStyle = k % 2 ? '#8d8a86' : '#6f6b68'; c.beginPath(); c.ellipse(sx(x), sy(track.height(x) - 0.03), r * 1.3, r * 0.75, 0, 0, 7); c.fill(); }
    } else if (s.piece.type === 'l') {
      const x = (s.x + s.end) / 2, r = s.piece.high;
      for (const [back, bark] of [[0.55, '#4a2a16'], [0.45, '#7a4a29'], [0.34, '#6b4023'], [0.22, '#7a4a29'], [0.1, '#6b4023'], [0, '#5a341c']]) {
        c.fillStyle = bark; c.beginPath(); c.ellipse(sx(x), sy(s.level + back), 0.58 * m, (r + 0.05) * m, 0, Math.PI, 0); c.lineTo(sx(x + 0.58), sy(s.level - 0.02)); c.lineTo(sx(x - 0.58), sy(s.level - 0.02)); c.fill();
      }
      c.fillStyle = '#d6a46a'; c.beginPath(); c.ellipse(sx(x), sy(s.level + r * 0.32), 0.5 * m, r * 0.62 * m, 0, 0, 7); c.fill();
      c.strokeStyle = '#9a6a3a'; c.lineWidth = 0.035 * m; for (const k of [0.65, 0.32]) { c.beginPath(); c.ellipse(sx(x), sy(s.level + r * 0.32), 0.5 * k * m, r * 0.62 * k * m, 0, 0, 7); c.stroke(); }
    }
  }
  track.stars.forEach((s, i) => {
    if (s.x < left - 1 || s.x > right + 1) return;
    const got = scene.stars && scene.stars.has(i), bob = Math.sin((scene.time || 0) * 3 + i) * 0.08;
    c.globalAlpha = got ? 0.2 : 1; c.save(); c.translate(sx(s.x), sy(s.y + bob));
    c.fillStyle = '#fff6c955'; if (!got) { c.beginPath(); c.arc(0, 0, 0.78 * m, 0, 7); c.fill(); }
    star(c, 0.55 * m, '#240f07'); star(c, 0.43 * m, '#f2b705'); star(c, 0.2 * m, '#fff6c9');
    c.restore(); c.globalAlpha = 1;
  });
  for (const x of track.checkpoints.slice(1)) {
    if (x < left - 1 || x > right + 1) continue;
    const y = track.height(x) + 0.4, done = scene.passed >= x;
    c.fillStyle = '#fff8ec'; c.fillRect(sx(x) - 0.03 * m, sy(y + 1.5), 0.06 * m, 1.5 * m);
    c.fillStyle = done ? '#e4f222' : '#e2574c'; c.beginPath(); c.moveTo(sx(x), sy(y + 1.5)); c.lineTo(sx(x + 0.75), sy(y + 1.22)); c.lineTo(sx(x), sy(y + 0.95)); c.fill();
  }

  if (scene.selected) scene.selected(c, sx, sy, m);
  if (scene.ghost) {
    c.globalAlpha = 0.55; drawBike(c, sx, y => sy(y + 0.2), m, scene.ghost, '#fff8ec', true); c.globalAlpha = 1;
    if (scene.ghostName) { c.font = `700 ${Math.max(12, 0.5 * m)}px Barlow, sans-serif`; c.textAlign = 'center'; c.fillStyle = '#240f07aa'; c.fillText(scene.ghostName, sx(scene.ghost.x), sy(scene.ghost.y + 1.95) + 1.5); c.fillStyle = '#fff8ec'; c.fillText(scene.ghostName, sx(scene.ghost.x), sy(scene.ghost.y + 1.95)); }
  }
  if (scene.bike) shadow(c, sx, sy, m, track, scene.bike);
  if (scene.bike && scene.bike.boosting) flame(c, sx, sy, m, scene.bike, scene.time || 0);
  if (scene.bike) drawBike(c, sx, sy, m, scene.bike, scene.colour);
  for (const p of scene.dust || []) {
    c.globalAlpha = Math.max(0, p.life) * 0.75; c.fillStyle = p.clod ? T.deep : T.edge;
    c.beginPath(); c.arc(sx(p.x), sy(p.y), p.size * m, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  // Marker stakes and tape on the near side, so the bike runs between two edges
  const stakes = 5, tape = [];
  for (let i = Math.max(0, Math.floor(left / stakes) - 1); i * stakes < right + stakes; i++) { const x = i * stakes + 1.5; if (x < track.length) tape.push([sx(x), sy(track.height(x) - 0.3)]); }
  if (m > 11) tape.forEach(([x, y], i) => {
    if (i && i % 4) { const [px, py] = tape[i - 1]; c.strokeStyle = i % 2 ? '#e2574c' : '#fff8ec'; c.lineWidth = 0.06 * m; c.beginPath(); c.moveTo(px, py - 0.3 * m); c.quadraticCurveTo((x + px) / 2, (y + py) / 2 - 0.2 * m, x, y - 0.3 * m); c.stroke(); }
    c.fillStyle = '#fff8ec'; c.fillRect(x - 0.045 * m, y - 0.36 * m, 0.09 * m, 0.42 * m); c.fillStyle = '#e2574c'; c.fillRect(x - 0.045 * m, y - 0.36 * m, 0.09 * m, 0.1 * m);
  });
}

// Mixes two "#rrggbb" colours.
const mixes = new Map();
function blendColour(a, b, k) {
  const key = a + b + k; if (mixes.has(key)) return mixes.get(key);
  const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = '#' + [0, 1, 2].map(i => Math.round(part(a, i) * (1 - k) + part(b, i) * k).toString(16).padStart(2, '0')).join('');
  mixes.set(key, out); return out;
}
function star(c, r, colour) {
  c.fillStyle = colour; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.5 : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
  c.closePath(); c.fill();
}
function shadow(c, sx, sy, m, track, bike) {
  const y = track.height(bike.x), up = Math.max(0, bike.y - y - 0.7), k = Math.max(0.25, 1 - up * 0.12);
  c.save(); c.translate(sx(bike.x), sy(y + 0.04)); c.rotate(-track.slope(bike.x));
  c.fillStyle = '#240f07'; c.globalAlpha = 0.34 * k; c.beginPath(); c.ellipse(0, 0, 1.15 * k * m, 0.17 * k * m, 0, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
}
function flame(c, sx, sy, m, b, time) {
  c.save(); c.translate(sx(b.x), sy(b.y)); c.scale(m, -m); c.rotate(b.angle);
  const long = 0.75 + Math.sin(time * 60) * 0.2;
  for (const [colour, k] of [['#ff7a1f', 1], ['#e4f222', 0.62], ['#fff8ec', 0.32]]) { c.fillStyle = colour; c.beginPath(); c.moveTo(-0.68, 0.04 + 0.13 * k); c.lineTo(-0.7 - long * k, 0.06); c.lineTo(-0.68, 0.04 - 0.11 * k); c.fill(); }
  c.restore();
}

function drawGate(c, sx, sy, m, track, x) {
  const y = track.height(x), size = 0.36 * m;
  c.fillStyle = '#240f07'; c.fillRect(sx(x) - 0.07 * m, sy(y + 4.4), 0.14 * m, 4.6 * m); c.fillRect(sx(x + 4.3) - 0.07 * m, sy(y + 4.4), 0.14 * m, 4.6 * m);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) {
    c.fillStyle = (i + j) % 2 ? '#240f07' : '#fff8ec'; c.fillRect(sx(x) + i * size, sy(y + 4.5) + j * size, size + 0.5, size + 0.5);
  }
}

// Finds a knee or elbow between two points.
function bend(ax, ay, bx, by, a, b, side) {
  const dx = bx - ax, dy = by - ay, d = Math.min(a + b - 0.001, Math.max(0.05, Math.hypot(dx, dy)));
  const k = (a * a - b * b + d * d) / (2 * d), t = Math.sqrt(Math.max(0, a * a - k * k)) * side;
  return [ax + dx / d * k - dy / d * t, ay + dy / d * k + dx / d * t];
}

export function drawBike(c, sx, sy, m, b, colour, plain, parked) {
  c.save(); c.translate(sx(b.x), sy(b.y)); c.scale(m, -m); c.rotate(b.angle);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const dark = plain ? colour : '#1f1410', metal = plain ? colour : '#9aa3a8';
  const co = Math.cos(b.angle), si = Math.sin(b.angle);
  const hubs = ANCHORS.map(([x, y], i) => {
    const wheel = b.wheels && b.wheels[i], press = wheel ? wheel.press : 0.08;
    const nx = wheel && wheel.nx !== undefined ? wheel.nx * co + wheel.ny * si : 0, ny = wheel && wheel.nx !== undefined ? -wheel.nx * si + wheel.ny * co : 1;
    return [x + nx * press, y + ny * press];
  });
  const bar = (colour, width, ...pts) => { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const slab = (colour, ...pts) => { c.fillStyle = colour; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

  hubs.forEach(([x, y], i) => {
    const turn = b.wheels ? b.wheels[i].turn : -b.x / WHEEL, r = i ? WHEEL : WHEEL * 0.96;
    c.save(); c.translate(x, y); c.rotate(turn);
    c.strokeStyle = dark; c.lineWidth = 0.1; c.beginPath(); c.arc(0, 0, r - 0.06, 0, 7); c.stroke();
    c.lineWidth = 0.05; c.setLineDash([0.055, 0.06]); c.beginPath(); c.arc(0, 0, r - 0.005, 0, 7); c.stroke(); c.setLineDash([]);
    c.strokeStyle = metal; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0, r - 0.12, 0, 7); c.stroke();
    c.lineWidth = 0.012; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * 0.21, Math.sin(a) * 0.21); c.lineTo(-Math.cos(a) * 0.21, -Math.sin(a) * 0.21); c.stroke(); }
    c.fillStyle = metal; c.beginPath(); c.arc(0, 0, 0.055, 0, 7); c.fill(); c.restore();
  });
  const [rear, front] = hubs;
  bar(metal, 0.075, rear, [-0.06, -0.26]);
  bar(metal, 0.06, front, [0.42, 0.34]);
  bar(dark, 0.09, [0.52, 0.02], [0.42, 0.34]);
  slab(dark, [-0.2, -0.38], [0.2, -0.4], [0.3, -0.12], [0.12, 0.08], [-0.2, 0.04]);
  if (!plain) { c.fillStyle = metal; c.beginPath(); c.arc(0.02, -0.22, 0.11, 0, 7); c.fill(); slab('#5b6468', [0.06, -0.08], [0.26, -0.04], [0.22, 0.12], [0.04, 0.08]); }
  bar(metal, 0.075, [0.26, -0.18], [0.0, -0.3], [-0.3, -0.08], [-0.66, 0.04]);
  bar(dark, 0.05, [0.4, 0.24], [0.3, -0.12]);
  slab(colour, [-0.95, 0.24], [-0.4, 0.14], [-0.1, 0.02], [0.14, 0.0], [0.42, 0.02], [0.46, 0.22], [0.2, 0.3], [-0.05, 0.2], [-0.5, 0.24]);
  slab(dark, [-0.62, 0.25], [-0.05, 0.19], [0.14, 0.29], [-0.02, 0.29], [-0.6, 0.31]);
  slab(colour, [0.36, 0.0], [0.7, 0.1], [0.98, -0.02], [0.72, 0.16], [0.44, 0.12]);
  if (!plain) { slab('#fff8ec', [-0.6, 0.0], [-0.3, 0.0], [-0.34, 0.16], [-0.62, 0.2]); slab('#fff8ec', [0.47, 0.18], [0.58, 0.2], [0.5, 0.44], [0.41, 0.4]); }
  bar(dark, 0.05, [0.42, 0.34], [0.34, 0.48]);

  if (!b.thrown && !parked) drawRider(c, b, colour, dark, plain, bar);
  if (parked) { c.scale(1, -1); c.fillStyle = '#240f07'; c.font = '700 0.13px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText(parked, -0.46, -0.05); }
  c.restore();
  if (b.thrown) {
    c.save(); c.translate(sx(b.thrown.x), sy(b.thrown.y)); c.scale(m, -m); c.rotate(b.thrown.angle); c.translate(0, -0.5); c.lineCap = 'round'; c.lineJoin = 'round';
    drawRider(c, { lean: 0, loose: b.thrown.angle }, colour, dark, plain, bar); c.restore();
  }
}

function drawRider(c, b, colour, dark, plain, bar) {
  const lean = b.lean || 0, press = b.wheels ? (b.wheels[0].press + b.wheels[1].press) * 0.3 : 0.05;
  const kit = plain ? colour : '#2a6fb0', trim = plain ? colour : '#fff8ec', skinny = plain ? colour : '#1f1410';
  const hip = [-0.24 - lean * 0.18, 0.5 - press], neck = [0.06 - lean * 0.24, 0.92 - press - Math.abs(lean) * 0.03];
  const hand = b.loose !== undefined ? [0.45, 0.75 + Math.sin(b.loose * 2) * 0.3] : [0.33, 0.49], foot = b.loose !== undefined ? [0.1 + Math.cos(b.loose * 2) * 0.2, -0.2] : [-0.08, -0.24];
  const knee = bend(...hip, ...foot, 0.44, 0.44, 1);
  bar(kit, 0.17, hip, knee); bar(trim, 0.13, knee, foot); bar(skinny, 0.14, [knee[0] * 0.35 + foot[0] * 0.65, knee[1] * 0.35 + foot[1] * 0.65], foot, [foot[0] + 0.15, foot[1] - 0.02]);
  bar(kit, 0.25, hip, neck); if (!plain) bar(colour, 0.1, [hip[0] + 0.06, hip[1] + 0.14], [neck[0] - 0.02, neck[1] - 0.07]);
  const elbow = bend(...neck, ...hand, 0.3, 0.32, -1);
  bar(kit, 0.12, [neck[0], neck[1] - 0.04], elbow); bar(trim, 0.09, elbow, hand); c.fillStyle = skinny; c.beginPath(); c.arc(...hand, 0.065, 0, 7); c.fill();
  c.save(); c.translate(neck[0] + 0.07, neck[1] + 0.17); c.rotate(-0.08 + lean * 0.1);
  c.fillStyle = plain ? colour : colour; c.beginPath(); c.arc(0, 0.01, 0.165, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0.02, -0.15); c.lineTo(0.25, -0.13); c.lineTo(0.22, -0.02); c.lineTo(0.05, 0); c.fill();
  c.beginPath(); c.moveTo(-0.02, 0.17); c.lineTo(0.32, 0.17); c.lineTo(0.12, 0.08); c.fill();
  if (!plain) { c.fillStyle = '#1f1410'; c.beginPath(); c.moveTo(0.03, 0.09); c.lineTo(0.17, 0.07); c.lineTo(0.17, -0.03); c.lineTo(0.05, -0.04); c.fill(); c.fillStyle = '#fff8ec'; c.fillRect(-0.15, -0.01, 0.17, 0.045); }
  c.restore();
}

// A small side view of a track, for cards and the palette. Built from numbers only.
export function profile(track, theme, from, to, ratio) {
  const T = THEMES[theme] || THEMES.farm, n = 110, width = 100, tall = width / ratio;
  let lo = Infinity, hi = -Infinity; const ys = [];
  for (let i = 0; i <= n; i++) { const y = track.height(from + (to - from) * i / n); ys.push(y); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const k = Math.min(tall * 0.62 / Math.max(0.1, hi - lo), width / (to - from) * 2.4);
  const top = tall * 0.8 - lo * 0, d = ys.map((y, i) => `${(i / n * width).toFixed(1)} ${(top - (y - lo) * k).toFixed(2)}`).join('L');
  return `<svg viewBox="0 0 ${width} ${tall}" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="${tall}" fill="${T.sky[theme === 'night' ? 0 : 1]}"/><path d="M0 ${tall}L${d}L100 ${tall}z" fill="${T.soil}"/></svg>`;
}
