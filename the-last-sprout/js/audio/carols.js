import { SONGS } from '../data/songs.js';

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LOOK_AHEAD = 0.15; // seconds of music to have ready at any time
const STEP = 0.5; // the band moves forward half a beat at a time

const frequencyOf = (midi) => 440 * 2 ** ((midi - 69) / 12);

function midiOf(name) {
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/);
  return SEMITONES[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
}

/** Turns the plain-text songs into notes with a start beat and a length. */
function parseSong({ melody, chords, ...rest }) {
  let beat = 0;
  const notes = [];
  for (const token of melody.replaceAll('|', ' ').trim().split(/\s+/)) {
    const [name, length = '1'] = token.split(':');
    if (name !== '-') notes.push({ beat, length: Number(length), midi: midiOf(name) });
    beat += Number(length);
  }
  return { ...rest, notes, beats: beat, chords: chords.trim().split(/\s+/).map(parseChord) };
}

function parseChord(name) {
  const root = SEMITONES[name[0]];
  const third = name.endsWith('m') ? 3 : 4;
  return [root, root + third, root + 7];
}

/**
 * Plays carols that listen to the game. As danger rises the tempo climbs and
 * drums join in; when it passes, the bells are left to themselves again.
 */
export class Carols {
  constructor(desk) {
    this.desk = desk;
    this.songs = Object.fromEntries(
      Object.entries(SONGS).map(([name, song]) => [name, parseSong(song)]),
    );
    this.playing = null;
    this.danger = 0;
    this.beat = 0;
    this.nextStepAt = 0;
  }

  play(name) {
    if (this.playing === name) return;
    this.playing = name;
    this.beat = 0;
    this.nextStepAt = 0;
  }

  setDanger(danger) {
    this.danger = danger;
  }

  /** Call every frame: tops up the notes waiting to be played. */
  update() {
    const { context } = this.desk;
    if (!context || context.state !== 'running' || !this.playing) return;

    const song = this.songs[this.playing];
    const now = context.currentTime;
    if (this.nextStepAt < now) this.nextStepAt = now + 0.05;

    while (this.nextStepAt < now + LOOK_AHEAD) {
      const secondsPerBeat = 60 / (song.tempo * (1 + this.danger * 0.22));
      this.playStep(song, this.nextStepAt, secondsPerBeat);
      this.nextStepAt += STEP * secondsPerBeat;
      this.beat = (this.beat + STEP) % song.beats;
    }
  }

  playStep(song, at, secondsPerBeat) {
    for (const note of song.notes) {
      if (note.beat >= this.beat && note.beat < this.beat + STEP) {
        this.bell(note.midi, at + (note.beat - this.beat) * secondsPerBeat, note.length * secondsPerBeat);
      }
    }

    const beatInBar = this.beat % song.beatsPerBar;
    const chord = song.chords[Math.floor(this.beat / song.beatsPerBar)];
    this.playBand(song, chord, beatInBar, at);
    this.playDrums(beatInBar, at);
  }

  bell(midi, at, length) {
    const { desk } = this;
    const frequency = frequencyOf(midi);
    const ring = Math.max(0.5, length * 1.4);
    desk.tone({ channel: desk.music, frequency, wave: 'triangle', at, length: ring, volume: 0.24 });
    desk.tone({ channel: desk.music, frequency: frequency * 2, at, length: ring * 0.7, volume: 0.1 });
    desk.tone({ channel: desk.music, frequency: frequency * 5.4, at, length: 0.12, volume: 0.03 });
  }

  /** Bass on the strong beats and a soft chord on the others. */
  playBand({ beatsPerBar }, chord, beatInBar, at) {
    const { desk } = this;
    const strong = beatInBar === 0 || (beatsPerBar === 4 && beatInBar === 2);
    if (strong) {
      const midi = 36 + (beatInBar === 0 ? chord[0] : chord[2]);
      desk.tone({ channel: desk.music, frequency: frequencyOf(midi), wave: 'triangle', at, length: 0.42, volume: 0.36 });
    } else if (Number.isInteger(beatInBar)) {
      for (const semitone of chord) {
        desk.tone({ channel: desk.music, frequency: frequencyOf(60 + semitone), at, length: 0.22, volume: 0.05 });
      }
    }
  }

  playDrums(beatInBar, at) {
    const { desk, danger } = this;
    const onBeat = Number.isInteger(beatInBar);
    desk.hiss({ channel: desk.music, frequency: 7500, at, length: 0.07, volume: onBeat ? 0.075 : 0.035 });

    if (danger > 0.35 && onBeat) {
      desk.tone({ channel: desk.music, frequency: 120, slideTo: 42, at, length: 0.18, volume: 0.42 * danger + 0.1 });
    }
    if (danger > 0.55 && !onBeat) {
      desk.hiss({ channel: desk.music, filter: 'bandpass', frequency: 1900, at, length: 0.09, volume: 0.3 * danger });
    }
  }
}
