// How much room each piece of scenery takes up. Round things have r, square things
// have w (across) and d (long); h is how tall. Sizes match the models in js/render/props.
// Anything listed under FLAT can be driven over.
const SIZES = {
  // Christmas table
  turkey: { r: 8.4, h: 6 }, dinner: { r: 6.2, h: 1.6 }, sideplate: { r: 4, h: 1.6 }, wineglass: { r: 1.7, h: 8 },
  candle: { r: 1.9, h: 7 }, cracker: { w: 2.6, d: 10, h: 2.6 }, gravyboat: { w: 3.6, d: 7.5, h: 4 }, pudding: { r: 5.2, h: 6 },
  piggies: { w: 7, d: 11, h: 2 }, roasties: { r: 5, h: 3.4 }, sprouts: { r: 5, h: 3.4 }, bauble: { r: 1.6, h: 3.2 },
  mincepie: { r: 2.1, h: 1.5 }, cranberry: { r: 2.6, h: 2 }, partyhat: { r: 2.6, h: 2.2 }, yulelog: { w: 4.6, d: 13, h: 4 },
  present: { w: 5, d: 5, h: 4.4 }, minitree: { r: 4.2, h: 13 }, shaker: { r: 1.2, h: 3.4 }, gingerbread: { w: 4.6, d: 6, h: 0.9 },
  custard: { r: 3, h: 6 }, biscuits: { r: 4.4, h: 3.4 },
  // Kitchen
  toaster: { w: 11, d: 7, h: 7.5 }, kettle: { r: 4.4, h: 10 }, mug: { r: 2.2, h: 4.4 }, milk: { r: 2.3, h: 10 },
  eggbox: { w: 6, d: 13, h: 2.6 }, tomato: { r: 2, h: 3 }, cheese: { w: 6, d: 5, h: 3.4 }, flour: { w: 6.4, d: 4.6, h: 9 },
  spice: { r: 1.5, h: 4.4 }, knifeblock: { w: 5, d: 7, h: 9 }, sponge: { w: 4, d: 6.4, h: 1.9 }, pan: { r: 5.4, h: 5.4 },
  bread: { w: 6, d: 12, h: 5.4 }, apple: { r: 2.1, h: 3.6 }, orange: { r: 2, h: 3.6 }, pepper: { r: 1.5, h: 8 }, grater: { w: 4.4, d: 3.4, h: 9 },
  cereal: { w: 11, d: 4, h: 15 }, cerealbowl: { r: 5, h: 3.2 }, toastrack: { w: 4.4, d: 8, h: 5 }, jamjar: { r: 2.2, h: 4.8 },
  juice: { r: 1.7, h: 6 }, friedegg: { r: 6.2, h: 1.5 }, pancakes: { r: 5, h: 4.4 }, butter: { w: 4, d: 7, h: 2.6 },
  teapot: { r: 4.4, h: 7 }, sugarbowl: { r: 2.4, h: 3 }, syrup: { r: 2.1, h: 8 }, croissant: { w: 4, d: 7, h: 2.6 }, eggcup: { r: 1.5, h: 4.4 },
  banana: { w: 3, d: 9, h: 2 }, tin: { r: 3.9, h: 6 },
  // Bathroom
  duck: { r: 2.9, h: 5 }, soap: { w: 3.6, d: 5.6, h: 1.8 }, shampoo: { r: 2.3, h: 10 }, boat: { w: 4.4, d: 9, h: 6 },
  toilet: { r: 8, h: 14 }, looroll: { r: 2.7, h: 5 }, basin: { r: 5.4, h: 22 }, scales: { w: 13, d: 13, h: 1.5 },
  basket: { r: 6.6, h: 14 }, slipper: { w: 4.8, d: 12, h: 3 }, toothpaste: { w: 3.2, d: 11, h: 2.4 }, rinsecup: { r: 2.1, h: 5 },
  loobrush: { r: 2.8, h: 9 }, bin: { r: 5, h: 11 }, nailbrush: { w: 2.8, d: 6, h: 2.2 }, bathsponge: { r: 3, h: 3 }, towels: { w: 11, d: 8, h: 6 },
  tap: { w: 9, d: 5, h: 9 }, whale: { r: 3.4, h: 4 },
  // Bedroom
  books: { w: 9, d: 12, h: 4 }, laptop: { w: 18, d: 13, h: 1.2 }, lamp: { r: 4, h: 16 }, globe: { r: 4.4, h: 11 }, calculator: { w: 5, d: 9, h: 1 },
  gluestick: { r: 1.1, h: 5 }, rubber: { w: 2, d: 4, h: 1.2 }, penpot: { r: 2.5, h: 5.4 }, notes: { w: 4, d: 4, h: 1 },
  alarmclock: { r: 3, h: 6 }, blocks: { w: 5, d: 5, h: 5 }, teddy: { r: 5, h: 10 }, dino: { w: 4, d: 9, h: 7 }, trainer: { w: 4.8, d: 12, h: 5 },
  robot: { r: 2.8, h: 8 }, drum: { r: 4, h: 4.4 }, ball: { r: 3.6, h: 7 }, castle: { w: 13, d: 13, h: 9 }, bedleg: { r: 2.6, h: 26 },
  headphones: { r: 4, h: 2.4 }, frame: { w: 8, d: 3, h: 9 }, yoyo: { r: 1.9, h: 2 }, tractor: { w: 4.4, d: 8, h: 5 }, plantpot: { r: 3.4, h: 10 },
  // Cottage
  sofa: { w: 38, d: 15, h: 13 }, armchair: { r: 8.2, h: 12 }, sidetable: { w: 8, d: 7, h: 9 }, tvcabinet: { w: 9, d: 34, h: 20 }, toybox: { w: 12, d: 9, h: 6 }, legobase: { w: 9, d: 7, h: 3 }, woodburner: { w: 9, d: 13, h: 14 },
  logbasket: { r: 3.4, h: 6 }, croc: { w: 4, d: 9.4, h: 3.4 }, boardgame: { w: 7, d: 7, h: 1.6 }, airer: { w: 26, d: 10, h: 22 }, boot: { w: 4, d: 11, h: 9 }, laundry: { r: 6, h: 9 },
  // Living room
  leathersofa: { w: 40, d: 17, h: 17 }, greysofa: { w: 40, d: 17, h: 17 }, floralchair: { r: 7.6, h: 18 }, beanbag: { r: 7, h: 9 }, bigtree: { r: 6, h: 28 }, nativity: { w: 25, d: 9, h: 17 }, teaktable: { w: 8, d: 7, h: 11 },
  snacktable: { w: 10, d: 13, h: 18 }, giftbag: { w: 5, d: 3, h: 9 }, hamper: { w: 9, d: 6.4, h: 5.4 },
};
export const FLAT = new Set(['knife', 'fork', 'spoon', 'holly', 'napkin', 'candycane', 'hobtop', 'newspaper', 'teatowel', 'plughole',
  'bathmat', 'toothbrush', 'paper', 'pencil', 'crayon', 'socks', 'cards', 'rug', 'traintrack', 'crumbs', 'cutter', 'coaster', 'dominoes', 'rolltrail', 'marbles', 'stars', 'persianrug', 'ruler', 'kerbend', 'loungerug', 'remote']);

export function footprint(prop) {
  if (FLAT.has(prop.type)) return null;
  const size = SIZES[prop.type];
  if (!size) throw new Error(`No size for prop "${prop.type}"`);
  const k = prop.k || 1, base = { x: prop.x, z: prop.z, y: 0, h: size.h * k, type: prop.type };
  return size.r ? { ...base, r: size.r * k } : { ...base, box: true, rot: prop.rot || 0, hw: (size.w * k) / 2, hd: (size.d * k) / 2 };
}

// Shorthand used by the track files: P('mug', x, z, turn in degrees, scale, extras)
export const P = (type, x, z, turn = 0, k = 1, extra = {}) => ({ type, x, z, rot: (turn * Math.PI) / 180, k, ...extra });
