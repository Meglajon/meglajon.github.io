// Makes a dirt-bike engine out of nothing but numbers.
// Each cycle is one exhaust bang: a sharp crack, the pipe ringing after it, and some
// mechanical clatter. No two bangs are quite alike, which is what stops it sounding like a buzzer.
// There are loops for low, middle and high revs. The game blends between them, so the pipe
// keeps its own tone while the bangs get closer together, as on a real bike.
export const RANGES = [2500, 5000, 8800], REDLINE = 10400, IDLE = 1900;

// strokes: a 4-stroke fires every other turn, a 2-stroke every turn.
export const VOICES = {
  small: { strokes: 2, ring: [330, 760, 1650, 3100], decay: 95, crack: 0.75, rasp: 0.5, boom: 0.25 },
  middle: { strokes: 4, ring: [165, 410, 980, 2300], decay: 62, crack: 1, rasp: 0.34, boom: 0.6 },
  large: { strokes: 4, ring: [112, 290, 720, 1750], decay: 46, crack: 1.1, rasp: 0.3, boom: 0.95 },
};

export function engineLoop(voice, load, rpm, rate) {
  let seed = 9 + voice.ring[0] + (load ? 1 : 0);
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gap = Math.round(rate * 60 / rpm * voice.strokes / 2);
  const bangs = Math.max(8, Math.round(rate * 0.45 / gap));
  const n = gap * bangs, out = new Float32Array(n), tail = Math.round(rate * 0.06);
  for (let b = 0; b < bangs; b++) {
    const start = b * gap + Math.round((random() - 0.5) * gap * (load ? 0.012 : 0.05));
    const size = (load ? 0.85 + random() * 0.3 : 0.28 + random() ** 2 * 0.55);
    const phases = voice.ring.map(() => (random() - 0.5) * 0.5);
    let air = 0;
    for (let i = 0; i < tail; i++) {
      const t = i / rate, attack = Math.min(1, t * 2600);
      let v = voice.boom * Math.exp(-t * voice.decay * 0.8) * Math.sin(2 * Math.PI * voice.ring[0] * 0.55 * t);
      voice.ring.forEach((f, k) => {
        v += [0.8, 0.62, 0.42, 0.24][k] * Math.exp(-t * voice.decay * (1 + k * 0.75)) * Math.sin(2 * Math.PI * f * t * (1 - t * 0.7) + phases[k]);
      });
      const noise = random() * 2 - 1; air += (noise - air) * 0.45;
      v += voice.crack * noise * Math.exp(-t * 900) + voice.rasp * (load ? 1 : 0.45) * air * Math.exp(-t * 150);
      const at = ((start + i) % n + n) % n;
      out[at] += v * size * attack;
    }
  }
  // Chain and valve clatter, tied to the turning of the engine so it loops cleanly.
  const teeth = bangs * 11;
  for (let i = 0; i < n; i++) out[i] += Math.sin(2 * Math.PI * teeth * i / n) * 0.035 * (0.6 + 0.4 * Math.sin(2 * Math.PI * bangs * i / n));
  let mean = 0, top = 0;
  for (const v of out) mean += v / n;
  for (let i = 0; i < n; i++) { out[i] = Math.tanh((out[i] - mean) * (load ? 1.5 : 1.1)); top = Math.max(top, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] *= 0.9 / top;
  return out;
}

// Gears and revs. Give it what the bike is doing; it says how the engine should sound.
const GEARS = [8, 12.5, 17.5, 23, 31];   // metres a second at the red line in each gear
export class Revs {
  constructor() { this.rpm = IDLE; this.gear = 0; this.shift = 0; this.cut = 0; this.load = 0; }
  update(dt, { speed, gas, airborne, boost }) {
    this.shift = Math.max(0, this.shift - dt); this.cut = Math.max(0, this.cut - dt);
    const wheel = speed / GEARS[this.gear] * REDLINE;
    let want;
    if (airborne) want = gas ? REDLINE + 900 : Math.max(IDLE, this.rpm * 0.55);
    else {
      if (this.shift <= 0) {
        if (wheel > REDLINE * 0.93 && gas && this.gear < GEARS.length - 1) { this.gear++; this.shift = 0.11; }
        else if (this.gear && speed < GEARS[this.gear - 1] * 0.62) { this.gear--; this.shift = 0.07; }
      }
      // The clutch slips when pulling away, so the revs jump up before the bike does.
      want = Math.max(speed / GEARS[this.gear] * REDLINE, IDLE + gas * 3600 * Math.max(0, 1 - speed / 8));
    }
    if (boost) want *= 1.05;
    const quick = airborne ? (gas ? 7 : 3.2) : this.shift > 0 ? 26 : 15;
    this.rpm += (want - this.rpm) * (1 - Math.exp(-dt * quick));
    if (this.rpm > REDLINE && this.cut <= 0) { this.cut = 0.045; this.rpm = REDLINE - 420; }
    const load = this.shift > 0 || this.cut > 0 ? 0 : gas;
    this.load += (load - this.load) * (1 - Math.exp(-dt * 40));
    return this;
  }
}
