// All sounds are made on the spot with the Web Audio API: no recordings to download.
import { clamp } from '../engine/maths.js';

// Each car's engine: pitch at rest, pitch range, and how rough it sounds.
const ENGINES = { pip: [62, 150, 'sawtooth'], dart: [84, 230, 'sawtooth'], nipper: [74, 170, 'square'], brick: [44, 104, 'sawtooth'], duchess: [52, 120, 'square'], mudlark: [46, 112, 'square'] };

export class Sound {
  constructor() { this.level = { sound: 0.8, music: 0.5 }; this.ready = false; }

  // Browsers only allow sound after a tap, so this is called from the first one.
  wake() {
    if (this.ready) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    const ctx = this.ctx = new Context();
    const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.connect(ctx.destination);
    this.out = ctx.createGain(); this.out.connect(squash);
    this.musicOut = ctx.createGain(); this.musicOut.connect(squash);
    const noise = this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.ready = true; this.setLevels(this.level);
    this.makeEngine();
    this.onWake?.();
  }

  setLevels(level) {
    this.level = level;
    if (!this.ready) return;
    this.out.gain.value = level.sound; this.musicOut.gain.value = level.music * 0.5;
  }

  makeEngine() {
    const { ctx } = this, e = this.engine = {};
    e.a = ctx.createOscillator(); e.b = ctx.createOscillator(); e.b.type = 'triangle';
    e.filter = ctx.createBiquadFilter(); e.filter.type = 'lowpass'; e.filter.frequency.value = 300; e.filter.Q.value = 2;
    e.gain = ctx.createGain(); e.gain.gain.value = 0;
    const mixB = ctx.createGain(); mixB.gain.value = 0.8;
    e.a.connect(e.filter); e.b.connect(mixB); mixB.connect(e.filter); e.filter.connect(e.gain); e.gain.connect(this.out);
    e.a.start(); e.b.start();
    const s = this.skid = {}; s.src = ctx.createBufferSource(); s.src.buffer = this.noise; s.src.loop = true;
    s.filter = ctx.createBiquadFilter(); s.filter.type = 'bandpass'; s.filter.frequency.value = 1500; s.filter.Q.value = 4;
    s.gain = ctx.createGain(); s.gain.gain.value = 0; s.src.connect(s.filter); s.filter.connect(s.gain); s.gain.connect(this.out); s.src.start();
  }

  drive(car, on) {
    if (!this.ready) return;
    const now = this.ctx.currentTime, e = this.engine;
    if (!car || !on || car.fallen || car.out) { e.gain.gain.setTargetAtTime(0, now, 0.08); this.skid.gain.gain.setTargetAtTime(0, now, 0.05); return; }
    const [low, range, wave] = ENGINES[car.spec.id], pace = clamp(Math.abs(car.speed) / car.spec.top, 0, 1.4);
    if (e.a.type !== wave) e.a.type = wave;
    // Four gears, so the note climbs and drops back as you speed up.
    const gear = Math.min(3, Math.floor(pace * 4)), within = pace * 4 - gear, pitch = low + range * (0.22 + gear * 0.16 + within * 0.3) + (car.air ? 26 : 0);
    e.a.frequency.setTargetAtTime(pitch, now, 0.05); e.b.frequency.setTargetAtTime(pitch / 2, now, 0.05);
    e.filter.frequency.setTargetAtTime(260 + pace * 900, now, 0.08);
    e.gain.gain.setTargetAtTime(0.075 + pace * 0.05, now, 0.08);
    const slide = car.air ? 0 : clamp((Math.abs(car.slide) - 4) / 8, 0, 1) + (car.spin > 0 ? 0.6 : 0);
    this.skid.gain.gain.setTargetAtTime(slide * 0.13, now, 0.04);
    this.skid.filter.frequency.setTargetAtTime(1100 + pace * 700, now, 0.1);
  }

  tone(from, to, time, { wave = 'triangle', gain = 0.3, wait = 0 } = {}) {
    if (!this.ready) return;
    const { ctx } = this, t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + time);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + time + 0.02);
  }
  hiss(freq, to, time, { gain = 0.3, q = 1, type = 'bandpass', wait = 0 } = {}) {
    if (!this.ready) return;
    const { ctx } = this, t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + time);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5, time + 0.05);
  }
  notes(list, each, options) { list.forEach((n, i) => this.tone(n, n, each * 1.8, { ...options, wait: i * each })); }

  click() { this.tone(520, 700, 0.06, { gain: 0.14 }); }

  // nearby: 1 for things happening to you, fading to 0 across the table.
  react(event, nearby, mine) {
    if (!this.ready || (nearby < 0.05 && !['count', 'end'].includes(event.type))) return;
    const g = nearby;
    switch (event.type) {
      case 'count': event.n ? this.tone(440, 440, 0.22, { wave: 'square', gain: 0.16 }) : this.notes([880, 880], 0.09, { wave: 'square', gain: 0.2 }); break;
      case 'bump': this.tone(190, 60, 0.13, { gain: g * Math.min(0.5, event.hard * 0.035) }); this.hiss(900, 300, 0.09, { gain: g * Math.min(0.35, event.hard * 0.025) }); break;
      case 'jump': if (event.up > 3) this.tone(260, 520, 0.18, { gain: 0.1 * g }); break;
      case 'land': this.tone(120, 50, 0.14, { gain: 0.3 * g }); break;
      case 'boost': this.hiss(500, 3200, event.big ? 0.8 : 0.5, { gain: 0.3 * g }); this.tone(180, 520, 0.4, { wave: 'sawtooth', gain: 0.09 * g }); break;
      case 'splash': this.hiss(1400, 260, 0.32, { gain: 0.32 * g }); this.tone(300, 120, 0.2, { gain: 0.12 * g }); break;
      case 'item': if (mine) this.notes([660, 880, 1175], 0.06, { gain: 0.16 }); break;
      case 'jam': this.hiss(420, 160, 0.26, { gain: 0.4 * g, type: 'lowpass' }); break;
      case 'cork': this.tone(320, 1100, 0.07, { gain: 0.42 * g }); this.hiss(2500, 900, 0.12, { gain: 0.2 * g }); break;
      case 'bubble': this.notes([700, 940, 1250], 0.05, { wave: 'sine', gain: 0.16 * g }); break;
      case 'hit': event.saved ? this.tone(900, 1600, 0.08, { wave: 'sine', gain: 0.3 * g }) : this.tone(620, 110, 0.5, { wave: 'sawtooth', gain: 0.15 * g }); break;
      case 'fall': this.tone(980, 130, 0.85, { wave: 'sine', gain: 0.24 * g }); break;
      case 'back': if (mine) this.tone(240, 620, 0.16, { gain: 0.16 }); break;
      case 'lap': if (mine) this.notes(event.best ? [784, 988, 1319] : [784, 988], 0.08, { gain: 0.2 }); break;
      case 'finish': if (mine) this.notes([523, 659, 784, 1047, 784, 1047], 0.12, { wave: 'square', gain: 0.13 }); break;
      case 'out': this.tone(330, 90, 0.5, { wave: 'square', gain: 0.12 }); break;
      case 'point': if (event.won) this.notes([659, 784, 1047], 0.1, { wave: 'square', gain: 0.12 }); break;
      case 'knock': this.tone(700 + Math.random() * 500, 500, 0.05, { gain: 0.09 * g }); break;
    }
  }
}
