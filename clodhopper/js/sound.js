// Plays the engine, the ground, the air and the small sounds. All made in code, no recordings.
import { engineLoop, VOICES, Revs, RANGES, REDLINE } from './engine.js';

let ctx, master, wanted = true, voice = 'middle', motor, hiss, revs = new Revs();

const gainNode = (value, to) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
const filterNode = (type, freq, q, gain, to) => {
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.gain.value = gain; f.connect(to); return f;
};

export function startSound() {
  if (ctx || !wanted) { if (ctx) ctx.resume?.().catch(() => {}); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14; limiter.ratio.value = 5; limiter.connect(ctx.destination);
    master = gainNode(0.85, limiter);
    buildMotor(); buildHiss();
  } catch { ctx = null; }
}

function buildMotor() {
  // Fixed tone-shaping after the loops: the exhaust pipe does not change size as the revs rise.
  const out = gainNode(0, master);
  const top = filterNode('lowpass', 2600, 0.5, 0, out);
  const bite = filterNode('peaking', 1250, 0.9, 5, top);
  const body = filterNode('peaking', 260, 0.8, 4, bite);
  const clean = filterNode('highpass', 55, 0.7, 0, body);
  const pull = gainNode(0, clean), coast = gainNode(0, clean);
  // A short slap of echo off the ground
  const slap = ctx.createDelay(0.2); slap.delayTime.value = 0.043; const slapGain = gainNode(0.16, master); out.connect(slap); slap.connect(slapGain);
  motor = { out, top, pull, coast, sources: [] };
  loadVoice();
}
function loadVoice() {
  if (!motor) return;
  motor.sources.forEach(s => { try { s.stop(); } catch { /* already stopped */ } });
  motor.sources = RANGES.flatMap(rpm => [[true, motor.pull], [false, motor.coast]].map(([load, to]) => {
    const data = engineLoop(VOICES[voice], load, rpm, ctx.sampleRate), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.rpm = rpm;
    s.level = gainNode(0, to); s.connect(s.level); s.start(); return s;
  }));
}
export function setVoice(name) { if (name === voice || !VOICES[name]) return; voice = name; if (ctx) loadVoice(); }

let noiseBuffer;
function noise() {
  if (!noiseBuffer) { noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = noiseBuffer; s.loop = true; return s;
}
function buildHiss() {
  const dirtGain = gainNode(0, master), windGain = gainNode(0, master);
  const dirt = filterNode('bandpass', 420, 0.6, 0, dirtGain), wind = filterNode('bandpass', 900, 0.5, 0, windGain);
  const a = noise(), b = noise(); a.connect(dirt); b.connect(wind); a.start(); b.start(0, 1);
  hiss = { dirt, dirtGain, wind, windGain };
}

// How much of each rev range to play.
export function blend(rpm) {
  const mix = RANGES.map(() => 0);
  if (rpm <= RANGES[0]) mix[0] = 1;
  else if (rpm >= RANGES[RANGES.length - 1]) mix[RANGES.length - 1] = 1;
  else {
    const i = RANGES.findIndex(r => r > rpm) - 1, k = Math.log(rpm / RANGES[i]) / Math.log(RANGES[i + 1] / RANGES[i]);
    mix[i] = Math.cos(k * Math.PI / 2); mix[i + 1] = Math.sin(k * Math.PI / 2);
  }
  return mix;
}

let lastGas = 0;
export function engineNote(on, dt = 0.016, bike = {}) {
  if (!ctx || !motor) return;
  const now = ctx.currentTime, live = on && wanted, set = (param, value, quick = 0.02) => param.setTargetAtTime(value, now, quick);
  if (!live) { set(motor.out.gain, 0, 0.05); set(hiss.dirtGain.gain, 0, 0.05); set(hiss.windGain.gain, 0, 0.05); revs.rpm = Math.min(revs.rpm, 3000); return; }
  const { speed = 0, gas = 0, airborne = false, boost = false } = bike;
  revs.update(dt, { speed, gas, airborne, boost });
  const high = revs.rpm / REDLINE;
  const mix = blend(revs.rpm);
  motor.sources.forEach(s => { set(s.playbackRate, revs.rpm / s.rpm, 0.012); set(s.level.gain, mix[RANGES.indexOf(s.rpm)]); });
  set(motor.pull.gain, revs.load * (0.75 + high * 0.35)); set(motor.coast.gain, (1 - revs.load) * 0.62);
  set(motor.top.frequency, 1300 + revs.load * 2700 + high * 2600 + (boost ? 1500 : 0));
  set(motor.out.gain, 0.2 + revs.load * 0.16 + high * 0.06);
  set(hiss.dirtGain.gain, airborne ? 0 : Math.min(0.09, speed * 0.0045)); set(hiss.dirt.frequency, 260 + speed * 26);
  set(hiss.windGain.gain, Math.min(0.07, speed * speed * 0.00016) * (airborne ? 1.7 : 0.7)); set(hiss.wind.frequency, 500 + speed * 40);
  // Pops from the exhaust when the throttle snaps shut
  if (lastGas > 0.5 && gas < 0.2 && high > 0.55) for (let i = 0; i < 3; i++) if (Math.random() < 0.7) burst(0.05, 0.16, 700, 0.08 + i * 0.09 + Math.random() * 0.05);
  lastGas = gas;
}

function burst(length, loud, freq, wait = 0, type = 'lowpass') {
  if (!ctx || !wanted) return;
  const s = noise(), t = ctx.currentTime + wait, g = gainNode(0, master), f = filterNode(type, freq, 0.8, 0, g);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + length);
  s.connect(f); s.start(t, Math.random()); s.stop(t + length + 0.02);
}
function tone(from, to, length, loud, type = 'sine', wait = 0) {
  if (!ctx || !wanted) return;
  const o = ctx.createOscillator(), t = ctx.currentTime + wait, g = gainNode(0, master);
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g); o.start(t); o.stop(t + length);
}
export const thump = hard => { tone(120, 42, 0.17, Math.min(0.5, hard * 0.05)); burst(0.14, Math.min(0.4, hard * 0.04), 900); burst(0.05, Math.min(0.12, hard * 0.012), 3200, 0.03, 'bandpass'); };
export const crunch = () => { tone(150, 30, 0.4, 0.5); burst(0.45, 0.5, 1400); burst(0.12, 0.3, 3800, 0.09, 'bandpass'); burst(0.2, 0.25, 700, 0.28); };
export const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.32, 0.16, 'triangle', i * 0.09));
export const ding = () => { tone(988, 988, 0.12, 0.14, 'triangle'); tone(1319, 1319, 0.35, 0.16, 'triangle', 0.07); };
export const whoosh = () => burst(0.5, 0.22, 1500, 0, 'bandpass');
export const cheer = () => { for (let i = 0; i < 5; i++) burst(0.7 + Math.random() * 0.5, 0.05, 800 + Math.random() * 900, i * 0.06, 'bandpass'); };
export const setSound = on => { wanted = on; if (on) startSound(); };
