import { TOWER } from '../config.js';
import { clamp } from './maths.js';
import { spawnEnemy } from './enemies.js';
import { hitTower } from './tower.js';

const BOSS_HIT_EVERY = 1.5;
const TURN_IN_STARTS = 400;
const TURN_IN_ENDS = 110;

/**
 * March down the garden, turning in towards the tower over the last stretch.
 * This keeps enemies spread across the screen instead of in one thin queue.
 * A negative speed walks back the other way.
 */
function walk(enemy, { seconds, pace }, speed) {
  const straightness = clamp((-enemy.y - TURN_IN_ENDS) / (TURN_IN_STARTS - TURN_IN_ENDS), 0, 1);
  moveTowards(enemy, enemy.x * straightness, speed * pace * seconds);
}

function runAtTower(enemy, { seconds, pace }, speed) {
  moveTowards(enemy, 0, speed * pace * seconds);
}

/** One step towards the point `targetX` on the tower's own line. */
function moveTowards(enemy, targetX, step) {
  const across = targetX - enemy.x;
  const down = -enemy.y;
  const distance = Math.hypot(across, down);
  if (distance < 1) return;
  enemy.x += (across / distance) * step;
  enemy.y += (down / distance) * step;
}

/** Shuffle from side to side while staying in front of the tower. */
function shuffle(enemy, { seconds, pace }, speed, rhythm) {
  enemy.x += Math.cos(enemy.age * rhythm) * speed * pace * seconds;
}

/** True once every `every` seconds, slowed by whatever is slowing the enemy. */
function isTimeToAct(enemy, { seconds, pace }, every) {
  enemy.timer -= seconds * pace;
  if (enemy.timer > 0) return false;
  enemy.timer += every;
  return true;
}

function throwFrom(enemy, world, type, sideways = 0) {
  const angle = Math.atan2(enemy.y, enemy.x) + sideways;
  const distance = Math.hypot(enemy.x, enemy.y) - enemy.kind.radius * 0.5;
  spawnEnemy(world, type, { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
}

/** A boss stands at the door and swings until somebody gives in. */
function swingAtDoor(enemy, context) {
  const reach = TOWER.radius + enemy.kind.radius * 0.8;
  if (context.distance > reach) return false;
  enemy.swing = (enemy.swing ?? 0.3) - context.seconds * context.pace;
  if (enemy.swing <= 0) {
    enemy.swing = BOSS_HIT_EVERY;
    hitTower(context.world, enemy.kind.damage, enemy);
  }
  return true;
}

export const BEHAVIOURS = {
  march(enemy, context) {
    walk(enemy, context, enemy.speed);
  },

  weave(enemy, context) {
    walk(enemy, context, enemy.speed);
    shuffle(enemy, context, enemy.speed * 1.5, 3.4);
  },

  throwFromRange(enemy, context) {
    const { range, throwEvery, creep } = enemy.kind;
    // Elves edge closer the longer they throw, so a stand-off cannot last.
    enemy.nerve ??= range;
    if (context.distance <= range) enemy.nerve -= creep * context.seconds;
    if (context.distance > enemy.nerve) {
      walk(enemy, context, enemy.speed);
      return;
    }
    shuffle(enemy, context, 22, 1.6);
    if (isTimeToAct(enemy, context, throwEvery)) throwFrom(enemy, context.world, 'snowball');
  },

  charge(enemy, context) {
    const { chargeDistance, chargeSpeed } = enemy.kind;
    if (enemy.mode === 'approach' && context.distance < chargeDistance) {
      enemy.mode = 'windUp';
      enemy.timer = 0.75;
      context.world.announce('gobble', { x: enemy.x, y: enemy.y });
    }
    if (enemy.mode === 'windUp') {
      enemy.timer -= context.seconds * context.pace;
      if (enemy.timer <= 0) enemy.mode = 'charge';
      return;
    }
    if (enemy.mode === 'charge') runAtTower(enemy, context, chargeSpeed);
    else walk(enemy, context, enemy.speed);
  },

  bossSummon(enemy, context) {
    if (!swingAtDoor(enemy, context)) walk(enemy, context, enemy.speed);
    if (isTimeToAct(enemy, context, enemy.kind.actEvery)) {
      throwFrom(enemy, context.world, enemy.kind.summons, -0.45);
      throwFrom(enemy, context.world, enemy.kind.summons, 0.45);
    }
  },

  bossBarrage(enemy, context) {
    if (!swingAtDoor(enemy, context)) walk(enemy, context, enemy.speed);
    if (isTimeToAct(enemy, context, enemy.kind.actEvery)) {
      for (const sideways of [-0.6, -0.3, 0, 0.3, 0.6]) {
        throwFrom(enemy, context.world, enemy.kind.summons, sideways);
      }
    }
  },

  bossCharge(enemy, context) {
    const { kind } = enemy;
    if (enemy.mode === 'charge') {
      runAtTower(enemy, context, kind.chargeSpeed);
      if (context.distance < TOWER.radius + kind.radius * 0.8) {
        hitTower(context.world, kind.damage, enemy);
        enemy.mode = 'retreat';
        enemy.timer = 1.7;
      }
      return;
    }
    if (enemy.mode === 'retreat') {
      walk(enemy, context, -kind.speed * 3.2);
      if (isTimeToAct(enemy, context, kind.actEvery)) enemy.mode = 'approach';
      return;
    }
    if (context.distance > 330) walk(enemy, context, enemy.speed);
    else shuffle(enemy, context, 60, 1.3);
    if (context.distance < 420 && isTimeToAct(enemy, context, kind.actEvery)) {
      enemy.mode = 'charge';
      context.world.announce('gobble', { x: enemy.x, y: enemy.y });
    }
  },
};
