// Room one: the Christmas dinner table, first with dinner on it, then pudding.
import { roundedRect, ellipse } from '../../engine/maths.js';
import { P } from '../props.js';

export const sprouts = {
  id: 'sprouts', room: 'christmas', name: 'Pass the Sprouts',
  text: 'Round the turkey, over the crackers and mind the gravy.',
  look: 'dinner', tune: 'jingle', width: 8.4,
  tables: [roundedRect(-65, -45, 65, 45, 12)],
  road: [[-20, 35], [0, 36], [22, 35], [44, 33], [55, 22], [50, 8], [36, 6], [26, 16], [12, 20], [2, 10], [6, -4], [20, -9], [38, -8],
    [54, -16], [53, -31], [38, -37], [20, -35], [9, -34, { h: 2.1, gap: true }], [-5, -34, { h: 0.9 }], [-14, -34], [-34, -36],
    [-52, -32], [-56, -16], [-45, -4], [-32, -2], [-24, 6], [-30, 15], [-44, 16], [-57, 21], [-55, 32], [-41, 36]],
  zones: [
    { kind: 'stick', look: 'gravy', x: 45, z: -20, rx: 5, rz: 3.4, rot: 0.5 },
    { kind: 'stick', look: 'gravy', x: 12, z: 18, rx: 3.4, rz: 2.2 },
    { kind: 'slip', look: 'cranberry', x: -52, z: -10, rx: 3.6, rz: 2.6 },
  ],
  hazards: [{ kind: 'slide', look: 'sproutroll', x: 33, z: 40.6, x2: 33, z2: 36.6, r: 1.7, every: 5 }],
  boosts: [[0.045, 1.5], [0.40, 0], [0.62, -1.5]],
  pickups: [0.15, 0.36, 0.6, 0.83],
  props: [
    P('turkey', -14, -13, 25), P('dinner', 38, 20, 0), P('dinner', 14, 5, 200, 0.9), P('dinner', 38, -23, 120, 0.95), P('dinner', -40, -20, 60),
    P('gravyboat', 24, -24, 70), P('gravyboat', 22, 26, 100, 0.8), P('roasties', -12, 14, 0, 1.05), P('sprouts', 8, -20, 0, 0.95), P('piggies', -8, 25, 90, 0.85),
    P('candle', -26, -18), P('candle', 0, -20), P('minitree', 22, 2, 0, 0.6), P('wineglass', 28, -16), P('wineglass', 47, -3, 0, 0.9), P('wineglass', -48, 8), P('wineglass', -28, -26, 0, 0.9),
    P('cracker', 2, -34, 90, 0.62), P('cracker', 2, -31.4, 86, 0.62), P('cracker', 2, -36.8, 93, 0.62), P('cracker', -38, 26, 80), P('cracker', 60, 5, 5, 0.8), P('cracker', -61, 3, 10, 0.8),
    P('bauble', -16, 3), P('bauble', -20, 28, 0, 1.1, { hue: 1 }), P('bauble', 60, 38, 0, 1, { hue: 2 }), P('bauble', -61, -40, 0, 1, { hue: 1 }), P('cranberry', -42, -12.5, 0, 0.8), P('shaker', 29, 1), P('shaker', 31.6, 0.2, 0, 1, { hue: 1 }),
    P('partyhat', 61, -40, 0, 1), P('partyhat', -36, 8, 0, 0.8, { hue: 1 }), P('present', -26, -42.2, 10, 0.7), P('mincepie', 25, -42), P('mincepie', -61, 41),
    P('knife', 46, 20, 0), P('fork', 30, 20, 0), P('knife', -31.6, -20, 0), P('fork', -48, -20, 0), P('holly', -14, -26, 20, 1.2), P('holly', 6, 28, 200), P('holly', -4, 4, 90), P('napkin', 52, -4, 20), P('napkin', -46, 25, 5, 0.8),
    P('crumbs', 40, 41), P('crumbs', -30, -27), P('candycane', 6, 42.2, 80), P('candycane', -63, -20, 10),
  ],
  loose: { kind: 'sprout', count: 26 },
};

export const pudding = {
  id: 'pudding', room: 'christmas', name: 'Pudding Lane',
  text: 'By candlelight. Two leaps to the kids’ table, and the train has right of way.',
  look: 'candlelit', tune: 'deck', width: 8,
  tables: [roundedRect(-67, -40, 22, 40, 10), ellipse(49, 0, 25, 31)],
  road: [[-34, 29], [-16, 29], [-2, 27], [9, 22], [21, 20, { h: 2.1, gap: true }], [34, 19.5, { h: 0.7 }], [42, 19.5], [54, 19], [65, 10], [62.5, -1], [65, -11], [56, -19.5],
    [45, -20.5], [33, -20, { h: 2.1, gap: true }], [19, -20, { h: 0.7 }], [10, -20], [-4, -26], [-20, -31], [-42, -31], [-58, -24], [-58, -10], [-44, -8], [-28, -14], [-12, -10],
    [-8, 4], [-20, 14], [-38, 13], [-56, 12], [-60, 23], [-49, 30]],
  zones: [
    { kind: 'stick', look: 'custard', x: -50, z: -28, rx: 4.6, rz: 3, rot: -0.4 },
    { kind: 'stick', look: 'custard', x: 62, z: 3, rx: 2.6, rz: 3.6 },
    { kind: 'slip', look: 'cream', x: -14, z: 10, rx: 4, rz: 2.6, rot: -0.7 },
  ],
  hazards: [{ kind: 'mover', look: 'train', speed: 10.5, cars: 2, spacing: 5.8, w: 2.8, d: 5, path: [[-46, 2], [-34, 5], [-24, 0], [-21, -14], [-25, -24], [-36, -24], [-42, -16], [-46, -6]] }],
  boosts: [[0.075, 0], [0.335, 0], [0.74, 1.4]],
  pickups: [0.03, 0.25, 0.5, 0.82],
  props: [
    P('pudding', 48, 0), P('yulelog', 3, -4, 20), P('yulelog', -36, 21, 90, 0.75), P('biscuits', -35, -1, 0, 0.7), P('custard', -14, 21, 0, 0.8), P('custard', 6, -31, 0, 0.9),
    P('minitree', 6, 8, 0, 0.8), P('candle', 13, 5), P('candle', -30, 36, 0, 0.8), P('candle', -52, 2), P('candle', 38, 8, 0, 0.8), P('candle', 38, -8, 0, 0.8), P('candle', -8, -36),
    P('mincepie', 15, 32), P('mincepie', 12, 34), P('mincepie', -33, -20, 0, 0.9), P('present', -50, 20, 15, 0.7), P('present', 14, -6, 40, 0.8, { hue: 1 }), P('present', 17, -34, 10, 0.8, { hue: 2 }),
    P('gingerbread', 45, 11, 30, 0.8), P('gingerbread', 47, -11, 160, 0.8), P('gingerbread', -14, -20, 80, 0.8), P('bauble', -4, 14, 0, 1, { hue: 1 }), P('bauble', -64, 34, 0, 1, { hue: 2 }), P('bauble', -64, -35), P('partyhat', 71.5, 0, 0, 0.7, { hue: 1 }),
    P('cracker', -63, 1, 0, 0.8), P('cracker', 0, 36.6, 90, 0.8), P('cracker', -32, -37, 88, 0.8), P('wineglass', -4, 20, 0, 0.8), P('wineglass', 55.5, -6.5, 0, 0.8),
    P('traintrack', 0, 0), P('holly', 48, 7.4, 0), P('holly', -46, 24, 60), P('spoon', 18, 14, 10), P('spoon', -46, 35.5, 88), P('candycane', 18, -12, 30), P('candycane', -60, -34, 60), P('napkin', 8, -13, 12, 0.8), P('stars', -4, -2), P('stars', -40, 34),
  ],
  loose: { kind: 'chocolate', count: 24 },
};
