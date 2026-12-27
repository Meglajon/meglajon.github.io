// The band. Works out a whole song as sound, sample by sample, so it can be played back as
// a loop with no effort during a race. Guitars are plucked-string models (a burst of noise
// going round and round a delay the length of the string) pushed through a distorted amp.
import { seeded } from '../engine/maths.js';

const TAU = Math.PI * 2;
const hertz = n => 440 * 2 ** ((n - 69) / 12);
const step = ch => (ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : ch.charCodeAt(0) - 87);
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const named = name => { const m = /^([A-G])(#?)(\d)$/.exec(name); return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] ? 1 : 0); };

// Adds one plucked string to a track that wraps round at the end.
function pluck(out, at, long, note, { loud = 1, ring = 0.996, bright = 0.5, bend = 0, random, rate }) {
  const n = out.length, period = rate / hertz(note), size = Math.ceil(period) + 4, line = new Float32Array(size), count = Math.min(n, Math.round(long * rate));
  let soft = 0;
  for (let i = 0; i < size; i++) { soft += ((random() * 2 - 1) - soft) * bright; line[i] = soft; }
  let write = 0, held = 0;
  const release = Math.min(count, Math.round(0.018 * rate));
  for (let i = 0; i < count; i++) {
    // Fingers rock the string a little once a long note has settled.
    const wobble = bend && i > rate * 0.16 ? 1 + bend * Math.sin((TAU * 5.6 * i) / rate) : 1;
    let read = write - (period - 0.97) * wobble; while (read < 0) read += size;
    const a = Math.floor(read), f = read - a, v = line[a % size] * (1 - f) + line[(a + 1) % size] * f;
    held = v * 0.5 + held * 0.5;
    line[write] = held * ring; write = (write + 1) % size;
    const fade = i > count - release ? (count - i) / release : 1;
    out[(at + i) % n] += v * loud * fade;
  }
}

// An overdriven amp and speaker cabinet: thin the bass, squash hard, then lose the fizz.
function amp(track, rate, { drive, low, high, body }) {
  const hp = 1 - Math.exp((-TAU * low) / rate), lp = 1 - Math.exp((-TAU * high) / rate);
  let l = 0, a = 0, b = 0, c = 0, dc = 0;
  const w = (TAU * body) / rate, r = 0.985; let y1 = 0, y2 = 0;
  // Twice round, keeping the second pass, so the loop has no seam.
  for (let pass = 0; pass < 2; pass++) {
    const from = pass ? 0 : Math.max(0, track.length - Math.round(rate * 0.2));
    const source = pass ? track : track.slice(from);
    for (let i = 0; i < source.length; i++) {
      const x = source[i]; l += (x - l) * hp;
      let v = (x - l) * drive; v = Math.tanh(v + 0.18) - 0.178; v = Math.tanh(v * 1.7);
      dc += (v - dc) * 0.002; v -= dc;
      a += (v - a) * lp; b += (a - b) * lp; c += (b - c) * lp;
      const y = c * (1 - r) * 2.4 + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y;
      if (pass) track[i] = c * 0.86 + y * 0.32;
    }
  }
}

function drumKit(rate, random) {
  const make = (long, f) => Float32Array.from({ length: Math.round(long * rate) }, (_, i) => f(i / rate, i));
  let p = 0, s1 = 0, s2 = 0, h1 = 0, prev = 0;
  const noise = () => random() * 2 - 1;
  return {
    kick: make(0.34, t => { p += (TAU * (46 + 130 * Math.exp(-t * 34))) / rate; return Math.tanh(Math.sin(p) * 2.1) * Math.exp(-t * 11) + noise() * 0.5 * Math.exp(-t * 260); }),
    snare: make(0.42, t => { const n = noise(); s1 += (n - s1) * 0.62; s2 += (s1 - s2) * 0.12; return Math.tanh(((s1 - s2) * (1.15 * Math.exp(-t * 17) + 0.22 * Math.exp(-t * 6)) + Math.sin(TAU * 188 * t) * 0.85 * Math.exp(-t * 26)) * 1.6); }),
    hat: make(0.07, t => { const n = noise(), v = n - prev; prev = n; return v * 0.5 * Math.exp(-t * 62); }),
    open: make(0.3, t => { const n = noise(), v = n - prev; prev = n; return v * 0.42 * Math.exp(-t * 11); }),
    crash: make(1.9, t => { const n = noise(); h1 += (n - h1) * 0.42; return (n - h1) * 0.62 * Math.exp(-t * 2.5) * (1 - 0.5 * Math.exp(-t * 90)); }),
    tom: [150, 118, 88].map(f => { let q = 0; return make(0.4, t => { q += (TAU * f * (1 + 0.5 * Math.exp(-t * 22))) / rate; return Math.tanh(Math.sin(q) * 1.7) * Math.exp(-t * 9) + noise() * 0.18 * Math.exp(-t * 70); }); }),
  };
}

// K kick, S snare, h hat, o open hat, * kick and hat, # snare and hat
const BEATS = {
  rock:  ['*.h.#.h**.h.#.h.', '*.h.#.*.h**.#.ho'],
  drive: ['*.h.#.*.*.*.#.h.', '*.h.#.*.*.*.#.*o'],
  half:  ['*.h.h.h.#.h.h.*.', '*.h.h**.#.h.h.ho'],
};

export function barsOf(part) { return (part.riff || part.chords).length; }

export function renderSong(song, rate = 32000) {
  const random = seeded(song.bpm * 7 + song.key), beat = 60 / song.bpm, s16 = beat / 4;
  const bars = song.parts.reduce((n, p) => n + barsOf(p), 0), length = Math.round(bars * 4 * beat * rate);
  const track = () => new Float32Array(length), left = track(), right = track(), lead = track(), bass = track(), kit = track(), air = track();
  const at = t => ((Math.round(t * rate) % length) + length) % length;
  const hands = 0.004;                                    // nobody plays perfectly on the beat
  const hit = (to, sound, t, loud) => { const from = at(t); for (let i = 0; i < sound.length; i++) to[(from + i) % length] += sound[i] * loud; };
  const drums = drumKit(rate, random);

  const strum = (t, steps, above, muted) => {
    const root = song.key + above, long = muted ? Math.min(0.13, steps * s16) : steps * s16 * 0.97;
    for (const side of [left, right]) {
      const late = t + (random() - 0.3) * hands + (side === right ? 0.006 : 0);       // two takes, one each side
      (muted ? [0, 7] : [0, 7, 12]).forEach((n, k) => pluck(side, at(late + k * 0.004), long, root + n + (side === right ? 0.05 : -0.03), { loud: muted ? 0.95 : 0.8, ring: muted ? 0.965 : 0.9975, bright: muted ? 0.35 : 0.62, random, rate }));
    }
    pluck(bass, at(t), Math.max(long, steps * s16 * 0.9), root - (root >= 45 ? 12 : 0), { loud: 1, ring: 0.997, bright: 0.3, random, rate });
  };
  const sing = (t, long, note) => pluck(lead, at(t + random() * hands), long * 0.98, note, { loud: 1, ring: 0.9995, bright: 0.75, bend: long > beat * 0.7 ? 0.0045 : 0, random, rate });

  let bar = 0;
  song.parts.forEach((part, which) => {
    const size = barsOf(part);
    for (let b = 0; b < size; b++, bar++) {
      const t0 = bar * 4 * beat, line = part.riff ? part.riff[b] : part.strum;
      for (let i = 0; i < 16; i++) {
        const ch = line[i];
        if (ch === '-' || ch === '.') continue;
        let steps = 1; while (i + steps < 16 && line[i + steps] === '-') steps++;
        const above = ch === 'm' || ch === 'D' ? (part.chords ? part.chords[b] - (part.chords[b] > 9 ? 12 : 0) : 0) : step(ch);
        strum(t0 + i * s16, steps, above, ch === 'm');
      }
      if (part.lead) for (let i = 0; i < 8; i++) {
        const ch = part.lead[b % part.lead.length][i];
        if (ch === '-' || ch === '.') continue;
        let steps = 1; while (i + steps < 8 && part.lead[b % part.lead.length][i + steps] === '-') steps++;
        sing(t0 + i * s16 * 2, steps * s16 * 2, song.key + 12 + step(ch) + (song.key < 43 ? 12 : 0));
      }
      const last = b === size - 1, beatLine = BEATS[part.drums][b % 2];
      if (b === 0) hit(air, drums.crash, t0, 0.8); else if (b % 8 === 0) hit(air, drums.crash, t0, 0.55);
      for (let i = 0; i < 16; i++) {
        const ch = beatLine[i], t = t0 + i * s16 + random() * 0.002;
        if (last && i >= 8) {                              // a fill round the kit into the next part
          if (which === song.parts.length - 1 || i >= 12) { if (i < 12) hit(kit, drums.snare, t, 0.55 + (i - 8) * 0.1); else hit(kit, drums.tom[Math.min(2, i - 12)], t, 0.95); continue; }
        }
        if (ch === '*' || ch === 'K') hit(kit, drums.kick, t, 1);
        if (ch === '#' || ch === 'S') hit(kit, drums.snare, t, 0.92);
        if ('h*#'.includes(ch)) hit(air, drums.hat, t, i % 4 === 0 ? 0.5 : 0.34);
        if (ch === 'o') hit(air, drums.open, t, 0.45);
      }
    }
    if (part.tune) {
      let t = (bar - size) * 4 * beat;
      for (const word of part.tune.split(' ')) { const [n, d] = word.split(':'), long = Number(d) * beat; if (n !== '-') { sing(t, long, named(n)); pluck(lead, at(t), long * 0.98, named(n) - 12, { loud: 0.55, ring: 0.999, bright: 0.6, random, rate }); } t += long; }
    }
  });

  amp(left, rate, { drive: 7, low: 115, high: 6400, body: 700 }); amp(right, rate, { drive: 6, low: 130, high: 6900, body: 860 });
  amp(lead, rate, { drive: 9, low: 260, high: 8200, body: 1350 }); amp(bass, rate, { drive: 2.2, low: 28, high: 1500, body: 170 });

  // The mix. The lead has a short echo either side; everything is glued with a soft limit.
  const L = track(), R = track(), e1 = Math.round(beat * 0.75 * rate), e2 = Math.round(beat * 0.5 * rate);
  const evenly = (t, to) => { let p = 0; for (const v of t) p += v * v; const k = to / Math.sqrt(p / t.length || 1); return Number.isFinite(k) ? Math.min(k, 40) : 0; };
  const gl = evenly(left, 0.13), gr = evenly(right, 0.13), sings = song.parts.reduce((n, p) => n + (p.lead || p.tune ? barsOf(p) : 0), 0) / bars, gs = sings ? evenly(lead, 0.155 * Math.sqrt(sings)) : 0, gb = evenly(bass, 0.115);
  // Bite: the upper notes that make a guitar cut through are pushed forward.
  const dull = 1 - Math.exp((-TAU * 1900) / rate), bite = 1.5; let dl = 0, dr = 0;
  for (let i = 0; i < length; i++) {
    const l = left[i] * gl, r = right[i] * gr, s = lead[i] * gs, middle = bass[i] * gb + kit[i] * 0.4 + s;
    const a = middle + l + r * 0.22 + lead[(i - e1 + length) % length] * gs * 0.24, b = middle + r + l * 0.22 + lead[(i - e2 + length) % length] * gs * 0.24;
    dl += (a - dl) * dull; dr += (b - dr) * dull;
    L[i] = Math.tanh((a + (a - dl) * bite + air[i] * 0.4) * 1.2);
    R[i] = Math.tanh((b + (b - dr) * bite + air[(i - 9 + length) % length] * 0.4) * 1.2);
  }
  return [L, R];
}
