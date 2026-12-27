// Numbers shared by every part of the game. One unit is about 2 cm of table.

export const STEP = 1 / 60;              // the engine always moves in steps this long
export const MAX_CARS = 8;
export const COUNTDOWN = 3.6;            // seconds between "everyone is ready" and "go"

// Racing between phones. Everyone's controls take effect this many steps late (a fifteenth of a
// second), and in that time the news reaches the other phones, so cars can be drawn where they
// really are. Places are judged at a moment every phone has already heard about.
export const INPUT_LAG = 4;
export const PLACES_LAG = 0.3;

export const LAP_CHOICES = [1, 2, 3, 5, 7, 10];
export const POINT_CHOICES = [3, 5, 7];
export const CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export const MODES = {
  race:      { name: 'Race',       text: 'First over the line after the last lap wins.' },
  cup:       { name: 'Cup',        text: 'One race in each room. Points for every finish, most points wins.' },
  breakaway: { name: 'Breakaway',  text: 'Get too far behind the leader and you are out. Last car left wins the round: two points for them, one for the runner-up.' },
  trial:     { name: 'Time trial', text: 'Just you, the clock and the ghost of your best lap.' },
};

// Computer drivers. top: share of full speed they use on the straights. pace: how briskly they
// corner. wait: how much they ease off when well ahead of the nearest person. chance: how often
// they bother to use a pick-up.
export const LEVELS = {
  gentle: { name: 'Gentle', top: 0.80, pace: 0.76, wobble: 0.30, wait: 0.22, chance: 0.35 },
  lively: { name: 'Lively', top: 0.90, pace: 0.86, wobble: 0.18, wait: 0.13, chance: 0.65 },
  fierce: { name: 'Fierce', top: 1.00, pace: 1.00, wobble: 0.06, wait: 0.00, chance: 1.00 },
};

// How fast everybody's cars are. Same for the whole race, so it is always fair.
export const SPEEDS = {
  steady: { name: 'Steady',   pace: 0.72 },
  quick:  { name: 'Quick',    pace: 0.86 },
  flat:   { name: 'Flat out', pace: 1.00 },
};

export const PHYSICS = {
  gravity: 46,
  brake: 38,
  reverseTop: 7,
  coast: 0.55,             // share of speed lost each second with nothing pressed
  carRadius: 0.92,
  carHeight: 1.0,
  stepUp: 0.55,            // the tallest lip a car can drive straight up
  fallDepth: -15,
  boostPush: 34,           // extra acceleration while boosting
  boostTop: 1.34,          // times normal top speed
  slipstream: 1.05,
  spinTime: 1.05,
  ghostTime: 1.6,          // no bumping for this long after being put back
};

// How far behind the leader you can be in Breakaway. It shrinks so a round always ends.
export const BREAKAWAY = { start: 40, end: 9, shrinkPerSecond: 1.5, pause: 3.2 };

// What different surfaces do. grip and top multiply the car's own numbers.
export const SURFACES = {
  road:  { grip: 1.00, top: 1.00, drag: 0 },
  table: { grip: 0.80, top: null, drag: 0.6 },   // top comes from the car's off-road rating
  slip:  { grip: 0.16, top: 1.00, drag: 0 },     // water, milk, oil
  stick: { grip: 1.10, top: 0.52, drag: 2.2 },   // gravy, syrup, jam
};
