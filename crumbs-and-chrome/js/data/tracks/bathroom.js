// Room three: the bathroom. No edges to fall off here, but plenty to bounce off.
import { roundedRect, ellipse } from '../../engine/maths.js';
import { P } from '../props.js';

const tub = roundedRect(-67, -36, 67, 36, 24, 10);

export const thumper = {
  id: 'thumper', room: 'bathroom', name: 'Tub Thumper',
  text: 'Down in the empty bath: over the bath rack, under it, and round the plug.',
  look: 'tub', tune: 'bubbles', width: 7.8,
  tables: [roundedRect(-90, -60, 90, 60, 4)], walls: [tub],
  holes: [ellipse(46, 0, 1.8, 1.8, 16)],
  road: [[-18, 28], [2, 28], [24, 28], [44, 23], [55, 9], [55, -9], [44, -23], [24, -28], [2, -27], [-20, -28], [-42, -25], [-57, -13], [-51, -2], [-32, 0], [-14, 0], [6, 7], [24, 10], [34, 1], [27, -11], [13, -12.5],
    [1, -8, { h: 1.5 }], [-9, 1, { h: 2.8 }], [-17, 9, { h: 2 }], [-28, 13.5], [-42, 12.5], [-54, 12], [-60, 19], [-54, 27], [-38, 28]],
  zones: [
    { kind: 'slip', look: 'water', x: 52, z: 12, rx: 5, rz: 4, rot: 0.6 },
    { kind: 'slip', look: 'water', x: -8, z: -28, rx: 6, rz: 3 },
    { kind: 'slip', look: 'shampoo', x: 31, z: -3, rx: 3, rz: 4 },
    { kind: 'slip', look: 'water', x: -40, z: 0, rx: 4, rz: 2.6 },
  ],
  hazards: [
    { kind: 'slide', look: 'duck', x: 12, z: -32.6, x2: 12, z2: -30.4, r: 2.4, every: 6 },
    { kind: 'pulse', look: 'drip', x: 57.6, z: -4, r: 2.1, every: 3.2, share: 0.16 },
  ],
  boosts: [[0.04, 0], [0.30, 1.3], [0.75, 0]],
  pickups: [0.12, 0.27, 0.5, 0.88],
  props: [
    P('tap', 63.4, -4, 90, 0.8), P('duck', 41, 6, 200, 1), P('duck', -40, -12, 60, 0.9), P('soap', 12, 18, 40), P('soap', -28, -20, 100), P('boat', 38, -14, 30, 0.9), P('shampoo', -22, 20, 0, 0.9), P('shampoo', -2, -18, 0, 0.9, { hue: 1 }), P('shampoo', 58, 25, 0, 0.8, { hue: 2 }),
    P('bathsponge', 20, 0, 0, 1), P('bathsponge', -44, 19.5, 0, 0.6), P('nailbrush', 32, 18, 70), P('whale', 8, -3, 230, 0.8), P('rinsecup', -13, -16), P('rinsecup', -60, -24, 0, 0.8, { hue: 1 }), P('whale', -30, -9, 30, 0.8), P('toothpaste', 16, -19.5, 70, 0.7),
    P('plughole', 46, 0), P('toothbrush', -4, 19, 80), P('toothbrush', 42, 16, 30, 0.9),
  ],
  loose: { kind: 'bubble', count: 30 },
};

export const tiles = {
  id: 'tiles', room: 'bathroom', name: 'Loo Roll Rally',
  text: 'Slippy tiles, a runaway loo roll and one very large pair of slippers.',
  look: 'tiles', tune: 'splash', width: 8.4,
  tables: [roundedRect(-90, -70, 90, 70, 4)], walls: [[[-67, -47], [67, -47], [67, 47], [-67, 47]]],
  road: [[-28, 38], [-6, 39], [14, 36], [25, 27], [38, 21], [51, 22], [60, 11], [55, -7], [43, -15], [42, -31], [27, -39], [12, -32], [10, -15], [0, -2], [-14, -1], [-21, -13], [-20, -30], [-34, -39], [-52, -35], [-59, -20],
    [-50, -7], [-39, 2], [-44, 14], [-58, 19], [-58, 33], [-45, 39]],
  zones: [
    { kind: 'slip', look: 'water', x: 57, z: 1, rx: 5, rz: 4, rot: 1 },
    { kind: 'slip', look: 'water', x: 6, z: -8, rx: 4, rz: 3, rot: 0.8 },
    { kind: 'stick', look: 'toothpaste', x: -56, z: -27, rx: 3, rz: 4 },
    { kind: 'slip', look: 'talc', x: -48, z: 16, rx: 4, rz: 2.8 },
  ],
  hazards: [{ kind: 'slide', look: 'looroll', x: 5, z: 29.6, x2: 5, z2: 33.4, w: 4.6, d: 5, every: 5.4 }],
  boosts: [[0.05, 1.4], [0.36, 0], [0.64, 1.4]],
  pickups: [0.14, 0.33, 0.55, 0.8],
  props: [
    P('toilet', 27, -21, 180, 0.8), P('basin', -38, -21, 0, 0.62), P('scales', -22, 18, 12), P('basket', 54, 40.2, 0, 0.8), P('bin', 40, 33, 0, 0.85), P('slipper', 2, 15, 25), P('slipper', 10, 19, 38), P('towels', 58, -36, 8, 0.95), P('looroll', 55, -24, 0), P('looroll', 59.4, -24.6, 0), P('looroll', 57.2, -20.4, 0, 0.95), P('loobrush', -4, -26, 0), P('duck', 3, -40, 20, 0.9),
    P('toothpaste', -38, -7.6, 60, 0.9), P('rinsecup', -38, -30, 0, 0.8), P('soap', 40, 4, 60), P('nailbrush', -30, 30, 95, 0.9), P('nailbrush', 24, 8, 20), P('shampoo', -7, -36, 0, 0.9), P('shampoo', 30, 41, 0, 0.9, { hue: 1 }), P('whale', -63, 0, 90, 0.9), P('bathsponge', -28, 4, 0, 0.9), P('boat', 16, 4, 100, 0.8), P('rinsecup', -11, 27, 0, 0.9, { hue: 1 }),
    P('bathmat', 10, 14, 24), P('rolltrail', 5, 37.6, 0), P('toothbrush', -47, -21, 10), P('toothbrush', 48, 8, 60), P('socks', -8, 9, 40),
  ],
  loose: { kind: 'cottonball', count: 26 },
};
