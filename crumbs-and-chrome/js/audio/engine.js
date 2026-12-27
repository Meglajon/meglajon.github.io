// Engine sounds built the way real ones are made: a steady run of small explosions, each
// ringing through an exhaust pipe. Every cylinder fires a little differently and no two bangs
// are quite alike, which is what stops it sounding like a synthesiser.
//
// Each car gets three loops, "recorded" at low, middle and high revs, and the game fades
// between them as you speed up, so the pipe keeps its own note while the revs rise.
import { clamp, seeded } from '../engine/maths.js';

// revs: bangs a second at rest and flat out. pipe: the notes the exhaust rings at, with how
// loud each is. uneven: how lumpy it runs. crackle: how much hiss is in each bang.
export const ENGINES = {
  pip:     { revs: [30, 120], cylinders: 4, pipe: [[96, 1], [205, 0.62], [410, 0.3], [880, 0.1]], uneven: 0.16, crackle: 0.30 },
  dart:    { revs: [46, 190], cylinders: 6, pipe: [[128, 1], [285, 0.75], [590, 0.42], [1250, 0.17]], uneven: 0.10, crackle: 0.34 },
  nipper:  { revs: [27, 112], cylinders: 4, pipe: [[118, 1], [236, 0.8], [505, 0.34], [1010, 0.12]], uneven: 0.34, crackle: 0.44 },
  brick:   { revs: [20, 80], cylinders: 4, pipe: [[68, 1], [150, 0.7], [330, 0.32], [1500, 0.10]], uneven: 0.18, crackle: 0.52 },
  duchess: { revs: [24, 98], cylinders: 6, pipe: [[82, 1], [172, 0.55], [345, 0.24], [690, 0.07]], uneven: 0.12, crackle: 0.20 },
  mudlark: { revs: [22, 88], cylinders: 4, pipe: [[74, 1], [162, 0.78], [300, 0.36], [760, 0.12]], uneven: 0.28, crackle: 0.42 },
};

// One loop at a fixed number of bangs a second. The end joins the start without a click.
export function engineLoop(rate, bangs, { cylinders, pipe, uneven, crackle }, seed = 1) {
  const random = seeded(seed), turns = Math.max(6, Math.round((1.6 * bangs) / cylinders)), count = turns * cylinders;
  const length = Math.round((count / bangs) * rate), out = new Float32Array(length);
  const nature = Array.from({ length: cylinders }, () => 1 + (random() - 0.5) * 2 * uneven);
  const ring = Math.round(rate * 0.085);
  let last = 0;
  for (let i = 0; i < count; i++) {
    const at = Math.round(((i + (random() - 0.5) * 0.09 * (1 + uneven)) / bangs) * rate), loud = nature[i % cylinders] * (0.9 + random() * 0.2);
    const drift = 0.985 + random() * 0.03;
    for (const [note, quiet] of pipe) {
      const level = quiet * (note > 300 ? 2 : 1);        // small speakers lose the low notes, so lean on these
      const w = (2 * Math.PI * note * drift) / rate, fade = Math.exp(-(26 + note * 0.075) / rate);
      // Two-step recurrence: a dying ring without working out a sine for every sample.
      let a = 0, b = Math.sin(w) * loud * level;
      const c = 2 * Math.cos(w) * fade, d = fade * fade;
      for (let n = 0; n < ring; n++) { out[(((at + n) % length) + length) % length] += a; const next = c * b - d * a; a = b; b = next; }
    }
    const puff = Math.round(rate * 0.013);
    for (let n = 0; n < puff; n++) { last += (random() * 2 - 1 - last) * 0.42; out[(((at + n) % length) + length) % length] += last * crackle * loud * 1.5 * (1 - n / puff) ** 2; }
  }
  // Rounded off softly, like a small speaker being pushed, then evened up in volume.
  let mean = 0, power = 0;
  for (const v of out) mean += v / length;
  for (let i = 0; i < length; i++) { out[i] = Math.tanh((out[i] - mean) * 1.5); power += out[i] ** 2; }
  const level = 0.24 / Math.sqrt(power / length || 1);
  for (let i = 0; i < length; i++) out[i] *= level;
  return out;
}

const LAYERS = [0.16, 0.48, 1];                       // where in the rev range each loop was "recorded"

export class EngineSound {
  constructor(ctx, out) {
    this.ctx = ctx; this.loops = new Map(); this.revs = 0; this.gear = 0;
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 600; this.tone.Q.value = 0.4;
    this.gain = ctx.createGain(); this.gain.gain.value = 0;
    // Lift the notes a phone speaker can actually play.
    const lift = ctx.createBiquadFilter(); lift.type = 'highshelf'; lift.frequency.value = 300; lift.gain.value = 8;
    this.tone.connect(lift); lift.connect(this.gain); this.gain.connect(out);
  }

  load(id) {
    if (this.id === id) return;
    this.id = id; const kind = this.kind = ENGINES[id] || ENGINES.pip, { ctx } = this, now = ctx.currentTime;
    this.layers?.forEach(l => l.source.stop(now + 0.1));
    if (!this.loops.has(id)) this.loops.set(id, LAYERS.map((f, i) => {
      const bangs = kind.revs[0] + (kind.revs[1] - kind.revs[0]) * f, data = engineLoop(ctx.sampleRate, bangs, kind, i * 7 + id.length);
      const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate); buffer.getChannelData(0).set(data);
      return { bangs, buffer };
    }));
    this.layers = this.loops.get(id).map(({ bangs, buffer }) => {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer; source.loop = true; gain.gain.value = 0; source.connect(gain); gain.connect(this.tone); source.start();
      return { bangs, source, gain };
    });
  }

  hush() { this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08); }

  // pace: 0 stopped to 1 flat out. load: how far down the pedal is.
  run(pace, load, air) {
    const now = this.ctx.currentTime, [low, high] = this.kind.revs;
    // Four gears. Revs drop as each one goes in, and there is a little slack so it never dithers.
    const wanted = pace * 4;
    if (wanted > this.gear + 1.04 && this.gear < 3) this.gear++; else if (wanted < this.gear - 0.1 && this.gear > 0) this.gear--;
    const target = clamp(this.gear === 0 ? pace * 4 * 0.72 : 0.4 + this.gear * 0.05 + (wanted - this.gear) * 0.42, 0, 1) + (air ? 0.18 : 0) + load * 0.03;
    this.revs += (target - this.revs) * (target < this.revs ? 0.16 : 0.12);
    const revs = clamp(this.revs, 0, 1.1), bangs = low + (high - low) * revs;
    this.layers.forEach((l, i) => {
      const before = i ? LAYERS[i - 1] : -1, after = i < 2 ? LAYERS[i + 1] : 9, near = revs < LAYERS[i] ? (revs - before) / (LAYERS[i] - before) : (after - revs) / (after - LAYERS[i]);
      l.gain.gain.setTargetAtTime(i === 0 && revs < LAYERS[0] ? 1 : i === 2 && revs > 1 ? 1 : Math.sqrt(clamp(near, 0, 1)), now, 0.03);
      l.source.playbackRate.setTargetAtTime(bangs / l.bangs, now, 0.03);
    });
    // Off the pedal it goes soft and muffled; put your foot down and it opens up.
    this.tone.frequency.setTargetAtTime(380 + revs * 900 + load * (500 + revs * 1500), now, 0.07);
    this.gain.gain.setTargetAtTime(0.24 + revs * 0.10 + load * 0.13, now, 0.06);
  }
}
