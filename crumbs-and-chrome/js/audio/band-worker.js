// Lets the band rehearse in the background, so the game never stutters while a song is made.
import { SONGS } from './songs.js';
import { renderSong } from './band.js';

onmessage = ({ data: { name, rate } }) => {
  const sides = renderSong(SONGS[name], rate);
  postMessage({ name, rate, sides }, sides.map(s => s.buffer));
};
