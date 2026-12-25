/** The browser's audio, split into a music channel and an effects channel. */
export class SoundDesk {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Browsers only allow sound after a tap or key press, so call this from one. */
  start() {
    if (!this.context) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      const limiter = this.context.createDynamicsCompressor();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(limiter).connect(this.context.destination);
      this.music = this.channel(0.5);
      this.effects = this.channel(0.55);
      this.noise = this.makeNoise();
    }
    this.context.resume().catch(() => {});
  }

  channel(volume) {
    const gain = this.context.createGain();
    gain.gain.value = volume;
    gain.connect(this.master);
    return gain;
  }

  makeNoise() {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(1, sampleRate, sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    return buffer;
  }

  pause() {
    this.context?.suspend().catch(() => {});
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.8, this.context.currentTime, 0.03);
  }

  /** One note that starts at once and fades away. */
  tone({ channel, frequency, slideTo = null, wave = 'sine', at = this.context.currentTime, length, volume }) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(channel);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }

  /** A puff of filtered noise: snow, sleigh bells, drums and bangs. */
  hiss({ channel, filter = 'highpass', frequency, at = this.context.currentTime, length, volume }) {
    const source = this.context.createBufferSource();
    const shape = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noise;
    shape.type = filter;
    shape.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(shape).connect(gain).connect(channel);
    source.start(at, Math.random() * 0.5, length + 0.02);
  }
}
