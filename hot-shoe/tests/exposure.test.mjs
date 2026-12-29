/* node hot-shoe/tests/exposure.test.mjs */
import assert from "node:assert/strict";
import { solve, shakeLimit, evOf, evOfDials, fmtAv, fmtTv, fmtSv, depthOfField, seconds, fNumber } from "../js/exposure.js";
import { SHOTS } from "../js/shots.js";

// labels sit on the right numbers
assert.equal(fmtTv(0), "1s"); assert.equal(fmtTv(-15), "30s"); assert.equal(fmtTv(21), "1/125"); assert.equal(fmtTv(30), "1/1000"); assert.equal(fmtTv(39), "1/8000");
assert.equal(fmtAv(12), "f/4"); assert.equal(fmtAv(18), "f/8"); assert.equal(fmtAv(24), "f/16"); assert.equal(fmtAv(27), "f/22");
assert.equal(fmtSv(0), "100"); assert.equal(fmtSv(9), "800"); assert.equal(fmtSv(18), "6400");
for (let tv = -15; tv <= 39; tv++) { // every printed shutter speed is within a sixth of a stop or so of the true one
  const s = fmtTv(tv), v = s.startsWith("1/") ? 1 / s.slice(2) : parseFloat(s);
  assert.ok(Math.abs(Math.log2(v / seconds(tv))) < 0.2, s);
}
for (let av = 12; av <= 27; av++) assert.ok(Math.abs(2 * Math.log2(fmtAv(av).slice(2) / fNumber(av))) < 0.2, fmtAv(av));

// sunny 16: f/16, 1/ISO, bright sun is EV 15 (within a third of a stop)
assert.ok(Math.abs(evOf(16, 1 / 125, 100) - 15) < 0.05);
assert.equal(evOfDials(24, 21, 0), 15);

// every shot, both supports, every light: the exposure balances or says that it doesn't
let n = 0;
for (const s of SHOTS) for (const tripod of [false, true]) for (let ev = -4; ev <= 18; ev += 0.25) for (const comp of [-6, 0, 3]) {
  const p = { ...s, ...(tripod ? s.tripod : {}) };
  const slowest = tripod ? p.freeze : Math.max(p.freeze, shakeLimit(p.focal, true));
  const r = solve({ ev, comp, p, slowest });
  assert.ok(r.av >= 12 && r.av <= 27 && r.tv >= -15 && r.tv <= 39 && r.sv >= 0 && r.sv <= 18, JSON.stringify([s.id, ev, r]));
  const e = Math.round(3 * ev) - comp;
  assert.equal(r.av + r.tv - r.sv + r.off, e);
  if (r.off) assert.ok(r.tv === -15 || r.tv === 39, "only runs out of range at the ends of the dial");
  if (r.slow) assert.ok(r.sv === p.hard && r.av === Math.min(p.av, p.avMin), "only goes slow when there's nothing left");
  if (tripod && ["landscape", "closeup"].includes(s.id) && ev > 3.2) assert.equal(r.sv, 0, "tripod stays at ISO 100");
  n++;
}
// fixing one, two or three values is respected
const p = SHOTS[0];
for (let ev = 2; ev <= 16; ev++) {
  assert.equal(solve({ ev, p, slowest: 21, lock: { av: 20 } }).av, 20);
  assert.equal(solve({ ev, p, slowest: 21, lock: { sv: 6 } }).sv, 6);
  const t = solve({ ev, p, slowest: 21, lock: { tv: 27 } });
  assert.equal(t.tv, 27);
  if (!t.off) assert.equal(t.av + t.tv - t.sv, 3 * ev);
  const all = solve({ ev, p, slowest: 21, lock: { av: 18, tv: 24, sv: 3 } });
  assert.equal(all.off, 3 * ev + 3 - 42);
}
// known pictures
const known = (id, tripod, ev) => { const s = SHOTS.find(x => x.id === id), q = { ...s, ...(tripod ? s.tripod : {}) };
  const r = solve({ ev, comp: q.comp || 0, p: q, slowest: tripod ? q.freeze : Math.max(q.freeze, shakeLimit(q.focal, true)) });
  return `${fmtAv(r.av)} ${fmtTv(r.tv)} ISO ${fmtSv(r.sv)}`; };
assert.equal(known("portrait", false, 15), "f/4 1/2000 ISO 100");
assert.equal(known("landscape", true, 15), "f/11 1/250 ISO 100");
assert.equal(known("group", false, 12), "f/8 1/125 ISO 200");
assert.equal(known("wildlife", false, 12), "f/4 1/1000 ISO 400");
assert.equal(known("everyday", false, 5), "f/4 1/125 ISO 6400");

// video holds 1/50 and follows the light with aperture and ISO
{ const q = SHOTS.find(x => x.id === "video"), film = ev => { const r = solve({ ev, p: q, slowest: 17, lock: { tv: q.fixTv } }); return `${fmtAv(r.av)} ${fmtTv(r.tv)} ISO ${fmtSv(r.sv)}`; };
  assert.equal(film(12), "f/9 1/50 ISO 100"); assert.equal(film(8), "f/5.6 1/50 ISO 640"); assert.equal(film(5), "f/4 1/50 ISO 2500"); }

// depth of field, against the usual tables: 50 mm f/8 at 3 m, and the 24 mm f/11 hyperfocal distance
const d = depthOfField(50, 8, 3);
assert.ok(Math.abs(d.near - 2.33) < 0.03 && Math.abs(d.far - 4.2) < 0.1, JSON.stringify(d));
assert.ok(Math.abs(depthOfField(24, 11, 3).hyperfocal - 1.77) < 0.02);
console.log("ok,", n, "combinations;", ["portrait", "group", "landscape", "wildlife", "action", "closeup", "night", "everyday"].map(i => `\n  ${i}: sun ${known(i, false, 15)} | cloud ${known(i, false, 12)} | room ${known(i, false, 5)} | tripod room ${known(i, true, 5)}`).join(""));
