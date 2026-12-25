/**
 * Every number that shapes how the game feels lives in this file.
 * Distances are in world units (the short side of the screen is always
 * VIEW.shortSide units), times are in seconds and angles are in radians.
 */

export const VIEW = {
  shortSide: 560,
  spawnMargin: 40,
  groundBelowTower: 118, // the tower stands this far above the bottom edge
  widestFront: 380, // on wide screens, enemies still arrive within this far of the middle
};

export const SIMULATION = {
  stepSeconds: 1 / 60,
  maxStepsPerFrame: 5,
};

/** The tower as it stands at the start of a run. Upgrades change these values. */
export const STARTING_STATS = {
  // Health
  hp: 100,
  maxHp: 100,
  lives: 1,
  regen: 0,
  damageTaken: 1,
  shieldEvery: 0, // 0 means "no shield"

  // Sprout cannon
  damage: 10,
  fireRate: 4.2,
  barrels: 1,
  pierce: 0,
  splashRadius: 0,
  critChance: 0,
  nearBonus: 0,
  farBonus: 0,
  burnShare: 0,
  freezeChance: 0,
  knockback: 0,

  // Helpers
  robins: 0,
  fairyLights: 0,
  deepSnow: 0,

  // Presents and the snow globe
  giftFrequency: 1,
  giftStrength: 1,
  globeCharge: 1,
  globePower: 1,
};

export const TOWER = {
  radius: 44,
  shotSpeed: 660,
  shotRadius: 13,
  barrelLength: 46,
  barrelSpread: 0.1,
  turnSpeed: 16,
  aimTolerance: 0.25, // how closely the barrel must line up before it fires
  critMultiplier: 3,
  splashShare: 0.5,
  minimumDamageShare: 0.25, // armour can never block more than the rest
  lineRadius: 230, // the line in the snow that divides "near" from "far"
  lowestAim: 0.14, // the cannon stops just above level on either side
  healBetweenLevels: 2,
};

/** Rules that turn near-defeats into narrow escapes. */
export const LAST_STAND = {
  threshold: 0.25, // share of health at which the last stand begins
  fireBonus: 1.3,
  mercyAbove: 0.2, // a single hit cannot finish a tower healthier than this
  mercySeconds: 0.9,
  reviveHealth: 0.75,
  reviveSeconds: 2,
};

/**
 * The director watches how comfortable the player is and turns the pressure
 * up or down, within limits. The levels still get harder underneath it.
 */
export const DIRECTOR = {
  minPressure: 0.15,
  maxPressure: 2.3,
  reactionSpeed: 0.9,

  // Mercy is for people who are fighting back.
  idleSeconds: 3.5,
  idlePressure: 3,

  // Heat is slower and remembers: coast for a while and the visitors get bolder.
  comfortAimedFor: 0.46,
  heatFromLevel: 2,
  heatSpeed: 0.055,
  minHeat: 0.45,
  maxHeat: 3,
  crowdRadius: 270,
  crowdLimit: 7,
};

export const LEVELS = {
  baseSeconds: 22,
  secondsPerLevel: 0.7,
  maxSeconds: 36,
  baseThreatPerSecond: 0.86,
  threatGrowth: 0.07,
  toughnessGrowth: 1.05,
  toughnessRunaway: 1.006, // bites harder each level, so no run lasts for ever
  damageGrowth: 1.02,
  speedGrowth: 0.008,
  gentleStart: [0.45, 0.55, 0.65, 0.75, 0.83, 0.9, 0.95], // share of the usual crowd on the first levels
  bossEvery: 5,
  bossEscortShare: 0.36,
};

export const HELPERS = {
  robinDamageShare: 0.5,
  robinFireRate: 1.7,
  lightReach: 118,
  lightSweep: 1.35, // how far each side of straight ahead the lights swing
  lightSpeed: 1.7,
  lightRadius: 13,
  lightDamageShare: 0.9,
  lightHitEvery: 0.35,
};

export const GIFTS = {
  firstAfter: 11,
  every: 17,
  lifetime: 7,
  tapRadius: 62,
};

export const GLOBE = {
  chargePerKill: 0.036,
  closeShaveMultiplier: 2,
  radius: 340,
  damageMultiplier: 6,
  push: 420,
};

export const CLOSE_SHAVE_DISTANCE = 86;
