// Everything drawn over the race: place, laps, times, map, countdown and messages.
import { el, hexOf, placeName } from './dom.js';
import { ITEMS } from '../data/items.js';
import { colourById } from '../data/cars.js';
import { clock } from '../store.js';
import { clamp } from '../engine/maths.js';
import { PLACES_LAG } from '../config.js';

const ICONS = {
  fizz: '<svg viewBox="0 0 48 48"><path d="M27 3 9 28h12l-3 17 21-27H26z" fill="#ffd23f" stroke="#2b1a24" stroke-width="3" stroke-linejoin="round"/></svg>',
  jam: '<svg viewBox="0 0 48 48"><rect x="10" y="15" width="28" height="28" rx="6" fill="#d5173f" stroke="#2b1a24" stroke-width="3"/><rect x="8" y="6" width="32" height="10" rx="3" fill="#fff4dc" stroke="#2b1a24" stroke-width="3"/><rect x="15" y="23" width="18" height="12" rx="2" fill="#fff4dc"/></svg>',
  cork: '<svg viewBox="0 0 48 48"><path d="M15 23h18l-2 20H17z" fill="#c99a62" stroke="#2b1a24" stroke-width="3" stroke-linejoin="round"/><path d="M10 14c0-12 28-12 28 0v9H10z" fill="#e0b77f" stroke="#2b1a24" stroke-width="3"/></svg>',
  bubble: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#bdeaff" fill-opacity=".75" stroke="#2b1a24" stroke-width="3"/><path d="M14 21c1-6 5-9 9-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
};

export class Hud {
  constructor(controls, onPause) {
    this.controls = controls;
    this.place = el('div.place'); this.lap = el('div.lap'); this.time = el('div.time'); this.list = el('ol.order');
    this.map = el('canvas.map', { width: 260, height: 190, 'aria-hidden': 'true' });
    this.big = el('div.shout'); this.note = el('div.note', { role: 'status' }); this.gapFill = el('i'); this.gap = el('div.gap', el('span', 'Stay with the leader'), el('div', this.gapFill));
    this.pause = el('button.pause', { 'aria-label': 'Pause', onclick: onPause }, el('i'), el('i'));
    this.root = el('div.hud', el('div.corner', this.place, this.lap, this.time), this.list, this.map, this.pause, this.gap, this.big, this.note, controls.root);
    this.root.hidden = true;
  }

  start(race) {
    this.race = race; this.root.hidden = false; this.next = 0; this.big.textContent = ''; this.note.textContent = ''; this.shown = null; this.callAt = null;
    this.gap.hidden = race.mode !== 'breakaway'; this.list.hidden = race.mode === 'trial';
    this.controls.item.hidden = !race.items;
    this.rows = new Map(race.cars.map(c => { const row = el('li', el('b'), el('i', { style: { background: hexOf(colourById(c.colour)) } }), el('span', c.owner === race.me ? 'You' : c.name), el('em')); if (c.owner === race.me) row.className = 'me'; return [c.id, row]; }));
    this.list.replaceChildren(...this.rows.values());
    this.sketchMap(race.track);
  }
  stop() { this.root.hidden = true; this.race = null; }

  // The road never changes, so it is drawn once and the dots go on top.
  sketchMap(track) {
    const xs = [Math.min(...track.x), Math.max(...track.x)], zs = [Math.min(...track.z), Math.max(...track.z)], { width: w, height: h } = this.map;
    const k = Math.min((w - 34) / (xs[1] - xs[0]), (h - 34) / (zs[1] - zs[0])), ox = w / 2 - (k * (xs[0] + xs[1])) / 2, oz = h / 2 - (k * (zs[0] + zs[1])) / 2;
    this.spot = (x, z) => [x * k + ox, z * k + oz];
    this.road = document.createElement('canvas'); this.road.width = w; this.road.height = h;
    const g = this.road.getContext('2d'); g.lineJoin = g.lineCap = 'round';
    for (const [thick, colour] of [[15, '#0d0c10'], [9, '#f3f1ec']]) { g.lineWidth = thick; g.strokeStyle = colour; g.beginPath(); for (let i = 0; i < track.n; i += 3) g.lineTo(...this.spot(track.x[i], track.z[i])); g.closePath(); g.stroke(); }
    const [sx, sz] = this.spot(track.x[0], track.z[0]), a = Math.atan2(track.tz[0], track.tx[0]);
    g.save(); g.translate(sx, sz); g.rotate(a); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#111111'; g.fillRect(-6 + i * 6, -12 + j * 6, 6, 6); } g.restore();
  }

  update(me, focus) {
    const { race } = this;
    if (!race) return;
    const g = this.map.getContext('2d'); g.clearRect(0, 0, 260, 190); g.drawImage(this.road, 0, 0);
    for (const car of [...race.order || race.cars].reverse()) {
      if (car.out) continue;
      const mine = car === me; g.fillStyle = hexOf(colourById(car.colour)); g.strokeStyle = mine ? '#ffffff' : '#2b1a24'; g.lineWidth = mine ? 4 : 2.5;
      g.beginPath(); g.arc(...this.spot(car.x, car.z), mine ? 9 : 6.5, 0, 7); g.fill(); g.stroke();
    }
    // With friends, wait for word from the other phones before saying who came where.
    if (this.callAt && race.time > this.callAt && me) { this.callAt = null; this.shout(placeName(me.place), 'go'); }
    if (race.time < this.next && this.next - race.time < 0.2) return;
    this.next = race.time + 0.1;
    const shown = me || focus, trial = race.mode === 'trial', breakaway = race.mode === 'breakaway';
    if (shown) {
      this.place.innerHTML = '';
      if (trial) this.place.append(clock(shown.bestLap || race.ghostTime || null), el('small', shown.bestLap ? 'best lap' : race.ghostTime ? 'to beat' : 'best lap'));
      else { const p = placeName(shown.place); this.place.append(p.slice(0, -2), el('small', p.slice(-2)), el('em', `/ ${race.cars.length}`)); }
      const n = Math.min(race.laps, Math.max(1, shown.laps + 1));
      this.lap.replaceChildren(breakaway ? 'Round ' : 'Lap ', el('b', String(breakaway ? race.round : n)), breakaway ? ` · first to ${race.target}` : ` / ${race.laps}`);
      this.time.textContent = breakaway ? `${shown.score} point${shown.score === 1 ? '' : 's'}` : clock(shown.finish ?? Math.max(0, race.time));
      if (this.shown !== shown.item) { this.shown = shown.item; const b = this.controls.item; b.innerHTML = shown.item && shown === me ? ICONS[shown.item] : ''; b.classList.toggle('full', Boolean(shown.item)); b.setAttribute('aria-label', shown.item ? `Use ${ITEMS[shown.item].name}` : 'No pick-up yet'); }
    }
    if (breakaway && me && !me.out) {
      const lead = Math.max(...race.cars.filter(c => !c.out).map(c => c.dist)), f = clamp((lead - me.dist) / race.breakawayLimit(), 0, 1);
      this.gapFill.style.width = `${(1 - f) * 100}%`; this.gap.classList.toggle('danger', f > 0.62);
    } else if (breakaway) this.gapFill.style.width = '0';
    if (!trial) (race.order || race.cars).forEach((car, i) => {
      const row = this.rows.get(car.id); row.style.order = i; row.firstChild.textContent = i + 1; row.classList.toggle('out', car.out);
      row.lastChild.textContent = breakaway ? car.score : car.finish !== null ? '🏁' : '';
      row.classList.toggle('far', i > 2 && car !== me);
    });
    const lost = me && !me.fallen && me.lost > 0.7, wrong = me && race.time > 2 && me.speed > 6 && Math.sin(me.heading) * race.track.tx[me.near] + Math.cos(me.heading) * race.track.tz[me.near] < -0.5;
    if (lost) this.say('Back to the road!', 0.3); else if (wrong) this.say('Wrong way!', 0.3);
  }

  say(text, seconds = 1.6) { this.note.textContent = text; this.note.classList.add('on'); clearTimeout(this.hush); this.hush = setTimeout(() => this.note.classList.remove('on'), seconds * 1000); }
  shout(text, kind = '') { this.big.className = `shout ${kind}`; this.big.textContent = text; void this.big.offsetWidth; this.big.classList.add('pop'); }

  react(event, race, me) {
    const who = race.cars.find(c => c.id === event.car), name = who === me ? 'You' : who?.name;
    if (event.type === 'count') this.shout(event.n || 'Go!', event.n ? '' : 'go');
    if (event.type === 'lap' && who === me && event.lap < race.laps) this.say(`${event.lap === race.laps - 1 && race.mode !== 'trial' ? 'Last lap! ' : ''}${clock(event.time)}${event.best && event.lap > 1 ? ' – your best' : ''}`, 2.2);
    if (event.type === 'finish' && who === me) { this.shout(race.mode === 'trial' ? 'Done!' : race.online ? 'Finished!' : placeName(race.cars.filter(c => c.finish !== null).length), 'go'); this.callAt = race.online ? race.time + PLACES_LAG + 0.5 : null; }
    if (event.type === 'closing' && me && me.finish === null) this.say('Someone has finished – hurry!', 2.5);
    if (event.type === 'out') this.say(who === me ? 'You were left behind' : `${name} is out`, 1.8);
    if (event.type === 'point' && event.won) this.shout(who === me ? 'Your point!' : `${name} wins it`, 'words');
    if (event.type === 'fall' && who === me) this.say(['Mind the edge!', 'Whoops!', 'Long way down…'][Math.floor(Math.random() * 3)], 1.2);
    if (event.type === 'item' && who === me) this.say(ITEMS[event.item].name, 0.9);
  }
}
export { ICONS };
