// Room four: the bedroom. Homework on the desk, then toys all over the carpet.
import { roundedRect } from '../../engine/maths.js';
import { P } from '../props.js';

export const homework = {
  id: 'homework', room: 'bedroom', name: 'Homework Can Wait',
  text: 'Cross the ruler, jump back off the books, and do not look down.',
  look: 'desk', tune: 'homework', width: 8,
  tables: [roundedRect(-67, -43, 34, 43, 4), roundedRect(41, -36, 69, 36, 4)],
  road: [[-42, 33], [-22, 34], [-4, 33], [12, 28], [25, 24, { h: 0.7, w: 5 }], [46, 23, { h: 0.7, w: 5 }], [56, 21], [62, 10], [56, -2], [62, -14], [60, -24], [52, -27, { h: 0.7 }], [42.5, -27.5, { h: 2.6, gap: true }], [33.5, -27.5, { h: 0.6 }], [22, -27.5], [0, -34], [-18, -34], [-27, -23],
    [-19, -11], [-3, -9], [8, 2], [1, 14], [-15, 15], [-30, 9], [-37, -8], [-40, -22], [-49, -32], [-60, -27], [-61, -12], [-56, 1], [-61, 14], [-57, 29]],
  zones: [
    { kind: 'slip', look: 'ink', x: -24, z: -18, rx: 3, rz: 3.6 },
    { kind: 'stick', look: 'glue', x: -6, z: 15, rx: 4, rz: 2.4 },
    { kind: 'slip', look: 'cola', x: -58, z: 4, rx: 3.4, rz: 4 },
  ],
  hazards: [{ kind: 'slide', look: 'pencilroll', x: -13, z: -3.4, x2: -5, z2: -4.6, w: 1.2, d: 8, rot: -0.88, every: 5.6 }],
  boosts: [[0.05, 0], [0.345, 0], [0.88, 1.4]],
  pickups: [0.09, 0.28, 0.53, 0.78],
  props: [
    P('laptop', -12, 3, 6, 0.62), P('lamp', -49.5, -14, 40, 0.9), P('globe', -8, -22, 0, 0.95), P('books', -48, 22, 15, 0.8), P('books', 14, -13, 70, 0.8, { hue: 1 }), P('books', 51, -9, 0, 0.55, { hue: 2 }), P('calculator', -40, 21, 20, 0.9), P('penpot', 14, 11), P('penpot', -28, -3, 0, 0.9, { hue: 1 }), P('mug', -47, -2, 40, 1, { hue: 2 }), P('mug', 18, 36, 200),
    P('gluestick', -20, 23, 0, 1.1), P('rubber', 20, 14, 30, 1.2), P('rubber', -28, 25, 80), P('notes', -46, 9, 10), P('notes', 22, 4, 40, 1, { hue: 1 }), P('alarmclock', 50, 12, 90, 0.9), P('frame', 22, -37, -20, 0.9), P('headphones', 0, 23.4, 0, 0.8), P('robot', 20, -4, 200, 0.8), P('plantpot', -63, -38, 0, 0.9), P('frame', 65, 32, -40, 0.7), P('yoyo', 50, 4),
    P('paper', -30, 21, -8), P('paper', 8, -19, 20), P('pencil', -12, 24.5, 70), P('pencil', 25, -8, 10), P('crayon', -34, 15, 60), P('crayon', -51, 13.5, 20, 1, { hue: 1 }), P('crayon', 11, 22, 10, 1, { hue: 2 }), P('crayon', 48, -16, 60, 1, { hue: 3 }), P('coaster', 18, 36), P('coaster', -47, -2), P('stars', -32, -36),
  ],
  loose: { kind: 'paperclip', count: 26 },
};

export const carpet = {
  id: 'carpet', room: 'bedroom', name: 'Carpet Capers',
  text: 'After lights out: jump the skateboard and beat the train to the crossing.',
  look: 'bedtime', tune: 'midnight', width: 8.4,
  tables: [roundedRect(-90, -70, 90, 70, 4)], walls: [[[-67, -47], [67, -47], [67, 47], [-67, 47]]],
  road: [[-34, -38], [-10, -39], [14, -37], [36, -39], [55, -32], [58, -16], [45, -7], [27, -11], [11, -19], [-5, -16], [-9, -2], [4, 6], [26, 6], [45, 9], [58, 21], [51, 35], [36, 38], [25, 37.5, { h: 2, gap: true }], [11, 37, { h: 0.9 }], [2, 37], [-18, 37], [-29, 27], [-23, 12],
    [-34, 2], [-46, 11], [-58, 5], [-61, -9], [-58, -21], [-56, -31.5], [-46, -38]],
  zones: [
    { kind: 'slip', look: 'slime', x: 57, z: 26, rx: 3.6, rz: 4 },
    { kind: 'stick', look: 'jam', x: 4, z: -18, rx: 3.6, rz: 2.4, rot: 0.2 },
    { kind: 'slip', look: 'marbles', x: -60, z: -6, rx: 3.6, rz: 4 },
  ],
  hazards: [{ kind: 'mover', look: 'train', speed: 11, cars: 2, spacing: 5.8, w: 2.8, d: 5, path: [[2, 12], [2, 0], [10, -5], [26, -1], [34, 4], [34, 16], [26, 24], [10, 23]] }],
  boosts: [[0.06, 0], [0.475, 0], [0.62, 1.4]],
  pickups: [0.03, 0.2, 0.55, 0.77],
  props: [
    P('castle', 18, 16.8, 10, 0.72), P('teddy', -8, 22, 160), P('trainer', -40, -26, 60), P('trainer', -32, -21, 80), P('dino', 32, -24, 120), P('blocks', -12, -28, 20), P('blocks', 6, -29, 50, 0.9, { hue: 1 }), P('blocks', -40, 24, 5, 1, { hue: 2 }), P('blocks', -62, 24, 5, 0.8, { hue: 1 }), P('robot', 45, 23, 200), P('drum', 42, -24), P('ball', -22, -6, 0, 0.95),
    P('bedleg', 62, -42.4), P('bedleg', -62, 42), P('tractor', 44, 1, 80, 0.8), P('yoyo', -14, 8), P('books', -46, 32, 70, 0.9), P('books', 20, -28, 95, 0.7, { hue: 1 }), P('alarmclock', 62, 41, 200), P('dino', -46, 1, 160, 0.8, { hue: 1 }), P('gluestick', 64, 4),
    P('rug', 8, 8, 0), P('traintrack', 0, 0), P('socks', -24, 43, 20), P('socks', 51, 14, 70, 0.8), P('cards', -14, 16, 0, 0.9), P('cards', 26, -30, 40), P('dominoes', 38, 30, 0), P('crayon', -38, -8, 30, 1, { hue: 2 }), P('crayon', -36, -11, 70), P('marbles', -50, -7), P('pencil', 30, -18, 70),
  ],
  loose: { kind: 'marble', count: 26 },
};
