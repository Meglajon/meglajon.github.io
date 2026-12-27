// All sounds are made on the spot with the Web Audio API: no recordings to download.
import { clamp } from '../engine/maths.js';
import { EngineSound } from './engine.js';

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
    const { ctx } = this;
    this.engine = new EngineSound(ctx, this.out);
    // Tyres and wind: a low rush that grows with speed.
    const r = this.rush = { src: ctx.createBufferSource(), filter: ctx.createBiquadFilter(), gain: ctx.createGain() };
    r.src.buffer = this.noise; r.src.loop = true; r.filter.type = 'lowpass'; r.filter.frequency.value = 300; r.gain.gain.value = 0;
    r.src.connect(r.filter); r.filter.connect(r.gain); r.gain.connect(this.out); r.src.start();
    const s = this.skid = {}; s.src = ctx.createBufferSource(); s.src.buffer = this.noise; s.src.loop = true;
    s.filter = ctx.createBiquadFilter(); s.filter.type = 'bandpass'; s.filter.frequency.value = 1500; s.filter.Q.value = 4;
    s.gain = ctx.createGain(); s.gain.gain.value = 0; s.src.connect(s.filter); s.filter.connect(s.gain); s.gain.connect(this.out); s.src.start();
  }

  drive(car, on) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (!car || !on || car.fallen || car.out) { this.engine.hush(); for (const g of [this.skid, this.rush]) g.gain.gain.setTargetAtTime(0, now, 0.06); return; }
    const pace = clamp(Math.abs(car.speed) / car.spec.top, 0, 1.3);
    this.engine.load(car.spec.id); this.engine.run(Math.min(pace, 1.05), car.spin > 0 ? 0.2 : car.gas, car.air);
    this.rush.gain.gain.setTargetAtTime(car.air ? 0.03 : pace * (car.surface === 'table' ? 0.11 : 0.06), now, 0.1);
    this.rush.filter.frequency.setTargetAtTime(220 + pace * 520, now, 0.1);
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
