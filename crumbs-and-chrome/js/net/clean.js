// Nothing from another phone is trusted until it has been through here.
import { MODES, LEVELS, SPEEDS, LAP_CHOICES, POINT_CHOICES, MAX_CARS } from '../config.js';
import { CARS, COLOURS } from '../data/cars.js';
import { TRACKS, CUPS } from '../data/tracks/index.js';
import { cleanName } from '../store.js';

const oneOf = (value, list, or = list[0]) => (list.includes(value) ? value : or);
const count = (value, most) => (Number.isInteger(value) && value >= 0 && value <= most ? value : 0);

export const cleanProfile = p => ({ name: cleanName(p?.name) || 'Racer', car: oneOf(p?.car, CARS.map(c => c.id)), colour: oneOf(p?.colour, COLOURS.map(c => c.id)) });

export const cleanSettings = s => ({
  mode: oneOf(s?.mode, Object.keys(MODES)), track: oneOf(s?.track, TRACKS.map(t => t.id)), cup: oneOf(s?.cup, Object.keys(CUPS)),
  laps: oneOf(s?.laps, LAP_CHOICES, 3), target: oneOf(s?.target, POINT_CHOICES), level: oneOf(s?.level, Object.keys(LEVELS)), speed: oneOf(s?.speed, Object.keys(SPEEDS)), bots: count(s?.bots, MAX_CARS - 1), items: Boolean(s?.items),
});

export function cleanSetup(s) {
  if (!Array.isArray(s?.entries) || !s.entries.length) return null;
  const { mode, track, laps, target, level, speed, items } = cleanSettings(s), c = s.cup;
  return { mode, track, laps, target, level, speed, items, seed: Number.isFinite(s.seed) ? s.seed : 1,
    entries: s.entries.slice(0, MAX_CARS).map((e, id) => ({ ...cleanProfile(e), id, owner: String(e?.owner).slice(0, 12) })),
    cup: c && CUPS[c.id] ? { id: c.id, index: count(c.index, CUPS[c.id].tracks.length - 1), count: CUPS[c.id].tracks.length, points: Object.fromEntries(Object.entries(c.points || {}).filter(([, v]) => Number.isFinite(v)).slice(0, 24)) } : null };
}

export const cleanPlayers = list => list.slice(0, MAX_CARS).map(p => ({ ...cleanProfile(p), id: String(p?.id).slice(0, 12), ready: Boolean(p?.ready), wins: count(p?.wins, 999), via: p?.via === 'relay' ? 'relay' : 'direct' }));

// What a player's phone may tell the others about its own car, and what each message must hold.
const FROM_PLAYERS = { take: ['i'], jam: ['x', 'y', 'z', 'from'], cork: ['s', 'lat', 'from'], hit: [], finish: ['time', 'best'] };
export const fairEvent = e => Boolean(e) && Object.hasOwn(FROM_PLAYERS, e.type) && Number.isInteger(e.car) && FROM_PLAYERS[e.type].every(k => Number.isFinite(e[k]))
  && (e.type !== 'take' || (Number.isInteger(e.i) && e.i >= 0 && e.i < 60)) && Object.values(e).every(v => v === null || typeof v !== 'object');
