// The building blocks of a track. Each piece is a shape: shape(u, n) gives the
// height at u (0 = start of the piece, 1 = end) as a share of the piece's height.
// "rise" is how much higher the track is afterwards, in the same units.

const ease = t => t * t * (3 - 2 * t);
const between = (u, a, b) => Math.min(1, Math.max(0, (u - a) / (b - a)));
const takeOff = (u, a, b) => between(u, a, b) ** 2;          // curves up to a lip
const landing = (u, a, b) => (1 - between(u, a, b)) ** 2;    // steep at the top, eases out
const hump = (u, n) => Math.sin(Math.PI * n * u) ** 2;

// len and high are [smallest, usual, largest] in metres. count is for repeated humps.
export const PIECES = {
  f: { name: 'Flat', len: [4, 14, 60], shape: () => 0, rise: 0,
       tip: 'A checkpoint if it is 6 m or longer' },
  u: { name: 'Hill up', len: [8, 22, 60], high: [0.6, 3.6, 10], shape: u => ease(u), rise: 1 },
  d: { name: 'Hill down', len: [8, 22, 60], high: [0.6, 3.6, 10], shape: u => -ease(u), rise: -1 },
  s: { name: 'Single', len: [8, 14, 40], high: [0.4, 1.4, 4], rise: 0,
       shape: u => (u < 0.45 ? takeOff(u, 0, 0.45) : landing(u, 0.45, 1)) },
  k: { name: 'Kicker', len: [6, 9, 24], high: [0.4, 1.6, 4], rise: 0,
       shape: u => (u < 0.8 ? takeOff(u, 0, 0.8) : 1 - ease(between(u, 0.8, 1))) },
  t: { name: 'Tabletop', len: [14, 26, 60], high: [0.6, 2, 5], rise: 0,
       shape: u => (u < 0.3 ? takeOff(u, 0, 0.3) : u < 0.66 ? 1 : landing(u, 0.66, 1)) },
  g: { name: 'Double', len: [18, 28, 60], high: [0.6, 1.9, 4], rise: 0,
       shape: u => (u < 0.27 ? takeOff(u, 0, 0.27) : u < 0.41 ? 1 - ease(between(u, 0.27, 0.41))
         : u < 0.55 ? 0 : u < 0.69 ? ease(between(u, 0.55, 0.69)) : landing(u, 0.69, 1)) },
  h: { name: 'Triple', len: [28, 40, 80], high: [0.8, 2.4, 5], rise: 0,
       shape: u => (u < 0.22 ? takeOff(u, 0, 0.22) : u < 0.34 ? 1 - ease(between(u, 0.22, 0.34))
         : u < 0.56 ? 0.45 * hump(between(u, 0.36, 0.56), 1)
         : u < 0.7 ? ease(between(u, 0.58, 0.7)) : landing(u, 0.7, 1)) },
  r: { name: 'Rollers', len: [8, 24, 70], high: [0.2, 0.9, 2.5], count: [1, 3, 8], rise: 0, shape: hump },
  w: { name: 'Whoops', len: [8, 21, 60], high: [0.2, 0.5, 1.2], count: [2, 6, 14], rise: 0, shape: hump },
  p: { name: 'Step-up', len: [16, 24, 50], high: [0.8, 2.4, 6], rise: 1,
       shape: u => (u < 0.38 ? 0.62 * takeOff(u, 0, 0.38) : u < 0.48 ? 0.62 - 0.2 * ease(between(u, 0.38, 0.48))
         : 0.42 + 0.58 * ease(between(u, 0.48, 0.66))) },
  o: { name: 'Drop', len: [12, 26, 60], high: [0.8, 4, 10], rise: -1,
       shape: u => (u < 0.12 ? 0 : u < 0.2 ? -0.3 * ease(between(u, 0.12, 0.2))
         : -1 + 0.7 * landing(u, 0.2, 1)) },
  b: { name: 'Dip', len: [8, 18, 50], high: [0.4, 1.8, 5], rise: 0, shape: u => -hump(u, 1) },
  j: { name: 'Ski jump', len: [24, 40, 70], high: [1.5, 4.5, 10], rise: -1, starAt: 0.8,
       shape: u => (u < 0.52 ? -ease(between(u, 0, 0.52)) : u < 0.74 ? -1 + 0.36 * takeOff(u, 0.52, 0.74)
         : -1 + 0.36 * (1 - ease(between(u, 0.74, 0.86)))) },
  l: { name: 'Log', len: [4, 7, 20], high: [0.2, 0.35, 0.7], rise: 0,
       shape: (u, n, len = 7) => Math.sqrt(Math.max(0, 1 - ((u - 0.5) * len / 0.55) ** 2)) },
  c: { name: 'Rocks', len: [6, 14, 40], high: [0.2, 0.5, 1.1], count: [3, 6, 14], rise: 0,
       shape: (u, n) => hump(u, n) * (0.55 + 0.45 * Math.sin(u * n * 7.3 + 1)) },
  z: { name: 'Boost strip', len: [4, 8, 20], shape: () => 0, rise: 0, tip: 'Fires you forward' },
  // high is how tall the loop is. bike.js does the riding round it.
  q: { name: 'Loop', len: [16, 22, 40], high: [6, 8, 13], shape: () => 0, rise: 0, tip: 'Needs a fast run-up' },
  a: { name: 'Rainbow', len: [16, 32, 60], high: [1.5, 4.5, 9], rise: 0, shape: u => hump(u, 1) },
  e: { name: 'Tyres', len: [5, 10, 30], high: [0.2, 0.4, 0.8], count: [2, 6, 14], rise: 0, shape: hump, tip: 'Bouncy' },
  x: { name: 'Boulder', len: [5, 9, 24], high: [0.6, 1.5, 3.5], rise: 0,
       shape: u => ease(between(u, 0, 0.36)) * ease(between(1 - u, 0, 0.36)) * (0.93 + 0.07 * Math.sin(u * 23)) },
  y: { name: 'Drawn', hidden: true, len: [1, 30, 60], rise: 0, shape: () => 0 },
  m: { name: 'Mud', len: [4, 10, 40], shape: () => 0, rise: 0, tip: 'Slows you down' },
};

// Drawn ground is a list of small steps up or down, one every half metre.
export const DRAWN_STEP = 0.5, UNIT = 0.035, MAX_DELTA = 31;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_';
export const writeDeltas = deltas => deltas.map(d => LETTERS[d + MAX_DELTA]).join('');
export const readDeltas = text => [...text].map(ch => LETTERS.indexOf(ch) - MAX_DELTA);

const sums = new WeakMap();
function drawnHeights(piece) {
  let ys = sums.get(piece.deltas);
  if (!ys) { ys = [0]; for (const d of piece.deltas) ys.push(ys[ys.length - 1] + d * UNIT); sums.set(piece.deltas, ys); }
  return ys;
}
// Height of a piece at u (0 to 1), above where it starts, in metres.
export function heightAt(piece, u) {
  if (piece.type !== 'y') return piece.high * PIECES[piece.type].shape(u, piece.count, piece.len);
  const ys = drawnHeights(piece), f = Math.min(ys.length - 1.0001, Math.max(0, u * (ys.length - 1))), i = Math.floor(f), t = f - i;
  const p1 = ys[i], p2 = ys[i + 1], p0 = ys[i - 1] ?? 2 * p1 - p2, p3 = ys[i + 2] ?? 2 * p2 - p1;
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
export const riseOf = piece => (piece.type === 'y' ? drawnHeights(piece).at(-1) : PIECES[piece.type].rise * piece.high);

const clamp = (v, [lo, , hi]) => Math.min(hi, Math.max(lo, v));

export function newPiece(type) {
  const p = PIECES[type];
  return { type, len: p.len[1], high: p.high ? p.high[1] : 0, count: p.count ? p.count[1] : 1, star: 0, flip: false };
}

// A star hangs over the middle of a piece (or its starAt), this many metres above the ground there.
export const STAR = [1, 2.2, 9];
export function starFor(piece) {
  if (piece.type === 'q') return Math.min(STAR[2], Math.round((piece.high - 0.9) * 10) / 10);
  const p = PIECES[piece.type], at = p.starAt || 0.5; let top = -Infinity;
  for (let u = 0.5; u <= 0.8; u += 0.02) top = Math.max(top, heightAt(piece, u));
  return Math.round((2.2 + Math.max(0, top - heightAt(piece, at))) * 10) / 10;
}

// Keeps a piece's sizes inside what the game allows.
export function tidyPiece(piece) {
  const p = PIECES[piece.type];
  if (piece.type === 'y') return { ...piece, star: piece.star ? Math.round(clamp(piece.star, STAR) * 10) / 10 : 0, flip: !!piece.flip };
  return {
    type: piece.type,
    len: Math.round(clamp(piece.len, p.len)),
    high: p.high ? Math.round(clamp(piece.high, p.high) * 10) / 10 : 0,
    count: p.count ? Math.round(clamp(piece.count, p.count)) : 1,
    star: piece.star ? Math.round(clamp(piece.star, STAR) * 10) / 10 : 0,
    flip: !!piece.flip && piece.type !== 'q',        // hangs upside down from the ceiling
  };
}

// A made-up track to start from. main.js keeps asking until the robot can finish one.
export function surprise(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)], pieces = [];
  const add = (type, spread = 0.35) => {
    const piece = newPiece(type), wobble = () => 1 + (random() * 2 - 1) * spread;
    piece.len *= wobble(); piece.high *= wobble(); piece.count *= wobble();
    if (random() < 0.3 && 'stgkjp'.includes(type)) piece.star = starFor(piece);
    pieces.push(tidyPiece(piece));
  };
  add('f'); let level = 0;
  for (let i = 0; i < 4; i++) {
    add(pick(['r', 's', 'l', 'w', 'b', 'c', 'e', 'x', 'a'])); add(pick(['t', 'g', 's', 'k', 't', 'h']));
    add('f'); if (random() < 0.35) add('z');
    if (level > 0) { add(pick(['o', 'd', 'j'])); level--; } else if (random() < 0.75) { add(pick(['u', 'p'])); level++; }
    if (random() < 0.3) add('m');
    if (i === 1 && random() < 0.6) { add('z'); add('q', 0.1); add('f'); }
    if (i === 2 && random() < 0.6) { add('f'); for (const t of ['f', pick(['s', 'r', 'e']), 'f']) { add(t); pieces.at(-1).flip = true; if (t === 'f') pieces.at(-1).len = 20; } add('f'); }
  }
  add('f'); return pieces;
}
