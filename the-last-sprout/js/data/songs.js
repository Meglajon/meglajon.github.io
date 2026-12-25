/**
 * Traditional carols, all long out of copyright, written as plain text.
 *
 * melody   "E5" is one beat, "E5:2" is two, "-:2" is a two-beat rest
 * chords   one per bar, used for the bass line and the soft backing
 */
export const SONGS = {
  jingleBells: {
    beatsPerBar: 4,
    tempo: 168,
    melody: `
      G4 E5 D5 C5 | G4:3 G4:.5 G4:.5 | G4 E5 D5 C5 | A4:4
      A4 F5 E5 D5 | B4:4 | G5 G5 F5 D5 | E5:4
      E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4
      F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | E5 D5 D5 E5 | D5:2 G5:2
      E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4
      F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | G5 G5 F5 D5 | C5:4`,
    chords: 'C C C F  F G G C  C C C C  F C D G  C C C C  F C G C',
  },

  godRestYe: {
    beatsPerBar: 4,
    tempo: 152,
    melody: `
      -:3 A4 | A4 E5 E5 D5 | C5 B4 A4 G4 | A4 B4 C5 D5 | E5:3 A4
      A4 E5 E5 D5 | C5 B4 A4 G4 | A4 B4 C5 D5 | E5:3 E5
      F5 D5 E5 F5 | G5 A5 E5 D5 | C5 A4 B4 C5 | D5:2 C5 D5
      E5:2 F5 E5 | E5 D5 C5 B4 | A4:2 C5:.5 B4:.5 A4 | D5:2 C5 D5
      E5 F5 G5 A5 | E5 D5 C5 B4 | A4:4`,
    chords: 'Am  Am Am F E  Am Am F E  Dm C Am G  C E Am G  C E Am',
  },

  deckTheHalls: {
    beatsPerBar: 4,
    tempo: 176,
    melody: `
      G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2
      G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2
      D5:1.5 E5:.5 F5 D5 | E5:1.5 F5:.5 G5 D5 | E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 | B5 A5 G5:2
      G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 | E5 D5 C5:2`,
    chords: 'C C G C  C C G C  G C D G  C C F C',
  },

  weWishYou: {
    beatsPerBar: 3,
    tempo: 172,
    melody: `
      -:2 G4 | C5 C5:.5 D5:.5 C5:.5 B4:.5 | A4 A4 A4 | D5 D5:.5 E5:.5 D5:.5 C5:.5 | B4 G4 G4
      E5 E5:.5 F5:.5 E5:.5 D5:.5 | C5 A4 G4:.5 G4:.5 | A4 D5 B4 | C5:2 G4
      C5 C5 C5 | B4:2 B4 | C5 B4 A4 | G4:2 D5
      E5 D5 C5 | G5 G4 G4:.5 G4:.5 | A4 D5 B4 | C5:3`,
    chords: 'C  C F D G  E Am G C  C G D G  C C G C',
  },

  carolOfTheBells: {
    beatsPerBar: 3,
    tempo: 196,
    melody: `
      C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4
      C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4
      E5 D5:.5 E5:.5 C5 | E5 D5:.5 E5:.5 C5 | E5 D5:.5 E5:.5 C5 | E5 D5:.5 E5:.5 C5
      A5 A5:.5 A5:.5 G5:.5 F5:.5 | E5 E5:.5 E5:.5 D5:.5 C5:.5 | D5 D5:.5 D5:.5 E5:.5 D5:.5 | A4 A4:.5 A4:.5 A4
      E4:.5 F#4:.5 G#4:.5 A4:.5 B4:.5 C5:.5 | D5:.5 C5:.5 B4:.5 A4:.5 G#4 | C5 B4:.5 C5:.5 A4 | C5 B4:.5 C5:.5 A4`,
    chords: 'Am Am Am Am  Am G F E  Am G F E  Dm Am G Am  E E Am Am',
  },
};
