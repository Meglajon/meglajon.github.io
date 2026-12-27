import { sprouts, pudding } from './christmas.js';
import { hobnob, breakfast } from './kitchen.js';
import { thumper, tiles } from './bathroom.js';
import { homework, carpet } from './bedroom.js';

export const ROOMS = {
  christmas: { name: 'Christmas dinner table' },
  kitchen: { name: 'Kitchen' },
  bathroom: { name: 'Bathroom' },
  bedroom: { name: 'Bedroom' },
};
export const TRACKS = [sprouts, hobnob, thumper, homework, pudding, breakfast, tiles, carpet];
export const CUPS = {
  crumb:  { name: 'Crumb Cup',  tracks: ['sprouts', 'hobnob', 'thumper', 'homework'] },
  chrome: { name: 'Chrome Cup', tracks: ['pudding', 'breakfast', 'tiles', 'carpet'] },
  whole:  { name: 'Whole House', tracks: TRACKS.map(t => t.id) },
};
export const trackById = id => TRACKS.find(t => t.id === id) || TRACKS[0];
