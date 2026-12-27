// What this phone remembers: your settings, and the scoreboard.
// There is no database. When friends join a room their scoreboards are blended with yours,
// so everybody you race with ends up with the same best times.
import { TRACKS } from './data/tracks/index.js';
import { CARS, COLOURS } from './data/cars.js';
import { LAP_CHOICES, SPEEDS } from './config.js';

const KEY = 'crumbs-and-chrome', KEEP = 10;
const DEFAULTS = {
  name: '', car: 'pip', colour: 'red', sound: 0.8, music: 0.5, auto: false, lefty: false, buzz: true, graphics: 'auto',
  setup: { mode: 'race', track: 'sprouts', cup: 'crumb', laps: 3, target: 3, level: 'gentle', speed: 'steady', bots: 5, items: true },
};

const read = name => { try { return JSON.parse(localStorage.getItem(`${KEY}/${name}`)); } catch { return null; } };
const write = (name, value) => { try { localStorage.setItem(`${KEY}/${name}`, JSON.stringify(value)); } catch { /* private browsing or full: play on without saving */ } };

const saved = read('settings') || {};
if (!saved.setup?.speed) delete saved.auto;              // the pedal became the usual way to drive when speeds arrived
export const settings = { ...DEFAULTS, ...saved, setup: { ...DEFAULTS.setup, ...saved.setup } };
if (saved.setup && !saved.tuned) settings.setup.level = 'gentle';   // the levels were made easier: start again from the bottom
settings.tuned = 1; delete settings.view;                     // the camera always starts behind your car now
export const saveSettings = () => write('settings', settings);

export const cleanName = text => String(text ?? '').replace(/[^\p{L}\p{N} .'!-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);

// ---- best times. A list is 'lap' for single laps, or a number of laps for whole races.
// Each speed keeps its own lists; flat-out ones have the plain names.

export const LISTS = ['lap', ...LAP_CHOICES];
export const listFor = (speed, list) => (speed === 'flat' ? String(list) : `${speed}-${list}`);
const ALL_LISTS = Object.keys(SPEEDS).flatMap(s => LISTS.map(l => listFor(s, l)));
const board = cleanBoard(read('board'));

export function bestTimes(track, list) { return board[track]?.[list] || []; }

export function recordTime(track, list, { name, car, colour, time }) {
  const entry = cleanEntry({ name, car, colour, time, when: Date.now() });
  if (!entry || !ALL_LISTS.includes(String(list))) return 0;
  const rank = insert(board, track, list, entry);
  write('board', board);
  return rank;
}

export const shareBoard = () => Object.fromEntries(Object.entries(board).map(([t, lists]) => [t, Object.fromEntries(Object.entries(lists).map(([l, times]) => [l, times.slice(0, 5)]))]));

export function blendBoard(theirs) {
  const clean = cleanBoard(theirs);
  for (const [track, lists] of Object.entries(clean)) for (const [list, times] of Object.entries(lists)) for (const entry of times) insert(board, track, list, entry);
  write('board', board);
}

export function clearBoard() { for (const k of Object.keys(board)) delete board[k]; write('board', board); }

function insert(into, track, list, entry) {
  const times = ((into[track] ||= {})[list] ||= []);
  if (times.some(t => t.name === entry.name && Math.abs(t.time - entry.time) < 0.0015)) return 0;
  times.push(entry); times.sort((a, b) => a.time - b.time);
  if (times.length > KEEP) times.length = KEEP;
  return times.indexOf(entry) + 1;
}

// Times can arrive from someone else's phone, so nothing is trusted until it has been checked.
function cleanEntry(e) {
  if (!e || !Number.isFinite(e.time) || e.time < 5 || e.time > 3600) return null;
  return { name: cleanName(e.name) || 'Someone', car: CARS.some(c => c.id === e.car) ? e.car : 'pip', colour: COLOURS.some(c => c.id === e.colour) ? e.colour : 'red',
    time: Math.round(e.time * 1000) / 1000, when: Number.isFinite(e.when) ? e.when : 0 };
}
function cleanBoard(raw) {
  const out = {};
  for (const { id } of TRACKS) for (const list of ALL_LISTS) {
    const times = raw?.[id]?.[list];
    if (Array.isArray(times)) for (const e of times.slice(0, KEEP)) { const entry = cleanEntry(e); if (entry) insert(out, id, list, entry); }
  }
  return out;
}

// ---- time trial ghosts

export const loadGhost = track => { const g = read(`ghost/${track}`); return g && Array.isArray(g.path) && Number.isFinite(g.time) ? g : null; };
export const saveGhost = (track, ghost) => write(`ghost/${track}`, ghost);

export function clock(time) {
  if (time === null || time === undefined || !Number.isFinite(time)) return '–';
  const m = Math.floor(time / 60), s = time - m * 60;
  return m ? `${m}:${s.toFixed(2).padStart(5, '0')}` : s.toFixed(2);
}
