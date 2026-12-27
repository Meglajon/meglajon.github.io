// Room five: a cottage at Christmas. The living room floor, and a kerb set out on the boards.
import { roundedRect } from '../../engine/maths.js';
import { P } from '../props.js';

const WALLS = [[-67, -47], [67, -47], [67, 47], [-67, 47]];

export const fireside = {
  id: 'fireside', room: 'cottage', name: 'Fireside Dash',
  text: 'Round the rug, up on the hearth and over the board games behind the sofa.',
  look: 'fireside', tune: 'deck', width: 8.4,
  tables: [roundedRect(-90, -70, 90, 70, 4)], walls: [WALLS],
  road: [[-34, -22], [-12, -23], [10, -22], [30, -21], [42, -25.5], [50, -28.5], [57, -26.5], [59.8, -18.5], [59.5, -11, { h: 0.7 }], [59.5, 0, { h: 0.7 }], [58, 11], [50, 17], [37, 13], [25, 4], [10, -5], [-6, -8], [-19, -4], [-22, 7], [-12, 16], [4, 15.5], [18, 17], [30, 24], [33, 35], [22, 42],
    [12, 42.4], [3, 42.5, { h: 1.8, gap: true }], [-10, 42.5, { h: 0.8 }], [-18, 42.5], [-32, 41], [-40, 31], [-37, 19], [-43, 7], [-49, -5], [-46, -17]],
  zones: [
    { kind: 'slip', look: 'tea', x: 24, z: 3, rx: 3.4, rz: 2.6, rot: 0.6 },
    { kind: 'stick', look: 'chocolate', x: -38, z: 22, rx: 2.8, rz: 3 },
    { kind: 'slip', look: 'tea', x: 45, z: -29.5, rx: 3, rz: 2.4, rot: -0.4 },
  ],
  hazards: [{ kind: 'slide', look: 'baubleroll', x: -18, z: -19.4, x2: -6, z2: -18.6, r: 1.5, every: 6 }],
  boosts: [[0.045, 0], [0.7, 0], [0.42, 1.3]],
  pickups: [0.07, 0.31, 0.53, 0.86],
  props: [
    P('sofa', -22, -38, 0), P('sofa', -4, 30.5, 180, 0.86), P('armchair', 27, -38, -8), P('armchair', 52, 34, -125), P('sidetable', 9.5, -39), P('tvcabinet', -61, 2), P('toybox', -31, -9, 25, 0.9), P('legobase', -3, 4, 12),
    P('woodburner', 76, -7, 0), P('logbasket', 63.5, 21), P('present', 43, -41, 20, 0.9), P('present', 50, -42.5, -15, 0.8, { hue: 1 }), P('minitree', -60, -39, 0, 1.15), P('croc', -48, 38, 40), P('croc', -53, 34, 15), P('bauble', 17, -29.5, 0, 0.8), P('teddy', 40, 41, 200, 0.62), P('boardgame', 40, 2, 30), P('mincepie', 16, 27, 0, 0.8), P('mug', 13, 6.5, 30, 0.9),
    P('persianrug', 0, 2), P('socks', -55, -14, 30, 0.8), P('cards', 27, 14, 20, 0.7), P('crayon', -12, 24, 70, 1), P('candycane', 34, -12, 60, 0.7), P('cards', -30, 8, 0, 0.7), P('crumbs', 18, 9),
  ],
  loose: { kind: 'brick', count: 34 },
};

export const boards = {
  id: 'boards', room: 'cottage', name: 'Floorboard Grand Prix',
  text: 'Red and white kerbs, two hairpins and a lot of little cones.',
  look: 'boards', tune: 'kitchen', width: 8.2,
  tables: [roundedRect(-90, -70, 90, 70, 4)], walls: [WALLS],
  road: [[-16, 24], [2, 29.5], [20, 30.5], [35, 23], [44, 8], [53, -10], [58, -25], [53, -36], [42, -36], [35, -26], [28, -14], [15, -6], [0, -3], [-14, -7], [-29, -11], [-44, -17], [-56, -14], [-60, -3], [-54, 8], [-42, 13], [-29, 17]],
  zones: [
    { kind: 'slip', look: 'squash', x: 30, z: -17, rx: 3.4, rz: 2.8, rot: 0.7 },
    { kind: 'stick', look: 'gum', x: -52, z: 5.5, rx: 2.4, rz: 2 },
  ],
  hazards: [{ kind: 'slide', look: 'ballroll', x: 38, z: 25, x2: 31, z2: 32, r: 1.4, every: 5.4 }],
  boosts: [[0.09, 0], [0.62, 0]],
  pickups: [0.16, 0.5, 0.86],
  // Which side of the road (-1 left, 1 right) has kerbs laid along it, and from where to where.
  kerbs: [[1, 0.06, 0.21], [1, 0.31, 0.45], [1, 0.5, 0.63], [1, 0.73, 0.93], [-1, 0.03, 0.1]],
  props: [
    P('airer', 32, 42, 4), P('boot', -14, 40, 65), P('boot', -7, 42, 50), P('toybox', -58, -36, 80, 0.9), P('croc', -30, 38, 120), P('croc', -36, 41, 100), P('laundry', 58, 36), P('present', -61, 38, 12, 0.9, { hue: 0 }), P('ball', 24, 6, 0, 0.8), P('robot', -8, 9, 30, 0.7), P('dino', 12, 13, 110, 0.7), P('blocks', -34, 1, 20, 0.7), P('books', 4, -32, 80, 0.8), P('teddy', 24, -40, 0, 0.8), P('drum', -24, -36, 0, 0.8),
    P('kerbend', 45, -20, 20), P('kerbend', -45, -3, 100), P('kerbend', 2, 15, 0), P('ruler', 47, 14.5, -28), P('ruler', -17, 1.5, -76), P('socks', 40, -8, 60, 0.7), P('pencil', -46, 33, 30), P('crayon', 14, -18, 20, 1, { hue: 1 }),
  ],
  loose: { kind: 'cone', count: 30 },
};
