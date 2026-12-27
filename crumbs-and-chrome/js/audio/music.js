// Plays the right song at the right time. The songs are in songs.js; band.js plays them.
import { SONGS } from './songs.js';
import { renderSong } from './band.js';

const RATE = 32000, KEEP = 3;             // samples a second; how many finished songs to hold on to
const RUSH = 1.07;                        // the last lap goes this much faster

export class Music {
  constructor(sound) {
    this.sound = sound; this.name = null; this.ready = new Map(); this.waiting = new Set();
    sound.onWake = () => this.name && this.start();
  }

  play(name) {
    this.hurry(false);
    if (this.name === name) return;
    this.name = name; this.fade();
    if (name) this.start();
  }
  stop() { this.play(null); }

  // Starts the wanted song, or has it made first.
  start() {
    const { name, sound } = this;
    if (!sound.ready || !SONGS[name] || this.playing?.name === name) return;
    const buffer = this.ready.get(name);
    if (!buffer) { this.rehearse(name); return; }
    this.ready.delete(name); this.ready.set(name, buffer);          // most recently used last
    this.fade();
    const { ctx } = sound, source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer; source.loop = true; source.playbackRate.value = this.rushing ? RUSH : 1;
    gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.06);
    source.connect(gain); gain.connect(sound.musicOut); source.start();
    this.playing = { name, source, gain };
  }

  rehearse(name) {
    if (this.waiting.has(name)) return;
    this.waiting.add(name);
    const done = sides => {
      this.waiting.delete(name);
      const buffer = this.sound.ctx.createBuffer(2, sides[0].length, RATE);
      sides.forEach((s, i) => buffer.getChannelData(i).set(s));
      this.ready.set(name, buffer);
      if (this.ready.size > KEEP) this.ready.delete(this.ready.keys().next().value);
      if (this.name === name) this.start();
    };
    const here = () => setTimeout(() => done(renderSong(SONGS[name], RATE)), 0);
    if (this.noWorker) { here(); return; }
    try {
      if (!this.worker) {
        this.worker = new Worker(new URL('./band-worker.js', import.meta.url), { type: 'module' });
        this.jobs = new Map();
        this.worker.onmessage = ({ data }) => { this.jobs.get(data.name)?.done(data.sides); this.jobs.delete(data.name); };
        this.worker.onerror = () => { this.noWorker = true; const left = [...this.jobs.values()]; this.jobs.clear(); left.forEach(j => j.here()); };
      }
      this.jobs.set(name, { done, here }); this.worker.postMessage({ name, rate: RATE });
    } catch { this.noWorker = true; here(); }
  }

  fade() {
    if (!this.playing) return;
    const { source, gain } = this.playing, now = this.sound.ctx.currentTime;
    gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, 0.12); source.stop(now + 0.8);
    this.playing = null;
  }

  // Everything goes up a gear for the last lap.
  hurry(on) {
    if (this.rushing === on) return;
    this.rushing = on;
    this.playing?.source.playbackRate.setTargetAtTime(on ? RUSH : 1, this.sound.ctx.currentTime, 0.25);
  }
}
