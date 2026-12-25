/**
 * Plays the game hundreds of times without a screen, to check the difficulty.
 *
 *   npm run balance            200 runs of each kind of player
 *   npm run balance -- 500     500 runs of each
 */
import { World } from '../js/engine/world.js';
import { DILEMMAS, chooseDilemma } from '../js/data/upgrades.js';
import { Autopilot } from '../js/engine/autopilot.js';
import { SIMULATION, VIEW } from '../js/config.js';

const RUNS = Number(process.argv[2] ?? 200);
const PHONE = { width: 560, height: 930, ground: VIEW.groundBelowTower };
const MAX_LEVEL = 80;

/** How quickly each kind of player spots a new target, and how true their aim is. */
const PLAYERS = {
  'not touching it': { hand: null },
  'first go': { hand: { reaction: 1.4, wobble: 0.3 } },
  beginner: { hand: { reaction: 0.75, wobble: 0.16 } },
  casual: { hand: { reaction: 0.5, wobble: 0.11 } },
  skilled: { hand: { reaction: 0.25, wobble: 0.06 } },
};

function playOnce({ hand }) {
  const world = new World(PHONE);
  const player = hand && new Autopilot(hand);
  const picks = [];
  const finishes = [];
  const health = [];

  while (world.phase !== 'over' && world.level < MAX_LEVEL) {
    world.startLevel(world.level);
    let ticks = 0;
    while (world.phase === 'fighting') {
      ticks += 1;
      if (player) {
        player.steer(world);
        if (ticks % 20 === 0 && shouldPanic(world)) world.shakeGlobe();
        if (world.gifts.length && ticks % 60 === 0) world.takeGiftOnSide(Math.random() < 0.5 ? -1 : 1);
      }
      world.step(SIMULATION.stepSeconds);
      world.takeAnnouncements();
      if (ticks % 30 === 0) health.push(world.healthShare);
      if (ticks > 60 * 240) throw new Error(`Level ${world.level} never ended`);
    }
    if (world.phase === 'over') break;

    finishes.push(world.healthShare);
    const dilemma = chooseDilemma(world.level, world.recentDilemmas);
    const pick = Math.random() < 0.5 ? 0 : 1;
    world.takeUpgrade(dilemma, dilemma.options[pick]);
    picks.push([dilemma.id, pick]);
    world.level += 1;
  }
  return { world, picks, finishes, health };
}

const shouldPanic = (world) =>
  world.enemies.filter(({ x, y }) => Math.hypot(x, y) < 250).length >= 5 || world.healthShare < 0.25;

const quantile = (values, share) => [...values].sort((a, b) => a - b)[Math.floor(values.length * share)];
const average = (values) => values.reduce((total, value) => total + value, 0) / values.length;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

for (const [name, player] of Object.entries(PLAYERS)) {
  const runs = Array.from({ length: RUNS }, () => playOnce(player));
  const times = runs.map(({ world }) => world.secondsSurvived);
  const health = runs.flatMap((run) => run.health);
  const finishes = runs.flatMap((run) => run.finishes);

  console.log(`\n${name}`);
  console.log(`  survived   ${[0.1, 0.5, 0.9].map((q) => clock(quantile(times, q))).join(' / ')} (10% / half / 90%)`);
  console.log(`  level      ${[0.1, 0.5, 0.9].map((q) => quantile(runs.map(({ world }) => world.level), q)).join(' / ')}`);
  console.log(`  health     ${(average(health) * 100).toFixed(0)}% on average, under half for ${(average(health.map((h) => h < 0.5)) * 100).toFixed(0)}% of the time`);
  console.log(`  finishes   ${(average(finishes.map((h) => h < 0.35)) * 100).toFixed(0)}% of cleared levels end under 35% health`);

  const falls = Array.from({ length: 20 }, (_, index) => runs.filter(({ world }) => world.level === index + 1).length);
  console.log(`  falls      ${falls.join(' ')}  (runs ending on level 1, 2, 3...)`);

  if (name !== 'casual') continue;
  console.log('  typical survival after picking the first option, compared with the second:');
  for (const { id, options } of DILEMMAS) {
    const timesFor = (pick) => runs
      .filter(({ picks }) => picks.some(([picked, which]) => picked === id && which === pick))
      .map(({ world }) => Math.log(world.secondsSurvived));
    const [first, second] = [timesFor(0), timesFor(1)];
    if (!first.length || !second.length) continue;
    const change = Math.exp(average(first) - average(second)) - 1;
    console.log(`    ${change >= 0 ? '+' : ''}${(change * 100).toFixed(0)}%  ${options[0].name} v ${options[1].name}`);
  }
}
