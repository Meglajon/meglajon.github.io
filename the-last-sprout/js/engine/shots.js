import { TOWER } from '../config.js';
import { hurtEnemy, hurtEveryoneNear, pushAway, setAlight } from './enemies.js';

const BRANDY_BUTTER_SPLASH = 62;
const FREEZE_SECONDS = 1;

export function fireShot(world, angle, { from, damageShare = 1, small = false }) {
  world.shots.push({
    x: Math.cos(angle) * from,
    y: Math.sin(angle) * from,
    angle,
    damageShare,
    small,
    passesLeft: world.stats.pierce,
    alreadyHit: new Set(),
    spent: false,
  });
}

export function updateShots(world, seconds) {
  for (const shot of world.shots) {
    shot.x += Math.cos(shot.angle) * TOWER.shotSpeed * seconds;
    shot.y += Math.sin(shot.angle) * TOWER.shotSpeed * seconds;

    if (world.isOffScreen(shot, 20)) {
      shot.spent = true;
      continue;
    }
    const target = world.enemies.find((enemy) => isHit(shot, enemy));
    if (target) landShot(world, shot, target);
  }
}

function isHit(shot, enemy) {
  if (enemy.dead || shot.alreadyHit.has(enemy)) return false;
  const reach = enemy.kind.radius + TOWER.shotRadius;
  return Math.hypot(enemy.x - shot.x, enemy.y - shot.y) < reach;
}

function landShot(world, shot, enemy) {
  const { stats } = world;
  const lucky = world.random() < stats.critChance;
  const damage = damageAt(stats, enemy) * shot.damageShare * (lucky ? TOWER.critMultiplier : 1);

  shot.alreadyHit.add(enemy);
  if (shot.passesLeft > 0) shot.passesLeft -= 1;
  else shot.spent = true;

  world.announce('shotLanded', { x: shot.x, y: shot.y, lucky });
  if (stats.knockback) pushAway(enemy, stats.knockback * shot.damageShare);
  if (stats.burnShare) setAlight(enemy, damage * stats.burnShare);
  if (!enemy.kind.boss && world.random() < stats.freezeChance) enemy.frozenFor = FREEZE_SECONDS;

  hurtEnemy(world, enemy, damage);
  splash(world, shot, damage, enemy);
}

function damageAt(stats, { x, y }) {
  const isNear = Math.hypot(x, y) < TOWER.lineRadius;
  return stats.damage * (1 + (isNear ? stats.nearBonus : stats.farBonus));
}

function splash(world, shot, damage, enemy) {
  const boosted = world.isBoosted('brandyButter') ? BRANDY_BUTTER_SPLASH : 0;
  const radius = world.stats.splashRadius + boosted;
  if (!radius) return;
  world.announce('splash', { x: shot.x, y: shot.y, radius });
  hurtEveryoneNear(world, shot, radius, damage * TOWER.splashShare, enemy);
}
