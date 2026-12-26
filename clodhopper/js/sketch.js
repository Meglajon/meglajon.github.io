// Turns a line drawn with a finger into ground. The line replaces whatever it passes over;
// everything either side is left alone, with a short slope to join them up.
import { DRAWN_STEP, UNIT, MAX_DELTA, riseOf } from './pieces.js';
import { START_LENGTH, MAX_PIECES } from './track.js';

export const LONGEST = 700;                       // metres of track in all
const CHUNK = 30;                                 // drawn ground is kept in pieces about this long
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// A line that starts under a hanging stretch reshapes that stretch, and stays within it.
// line: [[x, y], ...] in metres, in the order it was drawn. Returns { pieces, picked } or null.
export function drawOver(whole, line) {
  const starts = whole.runs.find(r => line[0][0] < r.to) || whole.runs.at(-1), flip = starts.flip, track = flip ? whole.under : whole;
  const lastRun = !whole.runs.some(r => r.from > starts.from && r.from < whole.finish);
  const lowX = Math.max(START_LENGTH, starts.from), highX = lastRun ? START_LENGTH + LONGEST : Math.min(starts.to, whole.finish);
  const S = DRAWN_STEP, heights = new Map();
  let last = null;
  for (const [px, py] of line) {
    const x = Math.min(highX, Math.max(lowX, px)), y = Math.min(80, Math.max(-80, flip ? -py : py));
    if (last) {
      const [lx, ly] = last, a = Math.round(lx / S), b = Math.round(x / S), way = Math.sign(b - a);
      for (let i = a; way && i !== b + way; i += way) heights.set(i, ly + (y - ly) * (i - a) / (b - a));
    } else heights.set(Math.round(x / S), y);
    last = [x, y];
  }
  const i0 = Math.min(...heights.keys()), i1 = Math.max(...heights.keys());
  if (i1 - i0 < 4) return null;                    // a tap, not a line
  let ys = []; for (let i = i0; i <= i1; i++) ys.push(heights.get(i));
  for (let pass = 0; pass < 2; pass++) ys = ys.map((y, i) => (i && i < ys.length - 1 ? (ys[i - 1] + 2 * y + ys[i + 1]) / 4 : y));

  const base = x => (x >= track.finish ? track.endLevel : track.height(x));
  const x0 = i0 * S, x1 = i1 * S, first = ys[0], end = ys[ys.length - 1];
  const joinIn = Math.max(2, Math.abs(first - base(x0)) * 1.5), from = Math.max(lowX, x0 - joinIn);
  const fits = Math.max(2, Math.abs(end - base(x1)) * 1.5), runsOff = lastRun && x1 + fits >= track.finish;
  const joinOut = lastRun ? fits : Math.max(0.5, Math.min(fits, highX - x1));
  const to = runsOff ? Math.ceil(Math.max(x1, track.finish)) : Math.min(x1 + joinOut, lastRun ? Infinity : highX);

  let a = track.spans.findIndex(s => s.end > from + 0.01); if (a < 0) a = track.spans.length;
  let b = runsOff ? track.spans.length - 1 : track.spans.findIndex(s => s.end >= to - 0.01);
  const startX = track.spans[a]?.x ?? track.finish, endX = runsOff ? to : track.spans[b].end;
  const startLevel = track.spans[a]?.level ?? track.endLevel;

  const count = Math.round((endX - startX) / S), deltas = []; let level = startLevel;
  for (let i = 1; i <= count; i++) {
    const x = startX + i * S;
    let y = base(x);
    if (x >= from && x <= to) {
      const drawn = x < x0 ? first : x > x1 ? end : ys[Math.round(x / S) - i0];
      const into = smooth((x - from) / joinIn), out = runsOff || x <= x1 ? 1 : 1 - smooth((x - x1) / joinOut);
      y += (drawn - y) * into * out;
    }
    const d = Math.min(MAX_DELTA, Math.max(-MAX_DELTA, Math.round((y - level) / UNIT)));
    level += d * UNIT; deltas.push(d);
  }
  const parts = Math.max(1, Math.round((endX - startX) / CHUNK)), made = [];
  for (let p = 0, at = 0; p < parts; p++) {
    const stop = p === parts - 1 ? count : Math.round(count * (p + 1) / parts / 2) * 2;
    if (stop - at >= 2) made.push({ type: 'y', len: (stop - at) * S, high: 0, count: 1, star: 0, flip, deltas: deltas.slice(at, stop) });
    at = stop;
  }
  const pieces = [...whole.pieces.slice(0, a), ...made, ...whole.pieces.slice(b + 1)];
  if (pieces.length > MAX_PIECES) return { full: true };
  return { pieces, picked: a };
}

// Takes the wobble out of a drawn piece without moving its ends.
export function smoothPiece(piece) {
  const rise = riseOf(piece), ys = [0]; for (const d of piece.deltas) ys.push(ys[ys.length - 1] + d * UNIT);
  let out = ys;
  for (let pass = 0; pass < 10; pass++) out = out.map((y, i) => (i && i < out.length - 1 ? (out[i - 1] + 2 * y + out[i + 1]) / 4 : y));
  let level = 0; const deltas = [];
  for (let i = 1; i < out.length; i++) { const d = Math.max(-MAX_DELTA, Math.min(MAX_DELTA, Math.round(((i === out.length - 1 ? rise : out[i]) - level) / UNIT))); level += d * UNIT; deltas.push(d); }
  return { ...piece, deltas };
}
