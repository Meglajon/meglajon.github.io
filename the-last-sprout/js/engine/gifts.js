import { GIFTS } from '../config.js';
import { GIFT_TYPES } from '../data/gifts.js';
import { hurtEnemy } from './enemies.js';

export function updateGifts(world, seconds) {
  for (const type of Object.keys(world.boosts)) {
    world.boosts[type] -= seconds;
    if (world.boosts[type] <= 0) delete world.boosts[type];
  }

  for (const gift of world.gifts) gift.secondsLeft -= seconds;
  world.gifts = world.gifts.filter((gift) => gift.secondsLeft > 0);

  world.giftTimer -= seconds * world.stats.giftFrequency;
  if (world.giftTimer <= 0) {
    world.giftTimer = GIFTS.every;
    dropPair(world);
  }
}

/** Two different presents, side by side up the garden. Only one can be kept. */
function dropPair(world) {
  const types = Object.keys(GIFT_TYPES);
  const first = types.splice(Math.floor(world.random() * types.length), 1)[0];
  const second = types[Math.floor(world.random() * types.length)];

  const x = Math.min(world.halfWidth - 88, 230);
  const y = Math.max(-340, world.top * 0.55);
  world.gifts = [first, second].map((type, index) => ({
    type,
    x: index === 0 ? -x : x,
    y,
    secondsLeft: GIFTS.lifetime,
  }));
  world.announce('giftsLanded');
}

export function takeGift(world, gift) {
  const { seconds, heal, wards, damage } = GIFT_TYPES[gift.type];
  const { stats, tower } = world;
  const strength = stats.giftStrength;

  if (seconds) world.boosts[gift.type] = seconds * strength;
  if (heal) stats.hp = Math.min(stats.maxHp, stats.hp + heal * strength);
  if (wards) tower.wards += Math.round(wards * strength);
  if (damage) {
    for (const enemy of [...world.enemies]) {
      if (!world.isOffScreen(enemy)) hurtEnemy(world, enemy, stats.damage * damage * strength);
    }
  }

  world.gifts = [];
  world.announce('giftTaken', { gift: gift.type, x: gift.x, y: gift.y });
}
