// The garage. Each car is quick in its own way; tools/balance.js races them all
// against the clock and prints how close they come out.
//
// top    top speed                 accel  how hard it pulls away
// turn   how sharply it steers     grip   how little it slides
// weight who gets shoved in a bump rough  share of top speed kept off the road

export const CARS = [
  { id: 'pip',      name: 'Pip',      text: 'Little hatchback. Good at everything.',
    top: 23.1, accel: 21.5, turn: 3.05, grip: 7.6, weight: 1.00, rough: 0.70 },
  { id: 'dart',     name: 'Dart',     text: 'Low coupé, big wing. Flies on the straights, slow to wind up.',
    top: 24.7, accel: 16.8, turn: 2.88, grip: 7.7, weight: 0.95, rough: 0.60 },
  { id: 'nipper',   name: 'Nipper',   text: 'Beach buggy. Off the line like a startled cat.',
    top: 22.35, accel: 27.0, turn: 3.25, grip: 7.6, weight: 0.80, rough: 0.82 },
  { id: 'brick',    name: 'Brick',    text: 'Big-wheeled pick-up. Nobody shoves Brick.',
    top: 23.9, accel: 18.0, turn: 2.90, grip: 7.8, weight: 1.55, rough: 0.72 },
  { id: 'duchess',  name: 'Duchess',  text: 'Old rally saloon. Sticks to corners like jam.',
    top: 22.05, accel: 18.5, turn: 3.15, grip: 8.6, weight: 0.95, rough: 0.64 },
  { id: 'mudlark',  name: 'Mudlark',  text: 'Farm 4x4. Hardly notices leaving the road.',
    top: 23.0, accel: 22.0, turn: 3.03, grip: 7.7, weight: 1.30, rough: 0.92 },
];

// The same car at a gentler pace. Steering calms down with it, and gravity eases too, so a
// jump follows exactly the same arc whatever the speed. Corners slow you less at a gentle
// pace, which would favour the car with the highest top speed, so top speeds draw closer.
const MIDDLE = 23.1;
export const paced = (car, pace) => ({ ...car, top: (MIDDLE + (car.top - MIDDLE) * pace ** 2.4) * pace, accel: car.accel * pace, turn: car.turn * (0.45 + 0.55 * pace), gravity: pace * pace, pace });

export const COLOURS = [
  { id: 'red',    name: 'Post box',  hex: 0xd7263d },
  { id: 'orange', name: 'Satsuma',   hex: 0xff7a1a },
  { id: 'yellow', name: 'Custard',   hex: 0xffc82e },
  { id: 'green',  name: 'Sprout',    hex: 0x3fa34d },
  { id: 'teal',   name: 'Teapot',    hex: 0x12a89d },
  { id: 'blue',   name: 'Biro',      hex: 0x2563eb },
  { id: 'purple', name: 'Beetroot',  hex: 0x7c3aa8 },
  { id: 'pink',   name: 'Prawn',     hex: 0xff6fa5 },
  { id: 'white',  name: 'Milk',      hex: 0xf4f1ea },
  { id: 'black',  name: 'Burnt toast', hex: 0x2b2b30 },
];

export const BOT_NAMES = ['Crumpet', 'Noodle', 'Biscuit', 'Pickle', 'Waffle', 'Turnip', 'Gherkin', 'Muffin',
  'Treacle', 'Dumpling', 'Radish', 'Scone'];

export const carById = id => CARS.find(c => c.id === id) || CARS[0];
export const colourById = id => COLOURS.find(c => c.id === id) || COLOURS[0];
