// Quick checks on the rules of the game. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Track, hazardAt } from '../js/engine/track.js';
import { Race } from '../js/engine/race.js';
import { TRACKS, CUPS, trackById } from '../js/data/tracks/index.js';
import { CARS } from '../js/data/cars.js';
import { chooseItem, ITEM_IDS } from '../js/data/items.js';
import { seeded } from '../js/engine/maths.js';
import { blendBoard, bestTimes, listFor, recordTime, cleanName, clock, clearBoard } from '../js/store.js';
import { cleanCode, makeCode } from '../js/net/room.js';
import { cleanSetup, cleanSettings, fairEvent } from '../js/net/clean.js';
import { packet, unwrap } from '../js/net/relay.js';
import { HostClock } from '../js/net/clock.js';
import { SONGS } from '../js/audio/songs.js';
import { renderSong, barsOf } from '../js/audio/band.js';
import { engineLoop, ENGINES } from '../js/audio/engine.js';

const bots = n => Array.from({ length: n }, (_, i) => ({ id: i, name: `Bot ${i}`, car: CARS[i % CARS.length].id, colour: 'red', owner: 'bot' }));
const run = (race, until, limit = 400) => { while (!until(race) && race.time < limit) { race.step(); race.outbox.length = 0; } return race; };

test('every race finishes, with everyone placed and times in order', () => {
  for (const def of TRACKS) {
    const race = run(new Race({ track: new Track(def), entries: [{ ...bots(1)[0], owner: 'me' }, ...bots(4).slice(1)], laps: 1 }), r => r.time > 1);
    race.cars[0].owner = 'bot'; run(race, r => r.cars.every(c => c.finish !== null));
    const results = race.results();
    assert.equal(results.length, 4, def.name);
    assert.deepEqual(results.map(r => r.time), results.map(r => r.time).sort((a, b) => a - b));
  }
});

test('nobody moves before the lights go out', () => {
  const race = run(new Race({ track: new Track(TRACKS[0]), entries: bots(6) }), r => r.time > -0.1);
  assert.ok(race.cars.every(c => c.speed === 0));
});

test('driving off the table costs time but puts you back on the road', () => {
  const track = new Track(trackById('sprouts')), race = new Race({ track, entries: [{ ...bots(1)[0], owner: 'me' }], items: false });
  const seen = new Set();
  while (race.time < 12) { race.step({ steer: 0, go: 1, brake: 0 }); race.events.forEach(e => seen.add(e.type)); race.events.length = 0; if (seen.has('back')) break; }
  assert.ok(seen.has('fall') && seen.has('back'));
  assert.ok(track.onTable(race.cars[0].x, race.cars[0].z) && Math.abs(race.cars[0].lat) < 1);
});

test('cutting across the table does not count as progress', () => {
  const track = new Track(trackById('sprouts')), race = new Race({ track, entries: [{ ...bots(1)[0], owner: 'me' }], items: false });
  run(race, r => r.time > 0);
  const car = race.cars[0], before = car.dist, far = track.pose(track.length * 0.6);
  car.x = far.x; car.z = far.z; race.step();
  assert.ok(Math.abs(car.dist - before) < 20);
});

test('Breakaway knocks cars out until someone reaches the target', () => {
  const race = run(new Race({ track: new Track(trackById('tiles')), entries: bots(4), mode: 'breakaway', target: 3 }), r => r.over, 600);
  assert.ok(race.over[0].score >= 3);
});

test('two phones agree about where a car is', () => {
  const track = new Track(trackById('carpet')), entries = [{ id: 0, name: 'A', car: 'pip', colour: 'red', owner: 'host' }, { id: 1, name: 'B', car: 'dart', colour: 'blue', owner: 'p1' }];
  const host = new Race({ track, entries, me: 'host', host: true, items: false }), guest = new Race({ track, entries, me: 'p1', host: false, items: false });
  for (let i = 0; i < 900; i++) {
    host.step(host.time > 0 ? host.driver(host.cars[0]).think(1 / 60, host.time, host.cars) : undefined); guest.step();
    if (i % 3 === 0) guest.unpack(JSON.parse(JSON.stringify(host.pack(host.cars[0]))));
  }
  assert.ok(Math.hypot(host.cars[0].x - guest.cars[0].x, host.cars[0].z - guest.cars[0].z) < 0.6);
});

// Three phones whose messages take a while to arrive, and not always equally long.
function laggyRace(seconds, watch) {
  const random = seeded(4), owners = ['host', 'p1', 'p2'], track = new Track(trackById('breakfast'));
  const entries = owners.map((owner, id) => ({ id, name: owner, car: ['pip', 'dart', 'brick'][id], colour: 'red', owner }));
  const phones = owners.map((me, i) => ({ race: new Race({ track, entries, me, host: i === 0, items: false, laps: 1 }), post: [] }));
  const send = (to, now, hops, act) => to.post.push([now + hops * (0.04 + random() * 0.05), act]);
  for (let f = 0; f < seconds * 60; f++) {
    const now = f / 60;
    phones.forEach((phone, i) => {
      const { race } = phone, others = phones.filter(p => p !== phone), hops = p => (i && p !== phones[0] ? 2 : 1);
      phone.post = phone.post.filter(([at, act]) => at > now || act(race));
      race.step(race.time > 0 ? race.driver(race.player).think(1 / 60, race.time, race.cars) : undefined); race.events.length = 0;
      for (const e of race.outbox.splice(0)) others.forEach(p => send(p, now, hops(p), r => { r.hear(e); }));
      if (f % 2) { const list = JSON.parse(JSON.stringify(race.pack(race.player))); others.forEach(p => send(p, now, hops(p), r => { r.unpack(list); })); }
    });
    if (phones[0].race.time > 2 && !phones.some(p => p.race.over)) watch(phones.map(p => p.race));
  }
}

test('lagging phones never both think they are in front', () => {
  let looks = 0, apart = 0;
  laggyRace(45, races => { looks++; if (new Set(races.map(r => r.player.place)).size < 3) apart++; });
  assert.ok(looks > 1000 && apart / looks < 0.02, `${apart} of ${looks}`);
});

test('other people\u2019s cars move smoothly through the lag', () => {
  const seen = [], jolts = [];
  laggyRace(20, races => {
    const c = races[1].cars[2]; seen.push([c.x, c.z]);
    if (seen.length > 2) { const [a, b, d] = seen.slice(-3); jolts.push(Math.hypot(d[0] - 2 * b[0] + a[0], d[1] - 2 * b[1] + a[1])); }
  });
  jolts.sort((a, b) => a - b);
  assert.ok(jolts[Math.floor(jolts.length * 0.95)] < 0.04, `${jolts[Math.floor(jolts.length * 0.95)]}`);
});

test('the shared clock finds the host\u2019s time and never lurches', () => {
  const clock = new HostClock(), random = seeded(9); let last = null;
  for (let t = 0; t < 20000; t += 16) {
    if (t % 1008 === 0) { const there = 20 + random() * 120, back = 20 + random() * 120; clock.heard(t - there - back, t - back + 5000, t); }
    const time = clock.read(t); if (last !== null) assert.ok(Math.abs(time - last - 16) < 1 || t < 2100); last = time;
  }
  assert.ok(Math.abs(last - (19984 + 5000)) < 45);
});

test('messages left over from the last race cannot freeze a car', () => {
  const track = new Track(trackById('tiles')), entries = [{ id: 0, name: 'A', car: 'pip', colour: 'red', owner: 'host' }, { id: 1, name: 'B', car: 'dart', colour: 'blue', owner: 'p1' }];
  const race = (me, host, seed) => new Race({ track, entries, me, host, items: false, seed });
  const old = run(race('p1', false, 1), r => r.time > 60), mine = race('host', true, 2), theirs = race('p1', false, 2);
  assert.equal(mine.unpack(old.pack(old.cars[1])), null);
  run(theirs, r => r.time > 1); theirs.cars[1].x += 3;
  assert.ok(mine.unpack(theirs.pack(theirs.cars[1])));
});

test('hazards depend only on the clock', () => {
  for (const def of TRACKS) for (const h of def.hazards) assert.deepEqual(hazardAt(h, 12.34), hazardAt(structuredClone({ ...h, track: undefined }), 12.34));
});

test('the leader gets defence, the back marker gets speed', () => {
  const random = seeded(4), count = place => { const n = Object.fromEntries(ITEM_IDS.map(i => [i, 0])); for (let i = 0; i < 2000; i++) n[chooseItem(random, place, 8)]++; return n; };
  const first = count(1), last = count(8);
  assert.ok(first.jam + first.bubble > first.fizz + first.cork && last.fizz + last.cork > last.jam + last.bubble);
});

test('scoreboards blend without duplicates, and nonsense from other phones is ignored', () => {
  clearBoard();
  const good = { name: 'Amy', car: 'pip', colour: 'pink', time: 21.5, when: 1 };
  blendBoard({ sprouts: { lap: [good, good, { ...good, time: 'fast' }, { ...good, time: 0.2 }, null], bogus: [good] }, nowhere: { lap: [good] } });
  blendBoard({ sprouts: { lap: [good, { ...good, name: '<b>Eve</b>', time: 20 }] } }); blendBoard('rubbish'); blendBoard(null);
  assert.deepEqual(bestTimes('sprouts', 'lap').map(t => [t.name, t.time]), [['bEveb', 20], ['Amy', 21.5]]);
});

test('the host only accepts sensible messages', () => {
  assert.ok(fairEvent({ type: 'take', car: 1, i: 3 }));
  for (const bad of [null, { type: 'end', car: 1 }, { type: 'constructor', car: 1 }, { type: 'take', car: 1, i: 'length' }, { type: 'jam', car: 1, x: NaN, y: 0, z: 0, from: 1 }, { type: 'hit', car: 1, extra: {} }]) assert.ok(!fairEvent(bad));
});

test('a race sent by another phone is made safe before it is used', () => {
  assert.equal(cleanSetup(null), null); assert.equal(cleanSetup({ entries: [] }), null);
  const s = cleanSetup({ mode: 'constructor', track: '../x', laps: 9999, entries: Array(20).fill({ name: '<i>', car: 'tank', owner: 'p1' }), cup: { id: 'nope' } });
  assert.deepEqual([s.mode, s.track, s.laps, s.entries.length, s.entries[3].car, s.entries[3].id, s.cup], ['race', 'sprouts', 3, 8, 'pip', 3, null]);
  assert.equal(cleanSettings({ bots: -4 }).bots, 0);
});

test('relay messages survive being split up and joined together', () => {
  const post = (topic, body) => { const t = new TextEncoder().encode(topic); return packet(0x30, [t.length >> 8, t.length & 255, ...t], new TextEncoder().encode(body)); };
  const long = JSON.stringify({ name: 'Zoë 🏁', filler: 'x'.repeat(20000) }), all = [...post('a/b', '{"t":"here"}'), ...post('a/c', long)];
  let rest = new Uint8Array(0); const seen = [];
  for (let i = 0; i < all.length; i += 777) { const bytes = new Uint8Array([...rest, ...all.slice(i, i + 777)]); let got; [got, rest] = unwrap(bytes); seen.push(...got); }
  assert.deepEqual(seen.map(m => [m.topic, m.message]), [['a/b', '{"t":"here"}'], ['a/c', long]]); assert.equal(rest.length, 0);
});

test('the menu camera glides without jumps', () => {
  for (const def of TRACKS) {
    const track = new Track(def); let last = track.glide(0), step = 6 / 60;
    for (let s = step; s < track.length * 1.1; s += step) { const p = track.glide(s), moved = Math.hypot(p.x - last.x, p.z - last.z); assert.ok(moved < step * 1.35, `${def.name} jumped ${moved}`); last = p; }
  }
});

test('each speed keeps its own best times', () => {
  clearBoard(); const run = { name: 'Amy', car: 'pip', colour: 'red' };
  recordTime('tiles', listFor('steady', 3), { ...run, time: 90 }); recordTime('tiles', listFor('flat', 3), { ...run, time: 60 });
  assert.deepEqual([bestTimes('tiles', listFor('steady', 3))[0].time, bestTimes('tiles', listFor('flat', 3))[0].time, bestTimes('tiles', listFor('quick', 3)).length], [90, 60, 0]);
});

test('engine loops are level, unclipped and join up without a click', () => {
  for (const kind of Object.values(ENGINES)) {
    const loop = engineLoop(24000, 60, kind), power = Math.sqrt(loop.reduce((a, v) => a + v * v, 0) / loop.length);
    let step = 0; for (let i = 1; i < loop.length; i++) step = Math.max(step, Math.abs(loop[i] - loop[i - 1]));
    assert.ok(Math.abs(power - 0.24) < 0.01 && loop.every(v => Math.abs(v) < 1)); assert.ok(Math.abs(loop[0] - loop.at(-1)) <= step);
  }
});

test('every song is written correctly and every track has one', () => {
  for (const def of TRACKS) assert.ok(SONGS[def.tune], def.id);
  for (const [name, song] of Object.entries(SONGS)) for (const part of song.parts) {
    for (const bar of [...(part.riff || []), ...(part.strum ? [part.strum] : [])]) assert.match(bar, /^[0-9a-zD.-]{16}$/, name);
    for (const bar of part.lead || []) assert.match(bar, /^[0-9a-z.-]{8}$/, name);
    if (part.tune) assert.equal(part.tune.split(' ').reduce((n, w) => n + Number(w.split(':')[1]), 0), barsOf(part) * 4, name);
  }
  const [left, right] = renderSong(SONGS.splash, 16000);
  const loud = Math.sqrt(left.reduce((a, v) => a + v * v, 0) / left.length);
  assert.ok(loud > 0.2 && loud < 0.45 && left.every(v => Math.abs(v) <= 1) && left.some((v, i) => v !== right[i]));
});

test('computer cars wait for people, and easier ones are slower', () => {
  const lap = level => { const race = run(new Race({ track: new Track(trackById('tiles')), entries: bots(1), laps: 2, items: false, level }), r => r.cars[0].laps >= 2); return race.cars[0].bestLap; };
  assert.ok(lap('gentle') > lap('lively') + 0.7 && lap('lively') > lap('fierce') + 0.7);
});

test('pushing the slider part way holds a middling speed', () => {
  const race = new Race({ track: new Track(trackById('sprouts')), entries: [{ ...bots(1)[0], owner: 'me' }], items: false }), car = race.cars[0];
  const settle = go => { while (race.time < 0) race.step(); car.boost = 0; for (let i = 0; i < 100; i++) race.step({ steer: 0, go, brake: 0 }); return car.speed; };
  const half = settle(0.4); assert.ok(half > 8 && half < car.spec.top * 0.7, String(half));
});

test('names, codes and times are tidy', () => {
  assert.equal(cleanName('  Jon   <script> '), 'Jon script'); assert.equal(cleanName('Zoë-Mae O’Brien the Third').length <= 12, true);
  assert.match(makeCode(), /^[A-Z]{4}$/); assert.equal(cleanCode(' ab-cd9 '), 'ABCD');
  assert.equal(clock(75.004), '1:15.00'); assert.equal(clock(null), '–');
  for (const cup of Object.values(CUPS)) for (const id of cup.tracks) assert.equal(trackById(id).id, id);
});
