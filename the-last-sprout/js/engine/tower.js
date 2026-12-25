import { TOWER, LAST_STAND, HELPERS } from '../config.js';
import { angleDifference, turnTowards, TAU } from './maths.js';
import { fireShot } from './shots.js';
import { hurtEnemy } from './enemies.js';
import { blast } from './globe.js';

export function updateTower(world, seconds) {
  const { tower, stats } = world;
  tower.recoil = Math.max(0, tower.recoil - seconds * 7);
  tower.invincibleFor = Math.max(0, tower.invincibleFor - seconds);
  stats.hp = Math.min(stats.maxHp, stats.hp + stats.regen * seconds);

  regrowShield(world, seconds);
  workCannon(world, seconds);
  updateRobins(world, seconds);
  updateFairyLights(world, seconds);
}

function regrowShield({ tower, stats }, seconds) {
  if (!stats.shieldEvery || tower.shieldUp) return;
  tower.shieldTimer -= seconds;
  if (tower.shieldTimer <= 0) tower.shieldUp = true;
}

// ---------------------------------------------------------------- Shooting

/** The cannon does nothing by itself: the player points it and pulls the trigger. */
function workCannon(world, seconds) {
  const { tower, stats, playerAim } = world;
  tower.reload = Math.max(0, tower.reload - seconds);
  tower.idleFor += seconds;
  if (playerAim === null) return;

  tower.aim = turnTowards(tower.aim, playerAim, TOWER.turnSpeed * seconds);
  const linedUp = Math.abs(angleDifference(tower.aim, playerAim)) < TOWER.aimTolerance;
  if (!world.isFiring || !linedUp || tower.reload > 0) return;

  tower.reload = 1 / fireRateOf(world);
  tower.recoil = 1;
  tower.idleFor = 0;
  for (let barrel = 0; barrel < stats.barrels; barrel += 1) {
    const spread = (barrel - (stats.barrels - 1) / 2) * TOWER.barrelSpread;
    fireShot(world, tower.aim + spread, { from: TOWER.barrelLength });
  }
  world.announce('shotFired');
}

function fireRateOf(world) {
  let rate = world.stats.fireRate;
  if (world.isBoosted('mulledWine')) rate *= 2;
  if (world.healthShare <= LAST_STAND.threshold) rate *= LAST_STAND.fireBonus;
  return rate;
}

// ----------------------------------------------------------------- Helpers

function updateRobins(world, seconds) {
  const { tower, stats } = world;
  for (let robin = 0; robin < stats.robins; robin += 1) {
    tower.robinReloads[robin] = (tower.robinReloads[robin] ?? robin * 0.3) - seconds;
    if (tower.robinReloads[robin] > 0) continue;

    const target = nearestEnemy(world);
    if (!target) continue;
    tower.robinReloads[robin] = 1 / HELPERS.robinFireRate;
    fireShot(world, Math.atan2(target.y, target.x), {
      from: TOWER.radius * 0.6,
      damageShare: HELPERS.robinDamageShare,
      small: true,
    });
  }
}

function nearestEnemy(world) {
  const visible = world.enemies.filter((enemy) => !world.isOffScreen(enemy));
  return visible.reduce(
    (best, enemy) => (!best || Math.hypot(enemy.x, enemy.y) < Math.hypot(best.x, best.y) ? enemy : best),
    null,
  );
}

/** The lights swing back and forth across the front of the tower. */
export function fairyLightPositions({ tower, stats }) {
  return Array.from({ length: stats.fairyLights }, (_, index) => {
    const swing = Math.sin(tower.lightAngle + (index / stats.fairyLights) * TAU);
    const angle = -Math.PI / 2 + swing * HELPERS.lightSweep;
    return {
      x: Math.cos(angle) * HELPERS.lightReach,
      y: Math.sin(angle) * HELPERS.lightReach,
    };
  });
}

function updateFairyLights(world, seconds) {
  if (!world.stats.fairyLights) return;
  world.tower.lightAngle += HELPERS.lightSpeed * seconds;

  for (const light of fairyLightPositions(world)) {
    for (const enemy of [...world.enemies]) {
      if (enemy.singedFor > 0) continue;
      const reach = HELPERS.lightRadius + enemy.kind.radius;
      if (Math.hypot(enemy.x - light.x, enemy.y - light.y) > reach) continue;
      enemy.singedFor = HELPERS.lightHitEvery;
      hurtEnemy(world, enemy, world.stats.damage * HELPERS.lightDamageShare);
    }
  }
}

// -------------------------------------------------------------- Being hit

export function hitTower(world, baseDamage, attacker) {
  const { tower, stats } = world;
  if (tower.invincibleFor > 0 || world.phase !== 'fighting') return;
  if (absorbHit(world)) return;

  const wasHealthy = world.healthShare > LAST_STAND.mercyAbove;
  const damage = baseDamage * world.difficulty.damage * stats.damageTaken;
  stats.hp -= damage;
  world.announce('towerHit', { damage });

  if (stats.hp > 0) return;
  if (world.invincible) stats.hp = stats.maxHp;
  else if (wasHealthy) survivesByAWhisker(world);
  else if (stats.lives > 0) loseALife(world);
  else fall(world, attacker);
}

function absorbHit(world) {
  const { tower, stats } = world;
  if (tower.wards > 0) tower.wards -= 1;
  else if (tower.shieldUp) {
    tower.shieldUp = false;
    tower.shieldTimer = stats.shieldEvery;
  } else return false;

  world.announce('hitBlocked');
  return true;
}

/** No single blow may fell a tower that was not already in trouble. */
function survivesByAWhisker(world) {
  world.stats.hp = 1;
  world.tower.invincibleFor = LAST_STAND.mercySeconds;
  world.announce('narrowEscape');
}

function loseALife(world) {
  world.stats.lives -= 1;
  world.stats.hp = world.stats.maxHp * LAST_STAND.reviveHealth;
  world.tower.invincibleFor = LAST_STAND.reviveSeconds;
  world.announce('lifeLost');
  blast(world);
}

function fall(world, attacker) {
  world.stats.hp = 0;
  world.phase = 'over';
  world.beatenBy = attacker.type;
  world.announce('towerFell');
}
