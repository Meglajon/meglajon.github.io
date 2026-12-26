// Engine note, thumps and the finish chime, all made in code.
let ctx, engine, filter, volume, wanted = true;

export function startSound() {
  if (ctx || !wanted) { ctx?.resume?.().catch(() => {}); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    volume = ctx.createGain(); volume.gain.value = 0;
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
    engine = [['sawtooth', 1], ['square', 0.5]].map(([type, ratio]) => {
      const o = ctx.createOscillator(); o.type = type; o.ratio = ratio; o.connect(filter); o.start(); return o;
    });
    filter.connect(volume).connect(ctx.destination);
  } catch { ctx = null; }
}

export function engineNote(on, speed, gas, airborne) {
  if (!ctx) return;
  const now = ctx.currentTime, gear = (speed % 6.5) / 6.5;
  const pitch = 48 + gear * 46 + Math.min(speed, 22) * 2.4 + gas * 16 + (airborne && gas ? 34 : 0);
  engine.forEach(o => o.frequency.setTargetAtTime(pitch * o.ratio, now, 0.05));
  filter.frequency.setTargetAtTime(300 + gas * 900 + speed * 18, now, 0.06);
  volume.gain.setTargetAtTime(on && wanted ? 0.035 + gas * 0.045 : 0, now, 0.06);
}

function tone(from, to, length, loud, type = 'sine', wait = 0) {
  if (!ctx || !wanted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length);
}
export const thump = hard => tone(110, 38, 0.16, Math.min(0.35, hard * 0.035));
export const crunch = () => { tone(180, 30, 0.35, 0.35, 'square'); tone(90, 30, 0.4, 0.3); };
export const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 0.12, 'triangle', i * 0.09));
export const setSound = on => { wanted = on; if (on) startSound(); };
