/**
 * Everything that marches on the tower.
 *
 * threat     what one costs from the level's budget; 0 is never sent on its own
 * unlocksAt  first level on which it can appear
 * behaviour  name of a function in engine/behaviours.js
 * crumbs     colours of the bits it bursts into
 */
export const ENEMIES = {
  pudding: {
    name: 'Christmas pudding',
    warning: 'Rolls straight at you',
    behaviour: 'march',
    hp: 24, speed: 46, damage: 9, armour: 0, radius: 22, size: 58,
    threat: 1, unlocksAt: 1,
    crumbs: ['#5b2c1a', '#8a4a2b', '#fff6e5'],
  },
  gingerbread: {
    name: 'Gingerbread man',
    warning: 'Quick on his feet',
    behaviour: 'march',
    hp: 13, speed: 88, damage: 6, armour: 0, radius: 18, size: 56,
    threat: 0.9, unlocksAt: 1,
    crumbs: ['#b5652b', '#d98a45', '#ffffff'],
  },
  bauble: {
    name: 'Runaway bauble',
    warning: 'Weaves from side to side',
    behaviour: 'weave',
    hp: 9, speed: 66, damage: 5, armour: 0, radius: 16, size: 44,
    threat: 0.6, unlocksAt: 2,
    crumbs: ['#d11f3a', '#f3b93f', '#ff8fa0'],
  },
  cracker: {
    name: 'Christmas cracker',
    warning: 'Explodes. Pop it while it is in a crowd',
    behaviour: 'march',
    hp: 18, speed: 56, damage: 18, armour: 0, radius: 20, size: 66,
    threat: 1.7, unlocksAt: 3,
    explosion: { radius: 95, damage: 38 },
    crumbs: ['#7a1fa2', '#f3b93f', '#ffffff'],
  },
  snowman: {
    name: 'Snowman',
    warning: 'Slow and tough. Breaks into snowballs',
    behaviour: 'march',
    hp: 72, speed: 30, damage: 16, armour: 0, radius: 28, size: 82,
    threat: 2.9, unlocksAt: 4,
    splitsInto: { type: 'snowball', count: 2 },
    crumbs: ['#ffffff', '#cfe0f5', '#f07c1f'],
  },
  elf: {
    name: 'Rogue elf',
    warning: 'Throws snowballs from a distance',
    behaviour: 'throwFromRange',
    hp: 26, speed: 54, damage: 6, armour: 0, radius: 19, size: 62,
    threat: 2.1, unlocksAt: 6,
    range: 330, throwEvery: 2.6, creep: 9,
    crumbs: ['#d11f3a', '#2f8f4e', '#f6cfa8'],
  },
  nutcracker: {
    name: 'Nutcracker',
    warning: 'Armoured. Light shots barely scratch him',
    behaviour: 'march',
    hp: 42, speed: 40, damage: 13, armour: 4, radius: 22, size: 78,
    threat: 2.8, unlocksAt: 7,
    crumbs: ['#c8202f', '#1d1b2e', '#f3b93f'],
  },
  turkey: {
    name: 'Furious turkey',
    warning: 'Creeps up, then charges',
    behaviour: 'charge',
    hp: 40, speed: 40, damage: 15, armour: 0, radius: 24, size: 76,
    threat: 2.6, unlocksAt: 9,
    chargeDistance: 340, chargeSpeed: 165,
    crumbs: ['#7a4322', '#d9832e', '#d11f3a'],
  },

  // Never sent on its own: thrown by elves and dropped by snowmen.
  snowball: {
    name: 'Snowball',
    behaviour: 'march',
    hp: 4, speed: 105, damage: 6, armour: 0, radius: 11, size: 26,
    threat: 0, unlocksAt: Infinity,
    crumbs: ['#ffffff', '#cfe0f5'],
  },

  // Bosses
  puddingKing: {
    name: 'The Flaming Pudding',
    warning: 'Drops little puddings as he rolls',
    behaviour: 'bossSummon',
    boss: true,
    hp: 400, speed: 19, damage: 17, armour: 0, radius: 56, size: 168,
    threat: 0, unlocksAt: Infinity,
    summons: 'pudding', actEvery: 4.4,
    crumbs: ['#5b2c1a', '#ff9d2e', '#fff6e5'],
  },
  snowKing: {
    name: 'The Snow King',
    warning: 'Hurls snowballs in handfuls',
    behaviour: 'bossBarrage',
    boss: true,
    hp: 380, speed: 16, damage: 17, armour: 1, radius: 56, size: 176,
    threat: 0, unlocksAt: Infinity,
    summons: 'snowball', actEvery: 4.8,
    crumbs: ['#ffffff', '#cfe0f5', '#f3b93f'],
  },
  turkeyKing: {
    name: 'The Turkey Who Got Away',
    warning: 'Charges, backs off and charges again',
    behaviour: 'bossCharge',
    boss: true,
    hp: 400, speed: 34, damage: 15, armour: 0, radius: 54, size: 172,
    threat: 0, unlocksAt: Infinity,
    chargeSpeed: 190, actEvery: 3.4,
    crumbs: ['#7a4322', '#d9832e', '#d11f3a'],
  },
};

export const BOSS_ORDER = ['puddingKing', 'snowKing', 'turkeyKing'];
