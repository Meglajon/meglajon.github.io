// A tiny three-part band: lead, chords and bass, with a brush for the beat.
// Jingle Bells (1857) and Deck the Halls (traditional) are long out of copyright;
// the other tunes were written for this game.
//
// A tune is written as "note:beats". Notes are C D E F G A B with # for sharp and a
// number for the octave; "-" is a rest. Chords last one bar each.

const TUNES = {
  jingle: { bpm: 168, lead: 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4',
    chords: 'C C C C F C D G C C C C F C G C', wave: 'triangle', bells: true },
  deck: { bpm: 152, lead: 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F#5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2',
    chords: 'C C G C C C G C G C G G C C F C', wave: 'triangle', bells: true },
  kitchen: { bpm: 148, lead: 'G5:.5 -:.5 G5:.5 A5:.5 G5:1 E5:1 C5:.5 D5:.5 E5:1 D5:2 F5:.5 -:.5 F5:.5 G5:.5 F5:1 D5:1 B4:.5 C5:.5 D5:1 C5:2 G5:.5 -:.5 G5:.5 A5:.5 C6:1 A5:1 G5:.5 E5:.5 C5:1 A4:2 D5:1 F5:.5 E5:.5 D5:1 B4:1 C5:3 -:1', chords: 'C C G C C Am G C', wave: 'square', swing: true },
  morning: { bpm: 138, lead: 'D5:1 G5:1 B5:1 A5:.5 G5:.5 E5:2 -:2 C5:1 E5:1 A5:1 G5:.5 E5:.5 D5:2 -:2 D5:1 G5:1 B5:1 D6:1 C6:1 A5:1 F#5:1 A5:1 G5:.5 A5:.5 B5:1 A5:1 F#5:1 G5:3 -:1', chords: 'G Em C D G Am D G', wave: 'triangle', swing: true },
  bubbles: { bpm: 132, lead: 'A5:.5 C6:.5 -:.5 A5:.5 F5:1 C5:1 D5:.5 F5:.5 -:.5 G5:.5 A5:2 G5:.5 A#5:.5 -:.5 G5:.5 E5:1 C5:1 E5:.5 G5:.5 -:.5 A5:.5 F5:2 A5:.5 C6:.5 -:.5 A5:.5 D6:1 C6:1 A#5:.5 A5:.5 G5:1 D5:2 E5:1 G5:1 A#5:1 G5:1 F5:3 -:1', chords: 'F Dm C F F Gm C F', wave: 'sine', swing: true },
  splash: { bpm: 160, lead: 'E5:.5 E5:.5 G5:1 E5:1 D5:1 C5:.5 C5:.5 E5:1 D5:2 A4:.5 A4:.5 C5:1 D5:1 E5:1 G5:.5 E5:.5 D5:1 E5:2 E5:.5 E5:.5 G5:1 A5:1 G5:1 E5:.5 D5:.5 C5:1 D5:2 A5:1 G5:1 E5:1 D5:1 C5:3 -:1', chords: 'C G Am G C F G C', wave: 'square' },
  homework: { bpm: 144, lead: 'E5:.5 -:.5 E5:.5 G5:.5 F#5:1 D5:1 E5:1 B4:1 -:2 G5:.5 -:.5 G5:.5 B5:.5 A5:1 F#5:1 G5:1 D5:1 -:2 C6:1 B5:.5 A5:.5 G5:1 E5:1 A5:1 G5:.5 F#5:.5 D5:2 E5:.5 F#5:.5 G5:1 F#5:1 D#5:1 E5:3 -:1', chords: 'Em D G G C D B Em', wave: 'square' },
  midnight: { bpm: 126, lead: 'A4:1 C5:.5 E5:.5 D5:1 C5:1 E5:1.5 D5:.5 A4:2 F5:1 E5:.5 D5:.5 C5:1 D5:1 E5:3 -:1 A5:1 G5:.5 E5:.5 G5:1 D5:1 E5:1.5 C5:.5 A4:2 F4:1 A4:1 B4:1 G#4:1 A4:3 -:1', chords: 'Am Am F E Am C F Am', wave: 'triangle', swing: true },
  menu: { bpm: 112, lead: 'C5:1 E5:1 G5:1.5 A5:.5 G5:2 E5:2 F5:1 A5:1 G5:1 E5:1 D5:3 -:1 C5:1 E5:1 G5:1.5 C6:.5 B5:1 A5:1 G5:2 F5:1 E5:1 D5:1 G5:1 C5:3 -:1', chords: 'C Am F G C F G C', wave: 'triangle', swing: true },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => { const m = /^([A-G])(#?)(\d)$/.exec(name); return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] ? 1 : 0); };
const hertz = n => 440 * 2 ** ((n - 69) / 12);

export class Music {
  constructor(sound) { this.sound = sound; this.name = null; sound.onWake = () => this.name && this.play(this.name, true); }

  play(name, again = false) {
    if (this.name === name && !again) return;
    this.name = name; clearInterval(this.timer); this.fade();
    if (!this.sound.ready || !name) return;
    const { ctx } = this.sound, tune = TUNES[name], beat = 60 / tune.bpm;
    this.bus = ctx.createGain(); this.bus.connect(this.sound.musicOut);
    let at = 0;
    const lead = tune.lead.split(' ').map(s => { const [n, d] = s.split(':'), note = { at, long: Number(d), n: n === '-' ? null : midi(n) }; at += note.long; return note; });
    const length = at, chords = tune.chords.split(' ');
    const swing = b => (tune.swing && b % 1 === 0.5 ? b + 0.13 : b);
    const parts = [...lead.filter(x => x.n).map(x => ({ at: swing(x.at), go: t => this.voice(hertz(x.n), t, x.long * beat * 0.92, tune.wave, 0.17, tune.bells) }))];
    for (let bar = 0; bar * 4 < length; bar++) {
      const c = chords[bar % chords.length], root = 48 + SEMI[c[0]] - (SEMI[c[0]] > 7 ? 12 : 0), third = c.endsWith('m') ? 3 : 4;
      for (const [b, n] of [[0, root], [2, root + 7 - 12], [3.5, root]]) parts.push({ at: bar * 4 + swing(b), go: t => this.voice(hertz(n - 12), t, beat * 0.8, 'triangle', 0.34) });
      for (const b of [1, 3]) for (const n of [12, 12 + third, 19]) parts.push({ at: bar * 4 + b, go: t => this.voice(hertz(root + n), t, beat * 0.32, 'square', 0.028) });
      for (let b = 0; b < 4; b += 0.5) parts.push({ at: bar * 4 + swing(b), go: t => this.brush(t, b % 2 === 1 ? 0.1 : 0.04, tune.bells) });
    }
    parts.sort((a, b) => a.at - b.at);
    let next = 0, loop = 0;
    const start = ctx.currentTime + 0.12;
    const queue = () => {
      if (ctx.state !== 'running') return;
      for (;;) {
        const t = start + (loop * length + parts[next].at) * beat;
        if (t > ctx.currentTime + 0.35) break;
        if (t > ctx.currentTime - 0.05) parts[next].go(Math.max(t, ctx.currentTime));
        if (++next === parts.length) { next = 0; loop++; }
      }
    };
    queue(); this.timer = setInterval(queue, 110);
  }

  fade() { if (!this.bus) return; const { ctx } = this.sound, old = this.bus; old.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => old.disconnect(), 900); this.bus = null; }
  stop() { this.play(null); }

  voice(freq, t, long, wave, loud, bells) {
    const { ctx } = this.sound, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(loud * 0.35, t + Math.min(0.2, long * 0.6)); g.gain.linearRampToValueAtTime(0.0001, t + long);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + long + 0.02);
    if (bells) { const b = ctx.createOscillator(), h = ctx.createGain(); b.frequency.value = freq * 3; h.gain.setValueAtTime(loud * 0.28, t); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); b.connect(h); h.connect(this.bus); b.start(t); b.stop(t + 0.4); }
  }
  brush(t, loud, bells) {
    const { ctx, noise } = this.sound, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = bells ? 8200 : 5200; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random() * 0.6, 0.1);
  }
}
export const TUNE_NAMES = Object.keys(TUNES);
