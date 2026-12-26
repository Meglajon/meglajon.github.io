// Turns a layout such as "f14-s14.14-r24.9.3" into ground you can ride on.
// Each part is: piece letter, length in metres, height in tenths of a metre, hump count.
// Drawn ground is "y" and then one letter for each half metre (see pieces.js).
// A star over a piece adds "*" and its height above the ground, again in tenths.
// "~" on the end hangs the piece upside down from the ceiling.
import { PIECES, tidyPiece, heightAt, riseOf, writeDeltas, readDeltas, DRAWN_STEP } from './pieces.js';

export const START_LENGTH = 14;   // flat ground before the first piece
export const RUN_OUT = 50;        // flat ground after the finish
export const MAX_PIECES = 60;
export const STEP = 0.15;         // distance between ground points

export function writeLayout(pieces) {
  return pieces.map(p => {
    if (p.type === 'y') return 'y' + writeDeltas(p.deltas) + (p.star ? '*' + Math.round(p.star * 10) : '') + (p.flip ? '~' : '');
    const kind = PIECES[p.type];
    let text = p.type + p.len;
    if (kind.high) text += '.' + Math.round(p.high * 10);
    if (kind.count) text += '.' + p.count;
    if (p.star) text += '*' + Math.round(p.star * 10);
    return text + (p.flip ? '~' : '');
  }).join('-');
}

// Returns the pieces, or null when the text is not a layout.
export function readLayout(text) {
  if (typeof text !== 'string' || text.length > 3000) return null;
  const parts = text.split('-');
  if (parts.length > MAX_PIECES) return null;
  const pieces = [];
  for (const part of parts) {
    const drawn = /^y((?:[A-Za-z0-9_]{2}){1,60})(?:\*(\d{1,2}))?(~)?$/.exec(part);
    if (drawn) {
      const deltas = readDeltas(drawn[1]);
      pieces.push(tidyPiece({ type: 'y', len: deltas.length * DRAWN_STEP, high: 0, count: 1, star: (+drawn[2] || 0) / 10, flip: !!drawn[3], deltas }));
      continue;
    }
    const m = /^([a-z])(\d{1,3})(?:\.(\d{1,3}))?(?:\.(\d{1,2}))?(?:\*(\d{1,2}))?(~)?$/.exec(part);
    if (!m || !Object.hasOwn(PIECES, m[1]) || m[1] === 'y') return null;
    pieces.push(tidyPiece({ type: m[1], len: +m[2], high: (+m[3] || 0) / 10, count: +m[4] || 1, star: (+m[5] || 0) / 10, flip: !!m[6] }));
  }
  return pieces;
}

export const GAP = 4.8;           // from the ground up to the ceiling where a track hangs upside down

// A line of ground: heights at even steps, and the sums that go with it.
class Surface {
  constructor(ys) { this.ys = ys; }

  height(x) {
    const f = Math.min(this.ys.length - 1.001, Math.max(0, x / STEP)), i = Math.floor(f);
    return this.ys[i] + (this.ys[i + 1] - this.ys[i]) * (f - i);
  }

  slope(x) { return Math.atan2(this.height(x + 0.3) - this.height(x - 0.3), 0.6); }

  // How far a circle is pressed into the ground, and which way is out. Null when clear.
  touch(px, py, r) {
    const ys = this.ys;
    const from = Math.max(0, Math.floor((px - r) / STEP) - 1);
    const to = Math.min(ys.length - 2, Math.ceil((px + r) / STEP));
    let best = Infinity, bx = 0, by = 0, bi = 0;
    for (let i = from; i <= to; i++) {
      const ax = i * STEP, ay = ys[i], dy = ys[i + 1] - ay;
      const t = Math.min(1, Math.max(0, ((px - ax) * STEP + (py - ay) * dy) / (STEP * STEP + dy * dy)));
      const qx = ax + STEP * t, qy = ay + dy * t;
      const gap = (px - qx) ** 2 + (py - qy) ** 2;
      if (gap < best) { best = gap; bx = qx; by = qy; bi = i; }
    }
    const gap = Math.sqrt(best);
    const under = py < this.height(px);
    if (!under && gap >= r) return null;
    if (under || gap < 1e-6) {
      const dy = ys[bi + 1] - ys[bi], l = Math.hypot(STEP, dy);
      return { depth: r + gap, nx: -dy / l, ny: STEP / l };
    }
    return { depth: r - gap, nx: (px - bx) / gap, ny: (py - by) / gap };
  }
}

const ease = t => t * t * (3 - 2 * t);

export class Track extends Surface {
  constructor(pieces) {
    super(null);
    this.pieces = pieces;
    this.spans = [];              // where each piece starts and ends
    this.checkpoints = [4];
    let x = START_LENGTH, level = 0;
    for (const piece of pieces) {
      this.spans.push({ x, end: x + piece.len, level, piece });
      if (piece.type === 'f' && piece.len >= 6 && !piece.flip) this.checkpoints.push(x + 2);
      x += piece.len;
      level += riseOf(piece) * (piece.flip ? -1 : 1);
    }
    this.finish = x;
    this.length = x + RUN_OUT;
    this.endLevel = level;
    const n = Math.ceil(this.length / STEP) + 2;
    this.ys = new Float64Array(n);
    // The ceiling is kept as if seen in a mirror: turned over, it is just more ground.
    // The bike does its sums in the mirror while it is up there.
    const over = new Float64Array(n);
    let s = 0;
    for (let i = 0; i < n; i++) {
      const px = i * STEP;
      while (s < this.spans.length && px >= this.spans[s].end) s++;
      const span = this.spans[s];
      if (px < START_LENGTH || !span) { this.ys[i] = px < START_LENGTH ? 0 : level; over[i] = -this.ys[i] - GAP; continue; }
      const u = (px - span.x) / span.piece.len, bump = heightAt(span.piece, u);
      this.ys[i] = span.level + (span.piece.flip ? -ease(u) * riseOf(span.piece) : bump);
      over[i] = -span.level - GAP + (span.piece.flip ? bump : 0);
    }
    this.under = new Surface(over);
    Object.assign(this.under, {
      pieces, finish: this.finish, endLevel: -level - GAP, surface: px => this.surface(px),
      spans: this.spans.map(q => ({ ...q, level: -q.level - GAP })),
    });
    // Stretches that are the right way up, and stretches that hang
    this.runs = [{ from: 0, to: START_LENGTH, flip: false }];
    for (const q of this.spans) {
      const last = this.runs.at(-1);
      if (last.flip === !!q.piece.flip) last.to = q.end; else this.runs.push({ from: q.x, to: q.end, flip: !!q.piece.flip });
    }
    if (this.runs.at(-1).flip) this.runs.push({ from: x, to: this.length + 99, flip: false }); else this.runs.at(-1).to = this.length + 99;
    this.hanging = this.runs.filter(r => r.flip);
    this.loops = this.spans.filter(q => q.piece.type === 'q').map(q => ({ x: (q.x + q.end) / 2, y: q.level + q.piece.high / 2, r: q.piece.high / 2, level: q.level }));

    // Drawn ground gets a checkpoint wherever it runs fairly level for a while.
    for (const q of this.spans) if (q.piece.type === 'y' && !q.piece.flip) {
      for (let cx = q.x + 1; cx < q.end; cx += 1) {
        const near = Math.min(...this.checkpoints.map(k => Math.abs(k - cx)));
        if (near >= 24 && [-2, 0, 2, 4].every(d => Math.abs(this.slope(cx + d)) < 0.16)) this.checkpoints.push(cx);
      }
    }
    this.checkpoints.sort((p, q) => p - q);
    this.stars = this.spans.filter(q => q.piece.star).map(q => {
      const at = q.x + q.piece.len * (PIECES[q.piece.type].starAt || 0.5);
      return { x: at, y: this.rideHeight(at) + (q.piece.flip ? -1 : 1) * q.piece.star };
    });
    this.lowest = Math.min(...this.ys);
    this.highest = Math.max(...this.ys, ...this.hanging.map(r => this.rideHeight(r.from + 0.1) + 3), ...this.loops.map(l => l.y + l.r));
  }

  hangs(x) { return this.hanging.some(r => x >= r.from && x < r.to); }
  // The height you ride at: the ground, or the ceiling where the track hangs.
  rideHeight(x) { return this.hangs(x) ? -this.under.height(x) : this.height(x); }
  // 1 the right way up, -1 upside down, and in between while rolling over at a gate.
  roll(x) {
    for (const r of this.hanging) {
      if (x < r.from || x > r.to + 2.4) continue;
      const k = x < r.to ? Math.min(1, (x - r.from) / 2.4) : 1 - Math.min(1, (x - r.to) / 2.4);
      return Math.cos(Math.PI * k);
    }
    return 1;
  }
  pieceAt(x) { return this.spans.findIndex(q => x >= q.x && x < q.end); }
  surface(x) { const q = this.spans[this.pieceAt(x)]; return q ? q.piece.type : 'f'; }
}
