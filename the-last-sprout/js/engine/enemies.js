import { VIEW, TOWER, GLOBE, CLOSE_SHAVE_DISTANCE } from '../config.js';
import { ENEMIES } from '../data/enemies.js';
import { clamp, distanceBetween } from './maths.js';
import { BEHAVIOURS } from './behaviours.js';
import { hitTower } from './tower.js';

const COLD_SNAP_SPEED = 0.35;
const BURN_SECONDS = 3;
const PUSH_FADE = 5;
const PUSH_LIMIT = 450;
const BOSS_PUSH_SHARE = 0.35; // of its own speed, so a boss always gains ground

export function spawnEnemy(world, type, { x, y, inTheMiddle = false } = {}) {
  const kind = ENEMIES[type];
  const place = x === undefined ? placeAtTop(world, kind, inTheMiddle) : { x, y };
  const { toughness, speed } = world.difficulty;

  // Tall phones would otherwise give some visitors a much longer walk.
  const walk = clamp(-world.top / 520, 0.85, 1.5);

  const enemy = {
    type,
    kind,
    ...place,
    hp: kind.hp * toughness,
    maxHp: kind.hp * toughness,
    armour: kind.armour * Math.sqrt(toughness),
    speed: kind.speed * speed * (kind.boss ? walk : walk * (0.92 + world.random() * 0.16)),
    pushX: 0,
    pushY: 0,
    age: world.random() * 10,
    timer: kind.actEvery ?? kind.throwEvery ?? 0,
    mode: 'approach',
    frozenFor: 0,
    burnFor: 0,
    burnPerSecond: 0,
    singedFor: 0,
    flash: 0,
    dead: false,
  };
  world.enemies.push(enemy);
  return enemy;
}

/** Somewhere along the top of the garden, out of sight. */
function placeAtTop(world, kind, inTheMiddle) {
  const reach = Math.min(world.halfWidth, VIEW.widestFront) - kind.radius - 14;
  return {
    x: inTheMiddle ? 0 : (world.random() * 2 - 1) * reach,
    y: world.top - VIEW.spawnMargin - (inTheMiddle ? kind.radius : 0),
  };
}

export function updateEnemies(world, seconds) {
  // Enemies can add more enemies while they act, so loop over a copy.
  for (const enemy of [...world.enemies]) {
    if (enemy.dead) continue;
    enemy.age += seconds;
    enemy.flash = Math.max(0, enemy.flash - seconds * 7);
    enemy.singedFor -= seconds;

    burn(world, enemy, seconds);
    if (enemy.dead) continue;
    applyPush(world, enemy, seconds);

    if (enemy.frozenFor > 0) {
      enemy.frozenFor -= seconds;
      continue;
    }

    const context = { world, seconds, pace: paceOf(world, enemy), distance: Math.hypot(enemy.x, enemy.y) };
    BEHAVIOURS[enemy.kind.behaviour](enemy, context);
    keepInFront(world, enemy);
    if (!enemy.kind.boss) checkContact(world, enemy);
  }
}

/** Nobody wanders off the sides or sneaks round the back. */
function keepInFront(world, enemy) {
  const side = world.halfWidth - enemy.kind.radius;
  enemy.x = clamp(enemy.x, -side, side);
  enemy.y = Math.min(enemy.y, -8);
}

/** Everything that slows an enemy down, as a share of its normal speed. */
function paceOf(world, enemy) {
  let pace = 1;
  const isNear = Math.hypot(enemy.x, enemy.y) < TOWER.lineRadius;
  if (isNear) pace *= 1 - world.stats.deepSnow;
  if (world.isBoosted('coldSnap')) pace *= COLD_SNAP_SPEED;
  return pace;
}

/** Nobody can be pushed off the top, where shots would never reach them. */
function applyPush(world, enemy, seconds) {
  const canBePushed = enemy.y > world.top + enemy.kind.radius;
  if (canBePushed) {
    enemy.x += enemy.pushX * seconds;
    enemy.y += enemy.pushY * seconds;
  }
  const fade = Math.max(0, 1 - PUSH_FADE * seconds);
  enemy.pushX *= fade;
  enemy.pushY *= fade;
}

function burn(world, enemy, seconds) {
  if (enemy.burnFor <= 0) return;
  enemy.burnFor -= seconds;
  hurtEnemy(world, enemy, enemy.burnPerSecond * seconds, { ignoreArmour: true, quiet: true });
}

function checkContact(world, enemy) {
  if (Math.hypot(enemy.x, enemy.y) > TOWER.radius + enemy.kind.radius * 0.6) return;
  enemy.dead = true;
  world.announce('enemyLanded', { x: enemy.x, y: enemy.y, enemy: enemy.type });
  hitTower(world, enemy.kind.damage, enemy);
}

export function hurtEnemy(world, enemy, amount, { ignoreArmour = false, quiet = false } = {}) {
  if (enemy.dead) return;
  const damage = ignoreArmour
    ? amount
    : Math.max(amount - enemy.armour, amount * TOWER.minimumDamageShare);

  enemy.hp -= damage;
  if (!quiet) enemy.flash = 1;
  if (enemy.hp <= 0) beatEnemy(world, enemy);
}

export function setAlight(enemy, totalDamage) {
  enemy.burnFor = BURN_SECONDS;
  enemy.burnPerSecond = Math.max(enemy.burnPerSecond, totalDamage / BURN_SECONDS);
}

/** Shoves an enemy directly away from the tower. Bosses barely notice. */
export function pushAway(enemy, strength) {
  const distance = Math.hypot(enemy.x, enemy.y) || 1;
  const force = strength * (enemy.kind.boss ? 0.12 : 22 / enemy.kind.radius);
  const alreadyPushed = Math.hypot(enemy.pushX, enemy.pushY);
  const limit = enemy.kind.boss ? enemy.speed * BOSS_PUSH_SHARE : PUSH_LIMIT;
  const extra = Math.min(force, Math.max(0, limit - alreadyPushed));
  enemy.pushX += (enemy.x / distance) * extra;
  enemy.pushY += (enemy.y / distance) * extra;
}

export function hurtEveryoneNear(world, centre, radius, damage, except = null) {
  for (const other of [...world.enemies]) {
    if (other === except || other.dead) continue;
    if (distanceBetween(centre, other) < radius + other.kind.radius) {
      hurtEnemy(world, other, damage);
    }
  }
}

function beatEnemy(world, enemy) {
  enemy.dead = true;
  const { x, y, kind, type } = enemy;
  const closeShave = Math.hypot(x, y) < CLOSE_SHAVE_DISTANCE && !kind.boss;

  world.enemiesBeaten += 1;
  if (closeShave) world.closeShaves += 1;
  chargeGlobe(world, closeShave);
  world.announce('enemyBeaten', { x, y, enemy: type, closeShave });

  if (kind.explosion) {
    const { radius, damage } = kind.explosion;
    world.announce('explosion', { x, y, radius });
    hurtEveryoneNear(world, enemy, radius, damage * world.difficulty.toughness, enemy);
  }
  if (kind.splitsInto) splitEnemy(world, enemy);
}

function chargeGlobe(world, closeShave) {
  const wasReady = world.globeCharge >= 1;
  const bonus = closeShave ? GLOBE.closeShaveMultiplier : 1;
  world.globeCharge = Math.min(
    1,
    world.globeCharge + GLOBE.chargePerKill * world.stats.globeCharge * bonus,
  );
  if (!wasReady && world.globeCharge >= 1) world.announce('globeReady');
}

function splitEnemy(world, { x, y, kind }) {
  const { type, count } = kind.splitsInto;
  for (let index = 0; index < count; index += 1) {
    const side = index - (count - 1) / 2;
    const angle = Math.atan2(y, x) + side * 0.5;
    const distance = Math.hypot(x, y) + 14;
    spawnEnemy(world, type, { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
  }
}
