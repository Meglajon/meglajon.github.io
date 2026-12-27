// Room six: a green-carpeted living room on Boxing Day evening, lit by the tree.
import { roundedRect } from '../../engine/maths.js';
import { P } from '../props.js';

export const fairylight = {
  id: 'fairylight', room: 'lounge', name: 'Fairy Light Dash',
  text: 'Past the tree, zigzag over the rug and leap between the presents.',
  look: 'lounge', tune: 'homework', width: 8.4,
  tables: [roundedRect(-90, -70, 90, 70, 4)], walls: [[[-67, -47], [67, -47], [67, 47], [-67, 47]]],
  road: [[-30, -24], [-16, -26.5], [0, -26], [16, -26.5], [30, -25], [39, -18], [41.5, -6], [41, 6], [34, 13.5], [24, 9], [17, -1], [8, -9.5], [-3, -8], [-8, 2], [-4, 13], [6, 19], [18, 21], [32, 24.5], [40, 32], [35, 40.5], [24, 42],
    [13, 42.2], [4, 42.4, { h: 1.9, gap: true }], [-9, 42.4, { h: 0.9 }], [-17, 41], [-24.5, 34], [-26, 23], [-25, 11], [-30, 1], [-37, -8], [-38, -17]],
  zones: [
    { kind: 'slip', look: 'tea', x: 25, z: 11, rx: 3.2, rz: 2.5, rot: 0.7 },
    { kind: 'stick', look: 'chocolate', x: -28.5, z: 16, rx: 2.6, rz: 3 },
    { kind: 'slip', look: 'tea', x: 6, z: -24.5, rx: 3.2, rz: 2.3 },
  ],
  hazards: [{ kind: 'slide', look: 'baubleroll', x: 10.4, z: 13.4, x2: 11.5, z2: 18, r: 1.5, every: 5.6 }],
  boosts: [[0.05, 0], [0.68, 0], [0.33, 0]],
  pickups: [0.13, 0.37, 0.56, 0.84],
  props: [
    P('leathersofa', 57, -1, -90), P('greysofa', -54, 34.5, 128, 0.74), P('floralchair', -54, -7, 62), P('beanbag', -44, 14, 20), P('tvcabinet', -54, -33, -45, 0.86, { hue: 1 }),
    P('bigtree', -5, -39), P('nativity', 19, -39.5), P('teaktable', 38, -39.5), P('teaktable', -23, -40, 0, 1, { hue: 1 }), P('snacktable', 56, 35, 0),
    P('giftbag', -32.5, -35.5, 18), P('giftbag', -15, -34.5, -8, 1, { hue: 1 }), P('giftbag', 3.5, -34.6, 24, 1, { hue: 2 }), P('hamper', -47, -22, -40), P('present', -10.5, -33.5, 10, 0.7, { hue: 1 }), P('present', 46, -34, 25, 0.9), P('present', -4, 32, 15, 1, { hue: 1 }), P('present', 5, 33, -20, 0.8),
    P('slipper', 46, 21, 160, 0.8), P('slipper', 23, 32, 78, 0.8), P('mincepie', 5, 5, 0, 0.8), P('bauble', -17, 4, 0, 0.8), P('mug', 30, 2, 30, 0.9), P('teddy', -18, 25, 60, 0.6),
    P('loungerug', 4, 3), P('remote', 33, -8, 30), P('remote', -14, 33, 100), P('cards', 9, 0, 20, 0.7), P('candycane', -16, -14, 60, 0.7), P('socks', 47, 18, 30, 0.7), P('crumbs', 24, -14), P('holly', -36, 42, 30),
  ],
  loose: { kind: 'chocolate', count: 30 },
};
