import { SIMULATION } from '../config.js';

/**
 * A stand-in player. It works the cannon behind the title screen and in the
 * balance simulator. It never helps during a real game.
 *
 * reaction  seconds between looking for a new target
 * wobble    how far off its aim can be, in radians
 */
export class Autopilot {
  constructor({ reaction = 0.2, wobble = 0.08 } = {}) {
    this.reaction = reaction;
    this.wobble = wobble;
    this.wait = 0;
    this.target = null;
  }

  steer(world, seconds = SIMULATION.stepSeconds) {
    this.wait -= seconds;
    if (this.wait <= 0) {
      this.wait = this.reaction * (0.7 + world.random() * 0.6);
      this.target = mostUrgentEnemy(world);
      this.error = (world.random() - 0.5) * 2 * this.wobble;
    }
    if (!this.target || this.target.dead) {
      world.holdFire();
      return;
    }
    world.aimAndFire(Math.atan2(this.target.y, this.target.x) + this.error);
  }
}

/** The visible enemy that will reach the tower first. */
function mostUrgentEnemy(world) {
  const waitFor = (enemy) => Math.hypot(enemy.x, enemy.y) / enemy.speed;
  return world.enemies
    .filter((enemy) => !world.isOffScreen(enemy))
    .reduce((best, enemy) => (!best || waitFor(enemy) < waitFor(best) ? enemy : best), null);
}
