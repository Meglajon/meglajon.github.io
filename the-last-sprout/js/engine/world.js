import { STARTING_STATS, GIFTS, TOWER } from '../config.js';
import { clamp } from './maths.js';
import { applyUpgrade } from '../data/upgrades.js';
import { updateDirector } from './director.js';
import { startLevel, updateLevel } from './levels.js';
import { updateTower } from './tower.js';
import { updateShots } from './shots.js';
import { updateEnemies } from './enemies.js';
import { updateGifts, takeGift } from './gifts.js';
import { releaseGlobe } from './globe.js';

/**
 * The whole state of one run, with no drawing, sound or browser code in it.
 *
 * The tower stands at (0, 0) near the bottom of the garden, so everything in
 * front of it has a negative y. Anything worth seeing or hearing is announced
 * with `world.announce(...)`; the page reads those announcements once a frame.
 */
export class World {
  constructor({ width, height, ground, random = Math.random, checkpoint = null, invincible = false }) {
    this.random = random;
    this.invincible = invincible;
    this.resize({ width, height, ground });

    this.stats = { ...STARTING_STATS };
    this.level = 1;
    this.secondsSurvived = 0;
    this.enemiesBeaten = 0;
    this.closeShaves = 0;
    this.globeCharge = 0;
    this.heat = 1;
    this.recentDilemmas = [];
    this.upgradesTaken = [];
    this.seenEnemies = [];
    if (checkpoint) Object.assign(this, structuredClone(checkpoint));

    this.tower = {
      aim: -Math.PI / 2,
      reload: 0,
      idleFor: 0, // seconds since the cannon last fired
      robinReloads: [],
      lightAngle: 0,
      recoil: 0,
      wards: 0,
      shieldUp: false,
      shieldTimer: 0,
      invincibleFor: 0,
    };
    this.boosts = {}; // gift effects still running: { mulledWine: secondsLeft }
    this.playerAim = null; // the angle the player is pointing at, or null
    this.isFiring = false; // the cannon only ever fires while this is true

    this.enemies = [];
    this.shots = [];
    this.gifts = [];
    this.giftTimer = GIFTS.firstAfter;
    this.comfort = 1;
    this.pressure = 1;

    this.phase = 'ready'; // ready, fighting, cleared or over
    this.beatenBy = null;
    this.announcements = [];
  }

  /** `ground` is how much of the garden lies below the tower. */
  resize({ width, height, ground }) {
    this.halfWidth = width / 2;
    this.top = ground - height;
    this.bottom = ground;
  }

  announce(type, details = {}) {
    this.announcements.push({ type, ...details });
  }

  takeAnnouncements() {
    const waiting = this.announcements;
    this.announcements = [];
    return waiting;
  }

  startLevel(level = this.level) {
    startLevel(this, level);
  }

  step(seconds) {
    if (this.phase !== 'fighting') return;
    this.secondsSurvived += seconds;

    updateDirector(this, seconds);
    updateLevel(this, seconds);
    updateTower(this, seconds);
    updateShots(this, seconds);
    updateEnemies(this, seconds);
    updateGifts(this, seconds);

    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
    this.shots = this.shots.filter((shot) => !shot.spent);
  }

  /** Point the cannon without firing it. It only swings across the front. */
  aim(angle) {
    const isBehind = Math.sin(angle) > 0;
    const forward = isBehind ? (Math.cos(angle) < 0 ? -Math.PI : 0) : angle;
    this.playerAim = clamp(forward, TOWER.lowestAim - Math.PI, -TOWER.lowestAim);
  }

  aimAndFire(angle) {
    this.aim(angle);
    this.isFiring = true;
  }

  holdFire() {
    this.isFiring = false;
  }

  /** Take the present under a tap. Returns true if there was one. */
  tapAt(point) {
    const gift = this.gifts.find(
      ({ x, y }) => Math.hypot(point.x - x, point.y - y) < GIFTS.tapRadius,
    );
    if (gift) takeGift(this, gift);
    return Boolean(gift);
  }

  takeGiftOnSide(side) {
    const gift = this.gifts.find(({ x }) => Math.sign(x) === side);
    if (gift) takeGift(this, gift);
  }

  shakeGlobe() {
    return releaseGlobe(this);
  }

  takeUpgrade(dilemma, upgrade) {
    applyUpgrade(this.stats, upgrade);
    this.upgradesTaken.push(upgrade.name);
    this.recentDilemmas = [dilemma.id, ...this.recentDilemmas].slice(0, 7);
  }

  get healthShare() {
    return this.stats.hp / this.stats.maxHp;
  }

  /** 0 when calm, 1 when the next hit could be the last. Drives the music. */
  get danger() {
    return Math.min(1, Math.max(0, 1 - this.comfort));
  }

  isBoosted(gift) {
    return (this.boosts[gift] ?? 0) > 0;
  }

  isOffScreen({ x, y }, margin = 0) {
    const isPastSide = Math.abs(x) > this.halfWidth + margin;
    return isPastSide || y < this.top - margin || y > this.bottom + margin;
  }

  /** Just enough to carry on from the start of the current level. */
  toCheckpoint() {
    const {
      stats, level, secondsSurvived, enemiesBeaten, closeShaves, globeCharge, heat,
      recentDilemmas, upgradesTaken, seenEnemies,
    } = this;
    return structuredClone({
      stats, level, secondsSurvived, enemiesBeaten, closeShaves, globeCharge, heat,
      recentDilemmas, upgradesTaken, seenEnemies,
    });
  }
}
