// Room two: the kitchen, first along the worktop and then across the breakfast table.
import { ellipse } from '../../engine/maths.js';
import { P } from '../props.js';

export const hobnob = {
  id: 'hobnob', room: 'kitchen', name: 'Hob Nob',
  text: 'Round the sink, past the rolling pin and over the hob. Watch the rings!',
  look: 'worktop', tune: 'kitchen', width: 8.2,
  tables: [[[-67, -45], [67, -45], [67, 47], [27, 47], [27, -1], [-67, -1]]],
  holes: [[[-46, -30.5], [-22, -30.5], [-22, -16], [-46, -16]]],
  road: [[-20, -37.5], [0, -38], [18, -35], [34, -38], [52, -37], [60, -26], [54, -14], [57, 0], [60, 12], [57, 25], [47, 35], [36, 28], [34, 14], [38, 1], [31, -10],
    [16, -14], [4, -21], [-8, -14], [-22, -9], [-34, -8.5, { h: 1.2 }], [-44, -8.5, { h: 1.2 }], [-55, -10], [-61, -21], [-56, -34], [-42, -37.5]],
  zones: [
    { kind: 'slip', look: 'water', x: 5, z: -39, rx: 4, rz: 2.3 },
    { kind: 'slip', look: 'oil', x: 54, z: -14, rx: 2.8, rz: 3.6 },
    { kind: 'stick', look: 'flour', x: 6, z: -19, rx: 3.6, rz: 2.4 },
  ],
  hazards: [
    { kind: 'slide', look: 'rollingpin', x: 17.6, z: -6.6, x2: 23, z2: -4.6, w: 3, d: 9, rot: 1.25, every: 8 },
    { kind: 'pulse', look: 'flame', x: 60.6, z: 20, r: 2.2, every: 5, share: 0.34 },
    { kind: 'pulse', look: 'flame', x: 46, z: 37.8, r: 2.2, every: 5, share: 0.34, offset: 1.4 },
    { kind: 'pulse', look: 'flame', x: 37.8, z: 22.5, r: 2.2, every: 5, share: 0.34, offset: 2.8 },
  ],
  boosts: [[0.03, 0], [0.30, 1.4], [0.78, 0]],
  pickups: [0.12, 0.34, 0.56, 0.87],
  props: [
    P('hobtop', 47.5, 29), P('pan', 46.6, 23.2, 30, 0.76), P('toaster', 44, -26, 10, 0.95), P('kettle', 25, -25, 0), P('mug', 14, -26, 60), P('mug', 33, -26, 200, 0.9, { hue: 1 }), P('flour', -5, -27, 15), P('eggbox', 47, 5.6, 4, 0.95),
    P('spice', 46, -7), P('spice', 49, -5, 0, 1, { hue: 1 }), P('spice', 46.4, -3, 0, 1, { hue: 2 }), P('pepper', 43, -12), P('knifeblock', -13, -23, 20, 0.95), P('tomato', 45, 14.6, 0, 0.9), P('tomato', 49, 15, 0, 0.9), P('cheese', -6, -6, 30, 0.9), P('bread', 12, -5.5, 84, 0.9),
    P('apple', 64, -42), P('orange', 61, -42.4), P('sponge', -18, -24, 5, 0.8), P('milk', 64, 3, 0, 0.9), P('orange', 30, 40), P('grater', 64, 41, 20), P('banana', 33.5, 41, 80, 0.8), P('apple', -64, -42), P('spice', -64, -4, 0, 1.1, { hue: 1 }), P('spice', -63.6, -8, 0, 1.1, { hue: 2 }),
    P('teatowel', 47, -1, 0), P('spoon', 22, -30, 60), P('knife', 5, -9, 78), P('fork', -51, -3.2, 90), P('cutter', 26, -17.4), P('cutter', 10.5, -31, 0, 0.8), P('crumbs', 15, -30), P('crumbs', 40, -31), P('crumbs', 21, -4),
  ],
  loose: { kind: 'pea', count: 34 },
};

export const breakfast = {
  id: 'breakfast', room: 'kitchen', name: 'Breakfast Run',
  text: 'Fast and twisty, with spilt milk worth crying over.',
  look: 'breakfast', tune: 'morning', width: 8,
  tables: [ellipse(0, 0, 67, 47, 72)],
  road: [[-14, 36], [6, 37], [26, 33], [44, 23], [53, 7], [45, -8], [31, -7], [20, 5], [8, 13], [-6, 7], [-6, -7], [6, -16], [23, -18, { h: 1.4 }], [33, -24, { h: 1.4 }], [28, -34], [12, -38], [-10, -38], [-31, -33], [-46, -21],
    [-41, -8], [-26, -8], [-19, 4], [-26, 13], [-40, 9], [-51, 5.5], [-57, 13], [-49, 23.5], [-33, 31.5]],
  zones: [
    { kind: 'slip', look: 'milk', x: 48, z: -2, rx: 4.6, rz: 3.4, rot: 0.8 },
    { kind: 'slip', look: 'milk', x: -36, z: -30, rx: 3.6, rz: 3, rot: 0.4 },
    { kind: 'stick', look: 'syrup', x: 12, z: 10.5, rx: 3.6, rz: 2.3, rot: -0.5 },
    { kind: 'stick', look: 'syrup', x: -46, z: 9.4, rx: 2.8, rz: 2.2 },
  ],
  hazards: [{ kind: 'slide', look: 'eggroll', x: -8, z: -43.4, x2: 2, z2: -40.6, r: 1.7, every: 5 }],
  boosts: [[0.05, -1.4], [0.53, 1.4], [0.96, 1.2]],
  pickups: [0.1, 0.3, 0.55, 0.78],
  props: [
    P('cereal', 7, -27, 12), P('cerealbowl', 34, 8, 0), P('toastrack', 14, 24, 65), P('teapot', -8, 24, 20), P('friedegg', -38, 20.5, 0, 0.72), P('pancakes', -16, -23, 0, 1.05), P('butter', 28, 20, 40), P('jamjar', 44, 11), P('jamjar', 7, 2.5, 0, 0.9, { hue: 1 }), P('syrup', 7, -1.5, 0, 0.9),
    P('juice', 32.4, 0.4), P('juice', -34, 0, 0, 0.9), P('juice', -51, -3.4), P('mug', 0, 22, 0, 1, { hue: 1 }), P('mug', 40, -20, 150), P('sugarbowl', 17, -8), P('croissant', 14, -4, 40, 0.9), P('croissant', -30, 1, 100, 0.9), P('eggcup', 38, 0.5), P('eggcup', -36, 16.6), P('milk', -28, -20, 0, 0.95), P('milk', 53, -14, 0, 0.8),
    P('banana', -56, -12, 30, 0.8), P('apple', 58, 14), P('tin', -59, -3, 20), P('apple', -14, -44), P('shaker', 34, 36), P('shaker', 37, 34.6, 0, 1, { hue: 1 }), P('butter', 36, -34, 70, 0.7),
    P('newspaper', -2, -28, 8, 0.6), P('spoon', 41.6, 5, 20), P('knife', 22, 24.5, 45), P('fork', -44.4, 19.6, 0, 0.72), P('knife', -31.6, 21.4, 0, 0.72), P('coaster', 32.4, 0.4), P('coaster', -51, -3.4), P('coaster', 0, 22), P('crumbs', 13, 28), P('crumbs', -1, -1), P('crumbs', -18, 30.5), P('napkin', -14, 15, 30, 0.8), P('pencil', 12, -31.6, 84), P('pencil', -30, 16.5, 40), P('pencil', 58, -4, 10),
  ],
  loose: { kind: 'hoop', count: 40 },
};
