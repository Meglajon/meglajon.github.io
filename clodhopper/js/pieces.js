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
  m: { name: 'Mud', len: [4, 10, 40], shape: () => 0, rise: 0, tip: 'Slows you down' },
};

const clamp = (v, [lo, , hi]) => Math.min(hi, Math.max(lo, v));

export function newPiece(type) {
  const p = PIECES[type];
  return { type, len: p.len[1], high: p.high ? p.high[1] : 0, count: p.count ? p.count[1] : 1 };
}

// Keeps a piece's sizes inside what the game allows.
export function tidyPiece(piece) {
  const p = PIECES[piece.type];
  return {
    type: piece.type,
    len: Math.round(clamp(piece.len, p.len)),
    high: p.high ? Math.round(clamp(piece.high, p.high) * 10) / 10 : 0,
    count: p.count ? Math.round(clamp(piece.count, p.count)) : 1,
  };
}
