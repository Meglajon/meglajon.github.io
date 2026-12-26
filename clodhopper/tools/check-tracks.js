// Rides every built-in and shared track with a computer rider, to prove each can be finished.
//   npm run check   says which tracks can be finished, and how fast
//   npm run pace    also saves the rides, which become the pace rider in the game
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { robotBest } from '../js/autopilot.js';
import { Track, readLayout } from '../js/track.js';
import { TRACKS } from '../data/tracks.js';

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const write = process.argv.includes('--write'), pace = {};
let failed = 0;
const report = (name, layout, tries) => {
  const pieces = readLayout(layout);
  if (!pieces) { failed++; console.log(`BAD LAYOUT  ${name}`); return null; }
  const track = new Track(pieces), seen = new Set(), best = robotBest(track, tries, { random, seen });
  if (!best.time) failed++;
  console.log(best.time ? `ok   ${best.time.toFixed(2)}s` : `stuck at ${best.reached.toFixed(0)} m`,
    ` ${name}, ${track.finish} m, stars reached ${seen.size}/${track.stars.length}`);
  if (seen.size < track.stars.length) console.log('     missed star', track.stars.map((s, i) => (seen.has(i) ? '' : i + 1)).filter(Boolean).join(' '));
  return best;
};
for (const t of TRACKS) {
  const best = report(t.name, t.layout, 700);
  if (best?.time) pace[t.id] = { time: +best.time.toFixed(2), path: best.path };
}
const folder = new URL('../tracks/', import.meta.url);
for (const file of readdirSync(folder).filter(f => f.endsWith('.json'))) {
  const t = JSON.parse(readFileSync(new URL(file, folder)));
  report(`${t.name} (${file})`, t.layout, 200);
}
if (write) writeFileSync(new URL('../data/pace.json', import.meta.url), JSON.stringify(pace));
process.exitCode = failed ? 1 : 0;
