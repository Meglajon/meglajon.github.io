// The track editor: tap a piece to pick it, drag its handles, tap the palette to add more.
import { PIECES, STAR, newPiece, tidyPiece, starFor, surprise, riseOf } from './pieces.js';
import { Track, writeLayout, readLayout, START_LENGTH, MAX_PIECES, GAP } from './track.js';
import { drawOver, smoothPiece, LONGEST } from './sketch.js';
import { THEMES } from './scenery.js';
import { drawWorld, profile } from './draw.js';
import { saveTrack, rideKey } from './store.js';
import { robotBest } from './autopilot.js';

const $ = id => document.getElementById(id);
const HANDLE = 26;   // how near a finger must be, in pixels

// Where on a piece its height is easiest to see and drag.
const peak = {};
for (const [type, p] of Object.entries(PIECES)) {
  let at = 1, top = 0;
  for (let u = 0; u <= 1; u += 0.02) if (Math.abs(p.shape(u, 1)) > top + 1e-6) { top = Math.abs(p.shape(u, 1)); at = u; }
  peak[type] = { at, value: p.shape(at, 1) || 1 };
}

export class Editor {
  constructor(canvas, { onTest, onShare, onRobot, say }) {
    this.canvas = canvas; this.say = say; this.onRobot = onRobot;
    this.view = { x: 20, y: 1, scale: 14, level: 0.4 };
    this.fingers = new Map();
    this.buildPalette();
    $('theme').innerHTML = Object.entries(THEMES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('');
    $('theme').onchange = e => { this.draft.theme = e.target.value; document.body.dataset.theme = e.target.value; this.save(); };
    $('track-name').oninput = e => { this.draft.name = e.target.value; this.save(); };
    $('undo').onclick = () => this.step(-1);
    $('redo').onclick = () => this.step(1);
    $('left').onclick = () => this.move(-1);
    $('right').onclick = () => this.move(1);
    $('copy').onclick = () => { if (this.room()) { this.pieces.splice(this.picked + 1, 0, { ...this.pieces[this.picked] }); this.picked++; this.commit(true); } };
    $('remove').onclick = () => { this.pieces.splice(this.picked, 1); this.picked = Math.min(this.picked, this.pieces.length - 1); this.commit(true); };
    $('test').onclick = () => { this.sketch(false); onTest(null); };
    $('test-here').onclick = () => onTest(Math.max(4, (this.track.spans[this.picked]?.x ?? START_LENGTH) - 8));
    $('share').onclick = () => { this.sketch(false); onShare(); };
    $('draw').onclick = () => this.sketch(!this.drawing);
    $('robot').onclick = () => this.robot();
    $('surprise').onclick = () => this.surprise();
    $('zoom-in').onclick = () => { this.view.scale = Math.min(60, this.view.scale * 1.35); };
    $('zoom-out').onclick = () => { this.view.scale = Math.max(1.5, this.view.scale / 1.35); };
    $('zoom-fit').onclick = () => this.fit();
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.drag(e));
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, e => this.up(e));
    canvas.addEventListener('wheel', e => {
      if (!this.active) return;
      e.preventDefault(); this.view.scale = Math.min(60, Math.max(1.5, this.view.scale * (e.deltaY < 0 ? 1.12 : 0.89)));
    }, { passive: false });
    addEventListener('keydown', e => {
      if (!this.active || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('sheet').open) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') { e.preventDefault(); this.step(e.shiftKey ? 1 : -1); }
      else if ((e.ctrlKey || e.metaKey) && key === 'y') { e.preventDefault(); this.step(1); }
      else if (key === 'delete' || key === 'backspace') { e.preventDefault(); if (this.pieces.length) $('remove').click(); }
      else if (key === 'arrowleft' || key === 'arrowright') { e.preventDefault(); this.pick(this.picked + (key === 'arrowleft' ? -1 : 1), true); }
    });
  }

  get active() { return document.body.dataset.screen === 'edit'; }

  buildPalette() {
    const order = ['f', 'u', 'd', 's', 'q', '~', 'a', 'e', 'c', 'x'];
    for (const type of [...order, ...Object.keys(PIECES).filter(k => !order.includes(k) && !PIECES[k].hidden)]) {
      const p = PIECES[type] || { name: 'Upside down' }, piece = type === '~' ? { ...newPiece('f'), len: 40, flip: true } : newPiece(type);
      const track = new Track([piece]), button = document.createElement('button');
      button.innerHTML = profile(track, type === 'm' ? 'night' : type === 'a' ? 'sweets' : 'farm', START_LENGTH - 1, START_LENGTH + piece.len + 1, 2.1);
      button.append(p.name); button.dataset.piece = type;
      button.onclick = () => this.add(type);
      $('palette').append(button);
    }
  }

  open(draft) {
    if (this.draft?.id !== draft.id) {
      this.draft = draft; this.pieces = readLayout(draft.layout) || [];
      this.history = [draft.layout]; this.now = 0; this.picked = this.pieces.length - 1;
      this.rebuild(); this.fit();
    }
    $('track-name').value = draft.name; $('theme').value = draft.theme;
    document.body.dataset.theme = draft.theme;
    this.refresh();
  }

  room() {
    if (this.pieces.length < MAX_PIECES) return true;
    this.say(`A track can have up to ${MAX_PIECES} pieces.`); return false;
  }
  add(type) {
    if (!this.room()) return;
    // New pieces join on the same way up as the one before them.
    const piece = type === '~' ? { ...newPiece('f'), len: 40, flip: true } : newPiece(type);
    if (type !== 'q' && type !== '~') piece.flip = !!this.pieces[this.picked]?.flip;
    this.pieces.splice(this.picked + 1, 0, piece); this.picked++; this.commit(true);
  }
  // Runs when the button has had a moment to say it is busy.
  busy(id, work) {
    const button = $(id), words = button.textContent; button.textContent = 'Working…'; button.disabled = true;
    setTimeout(() => { try { work(); } finally { button.textContent = words; button.disabled = false; this.refresh(); } }, 40);
  }
  surprise() {
    this.busy('surprise', () => {
      for (let i = 0; i < 12; i++) {
        this.pieces = readLayout(writeLayout(surprise()));
        if (robotBest(new Track(this.pieces), 15, { quick: true }).time) break;
      }
      this.picked = 0; this.commit(); this.fit();
    });
  }
  robot() {
    this.busy('robot', () => {
      const best = robotBest(this.track, 60);
      if (!best.time) { const at = this.track.pieceAt(best.reached); this.pick(at < 0 ? this.pieces.length - 1 : at, true); }
      this.onRobot(best, this.pieces[this.picked] && PIECES[this.pieces[this.picked].type].name);
    });
  }
  move(by) {
    const to = this.picked + by; if (to < 0 || to >= this.pieces.length) return;
    const [piece] = this.pieces.splice(this.picked, 1); this.pieces.splice(to, 0, piece); this.picked = to; this.commit(true);
  }
  pick(i, show) { this.picked = Math.max(-1, Math.min(this.pieces.length - 1, i)); this.refresh(); if (show) this.show(); }

  rebuild() { this.track = new Track(this.pieces); }
  // Records a change: rebuilds the ground, saves the draft and adds an undo step.
  commit(show) {
    const layout = writeLayout(this.pieces);
    if (layout !== this.history[this.now]) { this.history.splice(this.now + 1, 1e9, layout); this.now++; }
    this.store(layout); this.rebuild(); this.refresh(); if (show) this.show();
  }
  store(layout) {
    this.draft.layout = layout;
    this.draft.time = this.draft.proved && rideKey(this.draft.proved.layout) === rideKey(layout) ? this.draft.proved.time : 0;
    this.save();
  }
  save() { if (!saveTrack(this.draft) && !this.warned) { this.warned = true; this.say('This browser is not saving, so share your track before you close it.'); } }
  step(by) {
    const layout = this.history[this.now + by]; if (layout === undefined) return;
    this.now += by; this.pieces = layout ? readLayout(layout) : []; this.picked = Math.min(this.picked, this.pieces.length - 1);
    this.store(layout); this.rebuild(); this.refresh();
  }

  show() {
    const s = this.track.spans[this.picked]; if (!s) return;
    this.view.x = (s.x + s.end) / 2; this.view.y = s.piece.flip ? s.level + GAP / 2 : s.level + riseOf(s.piece) / 2;
  }
  fit() {
    this.view.scale = Math.max(1.5, Math.min(22, this.canvas.clientWidth / (this.track.finish + 12)));
    this.view.x = (this.track.finish + 4) / 2; this.view.y = (this.track.highest + this.track.lowest) / 2;
  }

  refresh() {
    const piece = this.pieces[this.picked], none = !piece;
    $('undo').disabled = this.now <= 0; $('redo').disabled = this.now >= this.history.length - 1;
    for (const id of ['copy', 'remove', 'test-here']) $(id).disabled = none;
    $('left').disabled = none || this.picked === 0; $('right').disabled = none || this.picked === this.pieces.length - 1;
    $('test').disabled = $('robot').disabled = !this.pieces.length;
    const box = $('sizes'); box.replaceChildren();
    if (none) { box.append(this.pieces.length ? 'Tap a piece of track to change it.' : 'Tap a piece below to start your track.'); return; }
    const kind = PIECES[piece.type];
    const slider = (label, key, [min, , max], step, unit) => {
      const row = document.createElement('label'), input = document.createElement('input'), out = document.createElement('output');
      Object.assign(input, { type: 'range', min, max, step, value: piece[key], id: 'size-' + key });
      const say = () => { out.textContent = (step < 1 ? (+input.value).toFixed(1) : input.value) + unit; }; say();
      input.oninput = () => { piece[key] = +input.value; Object.assign(piece, tidyPiece(piece)); say(); this.rebuild(); };
      input.onchange = () => this.commit();
      row.append(label, input, out); box.append(row);
    };
    if (piece.type === 'y') {
      const smoother = document.createElement('button'); smoother.className = 'star-toggle'; smoother.textContent = 'Smooth it';
      smoother.onclick = () => { this.pieces[this.picked] = smoothPiece(piece); this.commit(); };
      box.append('Drawn by hand.', smoother);
    } else slider('Length', 'len', kind.len, 1, ' m');
    if (kind.high) slider(kind.rise < 0 || piece.type === 'b' ? 'Depth' : 'Height', 'high', kind.high, 0.1, ' m');
    if (kind.count) slider('Humps', 'count', kind.count, 1, '');
    if (piece.star) slider('Star', 'star', STAR, 0.1, ' m');
    const toggle = document.createElement('button'); toggle.className = 'star-toggle'; toggle.textContent = piece.star ? 'Remove star' : 'Add a star'; toggle.setAttribute('aria-pressed', !!piece.star);
    toggle.onclick = () => { piece.star = piece.star ? 0 : starFor(piece); this.commit(); };
    box.append(toggle);
    if (piece.type !== 'q') {
      const turn = document.createElement('button'); turn.className = 'star-toggle'; turn.textContent = piece.flip ? 'Right way up' : 'Turn upside down'; turn.setAttribute('aria-pressed', !!piece.flip);
      turn.onclick = () => { piece.flip = !piece.flip; this.commit(); };
      box.append(turn);
    }
    if (kind.tip) box.append(kind.tip + '.');
  }

  // Screen and world positions
  sx(x) { return (x - this.view.x) * this.view.scale + this.canvas.clientWidth / 2; }
  sy(y) { return this.canvas.clientHeight * this.view.level - (y - this.view.y) * this.view.scale; }
  wx(px) { return (px - this.canvas.clientWidth / 2) / this.view.scale + this.view.x; }

  handles() {
    const s = this.track.spans[this.picked]; if (!s) return {};
    if (s.piece.type === 'y') return {};
    const p = peak[s.piece.type], way = s.piece.flip ? -1 : 1, base = s.level + (s.piece.flip ? GAP : 0), out = { len: [s.end, base + way * riseOf(s.piece)] };
    if (s.piece.type === 'q') { out.high = [(s.x + s.end) / 2, s.level + s.piece.high]; return out; }
    if (PIECES[s.piece.type].high) {
      const u = PIECES[s.piece.type].count ? 0.5 / s.piece.count : p.at;
      out.high = [s.x + s.piece.len * Math.min(u, 0.93), base + way * s.piece.high * p.value];
    }
    return out;
  }

  down(e) {
    if (!this.active) return;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.fingers.size === 2) {
      if (this.stroke) this.dropStroke(); else this.finish();
      this.hold = { pinch: this.spread(), scale: this.view.scale, mid: this.middle(), view: { ...this.view } }; return;
    }
    if (this.fingers.size > 2) return;
    if (this.drawing) { this.stroke = { line: [], base: this.track, at: [e.clientX, e.clientY] }; this.trace(); return; }
    this.hold = { x: e.clientX, y: e.clientY, view: { ...this.view }, moved: false };
    const spots = this.handles();
    for (const key of ['high', 'len']) {
      if (!spots[key]) continue;
      const lift = key === 'high' ? -22 : 22;
      if (Math.hypot(this.sx(spots[key][0]) - e.clientX, this.sy(spots[key][1]) + lift - e.clientY) < HANDLE) {
        this.hold.grab = key; this.hold.start = { ...this.pieces[this.picked] }; break;
      }
    }
  }
  spread() { const [a, b] = [...this.fingers.values()]; return Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  middle() { const [a, b] = [...this.fingers.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }

  /* Draw mode: the ground follows the finger. */
  sketch(on) {
    if (this.stroke) this.endStroke();
    this.drawing = on; document.body.dataset.draw = on; $('draw').textContent = on ? 'Done' : 'Draw'; $('draw').setAttribute('aria-pressed', on);
    if (on) {
      this.view.scale = Math.min(24, Math.max(this.canvas.clientWidth / 46, this.view.scale));
      const s = this.track.spans[this.picked]; this.view.x = s ? s.end : this.track.finish; this.view.y = (s ? s.level + riseOf(s.piece) * (s.piece.flip ? 0 : 1) : this.track.endLevel) + (s?.piece.flip ? GAP - 1 : 1);
    }
  }
  wy(py) { return this.view.y + (this.canvas.clientHeight * this.view.level - py) / this.view.scale; }
  // Adds the spot under the finger to the line and shows the ground it would make.
  trace() {
    const k = this.stroke, point = [this.wx(k.at[0]), this.wy(k.at[1])], before = k.line.at(-1);
    if (before && Math.hypot(point[0] - before[0], point[1] - before[1]) < 0.12) return;
    k.line.push(point);
    const made = drawOver(k.base, k.line);
    if (made?.pieces) { k.made = made; k.full = false; this.track = new Track(made.pieces); } else k.full = !!made?.full;
  }
  dropStroke() { this.track = this.stroke.base; this.stroke = null; }
  endStroke() {
    const { made, full } = this.stroke; this.stroke = null;
    if (made) { this.pieces = made.pieces; this.picked = made.picked; this.commit(); } else this.rebuild();
    if (full) this.say(`That track is full. It can have up to ${MAX_PIECES} pieces, so delete some or draw over what is there.`);
  }
  // While a finger is held near the side of the screen, the track slides along under it.
  slide(dt) {
    const k = this.stroke; if (!k) return;
    const w = this.canvas.clientWidth, edge = w * 0.2, x = k.at[0];
    const push = x > w - edge ? (x - w + edge) / edge : x < edge ? (x - edge) / edge : 0;
    if (!push || k.line.length < 3) return;
    this.view.x = Math.min(LONGEST + START_LENGTH, Math.max(START_LENGTH, this.view.x + push * dt * w / this.view.scale * 0.55)); this.trace();
  }

  drag(e) {
    if (!this.active || !this.fingers.has(e.pointerId)) return;
    this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.stroke) {
      // Phones bundle several finger positions into one event: use them all, for a truer line.
      const seen = e.getCoalescedEvents?.() || [];
      for (const p of seen.length ? seen : [e]) { this.stroke.at = [p.clientX, p.clientY]; if (seen.length > 1 && p !== seen.at(-1)) this.stroke.line.push([this.wx(p.clientX), this.wy(p.clientY)]); }
      this.trace(); return;
    }
    if (!this.hold) return;
    const h = this.hold;
    if (h.pinch) {
      if (this.fingers.size < 2) return;
      this.view.scale = Math.min(60, Math.max(1.5, h.scale * this.spread() / h.pinch));
      const [mx, my] = this.middle(); this.view.x = h.view.x - (mx - h.mid[0]) / this.view.scale; this.view.y = h.view.y + (my - h.mid[1]) / this.view.scale; return;
    }
    const dx = (e.clientX - h.x) / this.view.scale, dy = (h.y - e.clientY) / this.view.scale;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 7) return;
    h.moved = true;
    if (!h.grab) { this.view.x = Math.max(-5, Math.min(this.track.length, h.view.x - dx)); this.view.y = h.view.y - dy; return; }
    const piece = this.pieces[this.picked];
    if (h.grab === 'high') piece.high = h.start.high + dy * (piece.flip ? -1 : 1) * (piece.type === 'q' ? 1 : Math.sign(peak[piece.type].value));
    else piece.len = h.start.len + dx;
    Object.assign(piece, tidyPiece(piece)); this.rebuild(); this.refresh();
  }
  finish() { if (this.hold?.grab && this.hold.moved) this.commit(); this.hold = null; }
  up(e) {
    if (!this.fingers.delete(e.pointerId) || !this.active) return;
    if (this.stroke) { this.endStroke(); return; }
    const h = this.hold;
    if (h && !h.pinch && !h.moved && !h.grab && e.type === 'pointerup') this.pick(this.track.pieceAt(this.wx(e.clientX)));
    if (!this.fingers.size) this.finish();
  }

  draw(c, w, h, colour, still, dt = 0) {
    this.slide(dt); this.view.level += ((this.drawing ? 0.5 : 0.4) - this.view.level) * 0.2;
    const spots = this.handles(), s = this.track.spans[this.picked];
    drawWorld(c, w, h, this.view, {
      theme: this.draft.theme, track: this.track, bike: still, colour, passed: -1,
      selected: (ctx, sx, sy, m) => {
        if (this.stroke) {
          ctx.strokeStyle = '#e4f222'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
          for (const [x, y] of this.stroke.line) ctx.lineTo(sx(x), sy(y));
          ctx.stroke(); return;
        }
        if (!s || this.drawing) return;
        ctx.strokeStyle = '#e4f222'; ctx.lineWidth = Math.max(5, 0.22 * m); ctx.lineCap = 'round'; ctx.beginPath();
        for (let x = s.x; x <= s.end; x += Math.max(0.15, 2 / m)) ctx.lineTo(sx(x), sy(this.track.rideHeight(Math.min(x, s.end - 0.01))));
        ctx.stroke();
        const knob = (x, y, turn) => {
          ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
          ctx.fillStyle = '#240f07'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
          ctx.fillStyle = '#e4f222'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(6, -3); ctx.lineTo(-6, -3); ctx.moveTo(0, 11); ctx.lineTo(6, 3); ctx.lineTo(-6, 3); ctx.fill(); ctx.restore();
        };
        if (spots.high) knob(sx(spots.high[0]), sy(spots.high[1]) - 22, 0);
        if (spots.len) knob(sx(spots.len[0]), sy(spots.len[1]) + 22, Math.PI / 2);
      },
    });
  }
}
