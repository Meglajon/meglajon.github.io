import { LEVELS, TOWER } from '../config.js';
import { ENEMIES, BOSS_ORDER } from '../data/enemies.js';
import { CHAPTERS } from '../data/chapters.js';
import { spawnEnemy } from './enemies.js';

export function chapterFor(level) {
  const index = Math.floor((level - 1) / LEVELS.bossEvery);
  return CHAPTERS[index % CHAPTERS.length];
}

export const isBossLevel = (level) => level % LEVELS.bossEvery === 0;

/** How hard a level is before the director has its say. */
export function difficultyOf(level) {
  const steps = level - 1;
  const crowd = LEVELS.gentleStart[steps] ?? 1;
  return {
    seconds: Math.min(LEVELS.maxSeconds, LEVELS.baseSeconds + LEVELS.secondsPerLevel * steps),
    threatPerSecond: crowd * LEVELS.baseThreatPerSecond * (1 + LEVELS.threatGrowth * steps),
    toughness: LEVELS.toughnessGrowth ** steps * LEVELS.toughnessRunaway ** (steps * steps),
    damage: LEVELS.damageGrowth ** steps,
    speed: 1 + LEVELS.speedGrowth * steps,
  };
}

export function startLevel(world, level) {
  world.level = level;
  world.phase = 'fighting';
  world.difficulty = difficultyOf(level);
  world.levelClock = 0;
  world.threatSaved = 1.2;
  world.nextEnemy = pickEnemy(world);
  world.boss = null;

  if (isBossLevel(level)) {
    const bossType = BOSS_ORDER[(level / LEVELS.bossEvery - 1) % BOSS_ORDER.length];
    world.boss = spawnEnemy(world, bossType, { inTheMiddle: true });
    introduce(world, bossType);
    return;
  }

  const newcomer = Object.keys(ENEMIES).find(
    (type) => ENEMIES[type].unlocksAt === level && !world.seenEnemies.includes(type),
  );
  if (newcomer) world.nextEnemy = newcomer;
  world.announce('levelStarted', { level });
}

export function updateLevel(world, seconds) {
  world.levelClock += seconds;
  const bossAlive = world.boss && !world.boss.dead;
  const stillSending = world.boss ? bossAlive : world.levelClock < world.difficulty.seconds;

  if (stillSending) {
    sendEnemies(world, seconds);
  } else if (world.enemies.length === 0) {
    clearLevel(world);
  }
}

/** Threat builds up over time and is spent on the next enemy in the queue. */
function sendEnemies(world, seconds) {
  const share = world.boss ? LEVELS.bossEscortShare : 1;
  world.threatSaved += world.difficulty.threatPerSecond * world.pressure * share * seconds;

  while (world.threatSaved >= ENEMIES[world.nextEnemy].threat) {
    world.threatSaved -= ENEMIES[world.nextEnemy].threat;
    introduce(world, world.nextEnemy);
    spawnEnemy(world, world.nextEnemy);
    world.nextEnemy = pickEnemy(world);
  }
}

function pickEnemy(world) {
  const available = Object.keys(ENEMIES).filter(
    (type) => ENEMIES[type].unlocksAt <= world.level,
  );
  return available[Math.floor(world.random() * available.length)];
}

function introduce(world, type) {
  if (world.seenEnemies.includes(type)) return;
  world.seenEnemies.push(type);
  if (world.level > 1) world.announce('newEnemy', { enemy: type });
}

function clearLevel(world) {
  world.phase = 'cleared';
  world.stats.hp = Math.min(world.stats.maxHp, world.stats.hp + TOWER.healBetweenLevels);
  world.gifts = [];
  world.shots = [];
  world.announce('levelCleared', { level: world.level });
}
