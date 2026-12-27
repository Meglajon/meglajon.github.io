// Races every car round every track against the clock and shows how evenly matched they are.
//   node tools/balance.js        average lap for each car, and the gap between best and worst
//   node tools/balance.js steady the same at another speed
//   node tools/balance.js grid   also full 6-car races, to see who tends to win in traffic
import { TRACKS } from '../js/data/tracks/index.js';
import { CARS } from '../js/data/cars.js';
import { Track } from '../js/engine/track.js';
import { Race } from '../js/engine/race.js';

const speed = ['steady', 'quick'].find(s => process.argv.includes(s)) || 'flat';
const LAPS = 3, table = {}, totals = CARS.map(() => 0);
for (const def of TRACKS) {
  table[def.name] = {};
  CARS.forEach((spec, k) => {
    // Everything except the car is the same: no hazards, no items, a steady driver.
    const track = new Track({ ...def, hazards: [] });
    const race = new Race({ track, entries: [{ id: 0, name: spec.name, car: spec.id, owner: 'bot' }], laps: LAPS, level: 'fierce', speed, items: false });
    while (race.time < 300 && race.cars[0].finish === null) { race.step(); race.events.length = 0; }
    const time = race.cars[0].finish ?? NaN;
    table[def.name][spec.name] = Number(time.toFixed(2));
    totals[k] += time;
  });
}
console.table(table);
const mean = totals.reduce((a, b) => a + b) / totals.length;
CARS.forEach((c, k) => console.log(`${c.name.padEnd(9)} ${totals[k].toFixed(1)}s  ${((totals[k] / mean - 1) * 100).toFixed(2)}%`));
console.log(`Slowest to fastest: ${(((Math.max(...totals) - Math.min(...totals)) / mean) * 100).toFixed(2)}%`);

if (process.argv.includes('grid')) {
  const wins = CARS.map(() => 0), places = CARS.map(() => 0), ROUNDS = 4;
  let falls = 0, races = 0;
  for (const def of TRACKS) for (let r = 0; r < CARS.length * ROUNDS / 2; r++) {
    const entries = CARS.map((_, i) => ({ id: i, name: '', car: CARS[(i + r) % CARS.length].id, owner: 'bot' }));
    const race = new Race({ track: new Track(def), entries, laps: 3, level: 'lively', seed: r + 1 });
    while (race.time < 200 && race.cars.some(c => c.finish === null)) {
      race.step(); falls += race.events.filter(e => e.type === 'fall').length; race.events.length = 0; race.outbox.length = 0;
    }
    race.workOutPlaces(); races++;
    race.cars.forEach(c => { const k = CARS.indexOf(c.spec); places[k] += c.place; if (c.place === 1) wins[k]++; });
  }
  console.log(`\n${races} six-car races with items (${(falls / races).toFixed(1)} falls a race)`);
  CARS.forEach((c, k) => console.log(`${c.name.padEnd(9)} won ${String(wins[k]).padStart(3)}   average place ${(places[k] / races).toFixed(2)}`));
}
