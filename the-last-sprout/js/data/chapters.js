/**
 * A chapter lasts five levels and sets the scene: its light, and its carol.
 * After the last one the chapters repeat, with tougher visitors each time.
 */
export const CHAPTERS = [
  {
    name: 'Christmas Eve',
    song: 'jingleBells',
    sky: { near: '#fff3df', middle: '#d9e4f7', far: '#93abdb', shade: '#7f97ca', tree: 0 },
  },
  {
    name: 'Midnight',
    song: 'godRestYe',
    sky: { near: '#ffe6bd', middle: '#9db4e6', far: '#4a5fa8', shade: '#3d508f', tree: 0.28 },
  },
  {
    name: 'Christmas Day',
    song: 'deckTheHalls',
    sky: { near: '#fffaf0', middle: '#ffe3dc', far: '#f0a9a8', shade: '#dd9399', tree: 0 },
  },
  {
    name: 'Boxing Day',
    song: 'weWishYou',
    sky: { near: '#f4fbff', middle: '#cfe9ec', far: '#6fb0bd', shade: '#5b9caa', tree: 0.1 },
  },
];

export const BOSS_SONG = 'carolOfTheBells';
