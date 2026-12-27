import { sprouts, pudding } from './christmas.js';
import { hobnob, breakfast } from './kitchen.js';
import { thumper, tiles } from './bathroom.js';
import { homework, carpet } from './bedroom.js';
import { fireside, boards } from './cottage.js';

export const ROOMS = {
  cottage: { name: 'Cottage' },
  christmas: { name: 'Christmas dinner table' },
  kitchen: { name: 'Kitchen' },
  bathroom: { name: 'Bathroom' },
  bedroom: { name: 'Bedroom' },
};
export const TRACKS = [sprouts, hobnob, thumper, homework, pudding, breakfast, tiles, carpet, fireside, boards];
export const CUPS = {
  crumb:  { name: 'Crumb Cup',  tracks: ['sprouts', 'hobnob', 'thumper', 'homework'] },
  chrome: { name: 'Chrome Cup', tracks: ['pudding', 'breakfast', 'tiles', 'carpet'] },
  cosy:   { name: 'Cosy Cup',   tracks: ['fireside', 'boards', 'sprouts', 'carpet'] },
  whole:  { name: 'Whole House', tracks: TRACKS.map(t => t.id) },
};
export const trackById = id => TRACKS.find(t => t.id === id) || TRACKS[0];
