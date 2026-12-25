import { GLOBE } from '../config.js';
import { hurtEnemy, pushAway } from './enemies.js';

/** The panic button. Returns false if it has not charged up yet. */
export function releaseGlobe(world) {
  if (world.globeCharge < 1 || world.phase !== 'fighting') return false;
  world.globeCharge = 0;
  blast(world, world.stats.globePower);
  return true;
}

/** A burst of snow that hurts everything near the tower and throws it back. */
export function blast(world, power = 1) {
  const radius = GLOBE.radius * Math.sqrt(power);
  const damage = world.stats.damage * GLOBE.damageMultiplier * power;
  world.announce('blast', { radius });

  for (const enemy of [...world.enemies]) {
    if (enemy.dead || Math.hypot(enemy.x, enemy.y) > radius + enemy.kind.radius) continue;
    pushAway(enemy, GLOBE.push);
    hurtEnemy(world, enemy, damage);
  }
}
