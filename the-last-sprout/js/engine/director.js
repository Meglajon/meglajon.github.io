import { DIRECTOR } from '../config.js';
import { clamp, lerp } from './maths.js';

/**
 * Keeps the player near the edge. Plenty of health and an empty lawn bring the
 * next wave forward; a battered tower in a crowd earns a little breathing room.
 *
 * `comfort` is how things are going right now, from 0 to 1.
 * `heat` builds up slowly over the whole run.
 * `pressure` combines the two and sets how fast enemies arrive.
 */
export function updateDirector(world, seconds) {
  const crowd = world.enemies.filter(
    ({ x, y }) => Math.hypot(x, y) < DIRECTOR.crowdRadius,
  ).length;
  const crowding = clamp(crowd / DIRECTOR.crowdLimit, 0, 1);
  const comfortNow = 0.65 * world.healthShare + 0.35 * (1 - crowding);

  const ease = clamp(DIRECTOR.reactionSpeed * seconds, 0, 1);
  world.comfort = lerp(world.comfort, comfortNow, ease);

  const isWarmedUp = world.level >= DIRECTOR.heatFromLevel;
  if (isWarmedUp) {
    const drift = (world.comfort - DIRECTOR.comfortAimedFor) * DIRECTOR.heatSpeed * seconds;
    world.heat = clamp(world.heat + drift, DIRECTOR.minHeat, DIRECTOR.maxHeat);
  }
  world.pressure = world.heat * lerp(DIRECTOR.minPressure, DIRECTOR.maxPressure, world.comfort);
  if (world.tower.idleFor > DIRECTOR.idleSeconds) {
    world.pressure = Math.max(world.pressure, DIRECTOR.idlePressure);
  }
}
