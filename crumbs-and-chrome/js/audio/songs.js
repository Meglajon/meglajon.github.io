// The set list. Jingle Bells (1857) and Deck the Halls (traditional) are long out of
// copyright; the riffs and the other tunes were written for this game.
//
// key     the lowest note, as a MIDI number (40 is a guitar's bottom string)
// parts   played in order, then round again. In each part:
//   riff    one string per bar, sixteen steps to the bar, for the rhythm guitars:
//             0-9 a-z  power chord that many semitones above the key
//             m        palm-muted chug on the key note     -  hold     .  silence
//   chords  or: one chord per bar, strummed with `strum` (D chord, m chug)
//   lead    one string per bar, eight steps to the bar, for the lead guitar (same letters,
//             two octaves up), or `tune`, written as "note:beats"
//   drums   rock, drive (double-time), half (half-time), build (into the next part), none
const JINGLE = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4';
const DECK = 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F#5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2';

export const SONGS = {
  jingle: { bpm: 178, key: 48, parts: [
    { riff: ['0-mm0-mm0-mm5-5-', '0-mm0-mm7-7-5-5-', '0-mm0-mm0-mm5-5-', '7-7-7-7-7777777-'], drums: 'drive' },
    { chords: [0, 0, 0, 0, 5, 0, 2, 7, 0, 0, 0, 0, 5, 0, 7, 0], strum: 'D-mmD-mmD-mmD-D-', tune: JINGLE, drums: 'drive' },
  ] },
  deck: { bpm: 166, key: 48, parts: [
    { riff: ['0--0--0-a--a--a-', '5--5--5-0--0--0-', '0--0--0-a--a--a-', '5-5-7-7-7-7-7-7-'], drums: 'rock' },
    { chords: [0, 0, 7, 0, 0, 0, 7, 0, 7, 0, 7, 7, 0, 0, 5, 0], strum: 'D-mmD-D-D-mmD-D-', tune: DECK, drums: 'drive' },
  ] },
  kitchen: { bpm: 152, key: 40, parts: [
    { riff: ['0-m0-m3-m-5-3-m-', '0-m0-m3-m-6-5-3-', '0-m0-m3-m-5-3-m-', 'a-a-7-7-5-5-3-3-'], drums: 'rock' },
    { riff: ['0-m0-m3-m-5-3-m-', '0-m0-m3-m-6-5-3-', '0-m0-m3-m-5-3-m-', 'a-a-7-7-5-5-3-3-'], lead: ['c-fhf-c-', 'f-hihfc-', 'c-fhf-c-', 'mkhfhfca'], drums: 'rock' },
    { chords: [0, 3, 10, 5, 0, 3, 10, 7], strum: 'D-D-D-DDD-D-D-D-', lead: ['c--fh--k', 'm--kh--f', 'h-f-c-a-', 'c---fhkm', 'o--mk--h', 'm--kh--f', 'hkhfhfca', 'c-e-h---'], drums: 'drive' },
  ] },
  morning: { bpm: 164, key: 43, parts: [
    { riff: ['0-0-m-0-m-5-5-m-', 'a-a-m-a-m-5-5-m-', '0-0-m-0-m-5-5-m-', '7-7-7-7-a-a-a-a-'], drums: 'rock' },
    { chords: [0, 7, 9, 5, 0, 7, 5, 5], strum: 'D-mmD-mmD-D-D-D-', lead: ['c-e-g--e', 'j--g-e-c', 'e-g-l--j', 'h-j-l---', 'o--l-j-g', 'j--g-e-c', 'h-j-l-j-', 'h---j---'], drums: 'drive' },
    { chords: [10, 5, 0, 0, 10, 5, 7, 7], strum: 'D--D--D-D--D--D-', lead: ['a-c-e--c', 'h--c-a--', 'c-c-e-g-', 'j---g-e-', 'm--j-h-e', 'h--j-l--', 'jljgjgeg', 'j-l-n---'], drums: 'rock' },
  ] },
  bubbles: { bpm: 146, key: 41, parts: [
    { riff: ['0-.0-.3-0-.0-.5-', '0-.0-.3-6-5-3-m-', '0-.0-.3-0-.0-.5-', '8-8-8-8-a-a-a-a-'], drums: 'rock' },
    { riff: ['0-.0-.3-0-.0-.5-', '0-.0-.3-6-5-3-m-', '0-.0-.3-0-.0-.5-', '8-8-8-8-a-a-a-a-'], lead: ['c.c.f-h-', 'k-hfh-f-', 'c.c.f-h-', 'k-m-o---'], drums: 'rock' },
    { chords: [8, 10, 0, 0, 8, 10, 3, 7], strum: 'D-D-D-D-D-D-DDDD', lead: ['k--hk--m', 'm--kh--f', 'h-khfhfc', 'f---c---', 'o--mk--h', 'm--kh--k', 'o-m-r-o-', 'n---m-k-'], drums: 'drive' },
  ] },
  splash: { bpm: 172, key: 45, parts: [
    { riff: ['mmm0mmm3mmm5mmm3', 'mmm0mmm3mmm7-5-3', 'mmm0mmm3mmm5mmm3', '8-8-8-8-a-a-a-a-'], drums: 'drive' },
    { chords: [0, 8, 3, 10, 0, 8, 10, 10], strum: 'D-mmD-mmD-mmD-mm', lead: ['c-f-h-fh', 'k--h-f-c', 'f-h-k-hk', 'm---k-h-', 'o-m-k-hk', 'k--h-f-c', 'h-k-m-km', 'm---h---'], drums: 'drive' },
  ] },
  homework: { bpm: 158, key: 40, parts: [
    { riff: ['0-mm0-mm1-mm0-mm', '0-mm0-mm3-3-1-1-', '0-mm0-mm1-mm0-mm', '7-7-6-6-5-5-3-3-'], drums: 'rock' },
    { riff: ['0-mm0-mm1-mm0-mm', '0-mm0-mm3-3-1-1-', '0-mm0-mm1-mm0-mm', '7-7-6-6-5-5-3-3-'], lead: ['c-d-c-a-', 'c-f-d-c-', 'h-i-h-f-', 'jihfdcac'], drums: 'rock' },
    { chords: [0, 8, 10, 3, 5, 0, 7, 7], strum: 'D-D-DD-DD-D-DD-D', lead: ['c--f--h-', 'k--h--f-', 'm--k--h-', 'f-hfc---', 'h--k--m-', 'o--m--k-', 'n-n-q-n-', 'j---l-n-'], drums: 'drive' },
  ] },
  midnight: { bpm: 140, key: 38, parts: [
    { riff: ['0---m-0-3---5---', '0---m-0-6-5-3---', '0---m-0-3---5---', '8---8-8-7---7-7-'], drums: 'half' },
    { riff: ['0-mm0-mm3-mm5-mm', '0-mm0-mm6-5-3-m-', '0-mm0-mm3-mm5-mm', '8-8-8-8-7-7-7-7-'], lead: ['c---f-h-', 'i-h-f---', 'c---f-h-', 'k---j---'], drums: 'rock' },
    { chords: [0, 8, 3, 10, 0, 8, 7, 7], strum: 'D-D-D-D-D-D-D-D-', lead: ['o--m-k-h', 'k--h-f-c', 'f-h-k-m-', 'm---k-m-', 'r--o-m-k', 'k--m-k-h', 'j-l-n-l-', 'n---q---'], drums: 'drive' },
  ] },
  menu: { bpm: 132, key: 40, parts: [
    { riff: ['0---0-3-5---3-m-', '0---0-3-a-7-5-3-', '0---0-3-5---3-m-', '5-5-5-3-0-------'], drums: 'rock' },
    { chords: [0, 10, 5, 5, 0, 10, 5, 7], strum: 'D--D--D-D--DD-D-', lead: ['c---f-h-', 'm--k-h--', 'h-f-h-k-', 'h---c---', 'o---m-k-', 'm--k-h--', 'h-k-m-o-', 'q---n---'], drums: 'rock' },
  ] },
};
