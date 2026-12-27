// The menus. Each screen is a function that returns what goes on the card; `show` swaps them.
import { el, hexOf, placeName } from './dom.js';
import { ICONS } from './hud.js';
import { CARS, COLOURS, carById, colourById } from '../data/cars.js';
import { TRACKS, ROOMS, CUPS, trackById } from '../data/tracks/index.js';
import { ITEMS } from '../data/items.js';
import { MODES, LEVELS, SPEEDS, LAP_CHOICES, POINT_CHOICES, MAX_CARS } from '../config.js';
import { settings, saveSettings, cleanName, bestTimes, listFor, clearBoard, clock, LISTS } from '../store.js';
import { cleanCode } from '../net/room.js';
import qrcode from '../../vendor/qrcode.mjs';

const thumb = id => `images/${id}.jpg`;
const cupTracks = cup => CUPS[cup].tracks.map(trackById);

export class Screens {
  constructor(game) {
    this.game = game;
    this.root = el('main.screens'); this.name = null; this.trail = [];
    addEventListener('popstate', () => { if (this.game.playing) { if (this.name === 'options') this.back(); else this.game.pause(); this.mark(); } else if (this.name !== 'home') { this.back(); if (this.name !== 'home') this.mark(); } });
  }

  // So a phone's back button steps back through the menus instead of leaving the game.
  mark() { try { history.pushState({ in: true }, ''); } catch { /* not allowed inside some previews */ } }

  show(name, data, { keep = true } = {}) {
    if (this.name === 'home' && name !== 'home') this.mark();
    if (keep && this.name && this.name !== name) this.trail.push([this.name, this.data]);
    if (name === 'home') this.trail = [];
    this.name = name; this.data = data;
    this.draw(true);
  }
  // Redraw in place, keeping the scroll where it was.
  draw(fresh = false) {
    if (!this.name) return;
    const old = this.root.firstChild, scroll = fresh ? 0 : old?.scrollTop || 0, strip = fresh ? 0 : old?.querySelector('.tracks')?.scrollLeft || 0, focus = fresh ? null : document.activeElement?.dataset?.key;
    const card = this[this.name](this.data); card.dataset.screen = this.name;
    if (fresh) card.classList.add('fresh');
    this.root.replaceChildren(card); this.root.hidden = false;
    card.scrollTop = scroll; const s = card.querySelector('.tracks');
    if (s) { if (fresh) s.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); else s.scrollLeft = strip; }
    if (focus) card.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    document.body.dataset.screen = this.name;
  }
  hide() { this.name = null; this.root.hidden = true; this.root.replaceChildren(); document.body.dataset.screen = 'race'; }
  back() {
    const [name, data] = this.trail.pop() || ['home'];
    if (this.name === 'lobby') { this.game.leaveRoom(); this.show('home'); return; }
    this.show(name, data, { keep: false });
  }

  // ---- building blocks

  button(label, onclick, kind = '', extra = {}) { return el(`button.btn${kind ? `.${kind}` : ''}`, { type: 'button', onclick: () => { this.game.sound.click(); onclick(); }, ...extra }, label); }
  head(title, extra) { return el('header.top', el('button.back', { type: 'button', 'aria-label': 'Back', onclick: () => { this.game.sound.click(); this.back(); } }, '‹'), el('h2', title), extra); }
  gear() { return el('button.gear', { type: 'button', onclick: () => { this.game.sound.click(); this.show('options'); } }, 'Settings'); }
  // A row of choices where one is picked.
  pick(label, options, chosen, onpick) {
    const kind = options.every(([, text]) => text.length < 3) ? '.numbers' : options.length === 4 ? '.fours' : '';
    return el('fieldset.pick', el('legend', label), el(`div${kind}`, options.map(([value, text]) => el(`button${value === chosen ? '.on' : ''}`, { type: 'button', 'aria-pressed': String(value === chosen), 'data-key': `${label}-${value}`, onclick: () => { this.game.sound.click(); onpick(value); } }, text))));
  }
  swatch(player, size = '') { return el(`i.dot${size ? `.${size}` : ''}`, { style: { background: hexOf(colourById(player.colour)) } }); }

  // ---- first screen

  home() {
    return el('section.home',
      el('h1.logo', { 'aria-label': 'Crumbs & Chrome' }, el('span', 'Crumbs'), el('em', '&'), el('span', 'Chrome')),
      el('p.strap', 'Tiny cars. Enormous dinners.'),
      el('nav',
        this.button('Race', () => this.show('setup'), 'main'),
        this.button('Race friends', () => this.show('friends'), 'second'),
        el('div.pair', this.button('Garage', () => this.show('garage')), this.button('Scoreboard', () => this.show('scores'))),
        el('div.pair', this.button('How to play', () => this.show('help')), this.button('Settings', () => this.show('options')))));
  }

  // ---- choosing a race. Used on its own and inside the lobby.

  raceChoices(setup, change, { solo = true, people = 1 } = {}) {
    const set = patch => { Object.assign(setup, patch); change(); };
    const modes = Object.entries(MODES).filter(([id]) => solo || id !== 'trial');
    const cup = setup.mode === 'cup', trial = setup.mode === 'trial', breakaway = setup.mode === 'breakaway';
    const room = MAX_CARS - people, bots = Math.min(setup.bots, room);
    return [
      this.pick('Game', modes.map(([id, m]) => [id, m.name]), setup.mode, mode => set({ mode })),
      el('p.hint', MODES[setup.mode].text),
      cup ? this.pick('Cup', Object.entries(CUPS).map(([id, c]) => [id, c.name]), setup.cup, v => set({ cup: v }))
        : el('div.tracks', { role: 'group', 'aria-label': 'Track' }, TRACKS.map(t => el(`button.track${t.id === setup.track ? '.on' : ''}`, { type: 'button', 'aria-pressed': String(t.id === setup.track), 'data-key': `track-${t.id}`, onclick: () => { this.game.sound.click(); this.game.preview(t.id); set({ track: t.id }); } },
          el('img', { src: thumb(t.id), alt: '', width: 320, height: 200, loading: 'lazy' }), el('small', ROOMS[t.room].name), el('b', t.name)))),
      el('p.hint', cup ? cupTracks(setup.cup).map(t => t.name).join(' → ') : trackById(setup.track).text),
      breakaway ? this.pick('First to', POINT_CHOICES.map(n => [n, `${n} points`]), setup.target, target => set({ target })) : this.pick('Laps', LAP_CHOICES.map(n => [n, String(n)]), setup.laps, laps => set({ laps })),
      this.pick('Speed', Object.entries(SPEEDS).map(([id, v]) => [id, v.name]), setup.speed, speed => set({ speed })),
      !trial && this.pick(solo ? 'Other cars' : 'Computer cars', Array.from({ length: room + 1 }, (_, i) => [i, String(i)]).filter(([i]) => people + i > 1), bots, n => set({ bots: n })),
      !trial && bots > 0 && this.pick('How hard', Object.entries(LEVELS).map(([id, l]) => [id, l.name]), setup.level, level => set({ level })),
      !trial && this.pick('Pick-ups', [[true, 'On'], [false, 'Off']], setup.items, items => set({ items })),
    ];
  }

  setup() {
    const s = settings.setup, change = () => { saveSettings(); this.draw(); };
    return el('section.card.wide', this.head('Set up a race'), this.raceChoices(s, change),
      el('footer', this.button(el('span.carbtn', this.swatch(settings), carById(settings.car).name), () => this.show('garage')), this.button('Start', () => this.game.startSolo(), 'main')));
  }

  // ---- car and colour

  garage({ lobby } = {}) {
    const save = patch => { Object.assign(settings, patch); saveSettings(); this.draw(); };
    const car = carById(settings.car), i = CARS.indexOf(car);
    const range = key => { const all = CARS.map(c => c[key]), lo = Math.min(...all), hi = Math.max(...all); return 0.35 + 0.65 * ((car[key] - lo) / (hi - lo)); };
    const bar = (label, key) => el('div.stat', el('span', label), el('div', el('i', { style: { width: `${range(key) * 100}%` } })));
    const step = by => save({ car: CARS[(i + by + CARS.length) % CARS.length].id });
    return el('section.garage', this.head('Garage'), el('div.window'),
      el('div.card.sheet',
        el('div.spin', el('button.arrow', { type: 'button', 'aria-label': 'Previous car', 'data-key': 'prev', onclick: () => { this.game.sound.click(); step(-1); } }, '‹'), el('div', el('h3', car.name), el('p', car.text)), el('button.arrow', { type: 'button', 'aria-label': 'Next car', 'data-key': 'next', onclick: () => { this.game.sound.click(); step(1); } }, '›')),
        el('div.stats', bar('Top speed', 'top'), bar('Acceleration', 'accel'), bar('Steering', 'turn'), bar('Grip', 'grip'), bar('Weight', 'weight'), bar('Off-road', 'rough')),
        el('div.colours', { role: 'group', 'aria-label': 'Colour' }, COLOURS.map(c => el(`button${c.id === settings.colour ? '.on' : ''}`, { type: 'button', 'aria-label': c.name, 'aria-pressed': String(c.id === settings.colour), title: c.name, 'data-key': `c-${c.id}`, style: { background: hexOf(c) }, onclick: () => { this.game.sound.click(); save({ colour: c.id }); } }))),
        this.nameField(),
        this.button(lobby ? 'Back to the lobby' : 'Done', () => { this.game.profileChanged(); this.back(); }, 'main')));
  }
  nameField() {
    return el('label.name', el('span', 'Your name'), el('input', { type: 'text', value: settings.name, maxlength: 12, placeholder: 'Shown to friends', autocomplete: 'off', spellcheck: false, 'data-key': 'name',
      oninput: e => { settings.name = cleanName(e.target.value); saveSettings(); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } }));
  }

  // ---- friends

  friends({ error, code = '' } = {}) {
    const join = () => { const c = cleanCode(input.value); if (c.length === 4) this.game.joinRoom(c); else { input.focus(); hint.textContent = 'The code is four letters.'; } };
    const input = el('input.code', { type: 'text', value: code, maxlength: 4, placeholder: 'ABCD', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, 'aria-label': 'Room code', onkeydown: e => { if (e.key === 'Enter') join(); } });
    const hint = el('p.hint', 'Ask whoever is hosting for the four letters, or just scan their QR code with your camera.');
    // Arriving from someone's QR code: just ask who you are.
    if (code && !error) return el('section.card', this.head('Join the race'), el('p.hint', `You have been invited to room ${code}. What should your friends call you?`), this.nameField(), this.button('Join', () => this.game.joinRoom(code), 'main'));
    return el('section.card', this.head('Race friends'), error && el('p.error', { role: 'alert' }, error), this.nameField(),
      el('div.choice', el('h3', 'Host a race'), el('p.hint', 'You get a QR code. Up to eight of you can race, each on your own phone.'), this.button('Host', () => this.game.hostRoom(), 'main')),
      el('div.choice', el('h3', 'Join a race'), hint, el('div.row', input, this.button('Join', join, 'second'))));
  }

  waiting({ text }) { return el('section.card.small', el('div.spinner'), el('p.centre', text), this.button('Cancel', () => this.game.cancelWait())); }

  // What is about to be raced, in a few words.
  raceLine(s) {
    const cup = s.mode === 'cup', track = trackById(s.track);
    return el('div.next', el('img', { src: thumb(cup ? CUPS[s.cup].tracks[0] : track.id), alt: '', width: 320, height: 200 }),
      el('div', el('small', MODES[s.mode].name), el('b', cup ? CUPS[s.cup].name : track.name), el('span', s.mode === 'breakaway' ? `First to ${s.target} points` : `${s.laps} lap${s.laps > 1 ? 's' : ''}${cup ? ' each' : ''}`, ` · ${SPEEDS[s.speed].name}`)));
  }

  // One place on the grid per phone. Places fill up as people arrive.
  grid(room) {
    const spaces = Array.from({ length: MAX_CARS }, (_, i) => room.players[i]);
    return el('ol.grid', { 'aria-label': 'Who is here' }, spaces.map((p, i) => {
      if (!p) return el('li.empty', el('b', i + 1), el('span', i === room.players.length ? 'Waiting…' : ''));
      const state = p.id === 'host' ? 'Host' : p.ready ? 'Ready' : 'Choosing';
      const fresh = this.game.arrived === p.id; if (fresh) this.game.arrived = null;
      return el(`li${p.ready ? '.ready' : ''}${fresh ? '.new' : ''}`, { style: { '--paint': hexOf(colourById(p.colour)) } }, el('i'), el('span', el('b', p.name, p.id === room.me ? ' (you)' : ''), el('small', carById(p.car).name, p.via === 'relay' ? ' · via internet' : '')), p.wins > 0 && el('em', { title: 'Wins so far' }, `🏆${p.wins}`), el('strong', state));
    }));
  }

  lobby() {
    const room = this.game.room;
    if (!room) return el('section.card');
    const url = this.game.roomLink(), s = room.settings, me = room.players.find(p => p.id === room.me), n = room.players.length;
    const car = this.button(el('span.carbtn', this.swatch(settings), carById(settings.car).name), () => this.show('garage', { lobby: true }));
    const invite = el('div.invite', this.qr(url), el('div', el('small', 'Room code'), el('b.roomcode', room.code), el('p.hint', 'Point a phone camera at the square to join.'), this.button('Send a link', () => this.game.share(url), 'slim')));
    const here = el('h3.here', `In the lobby: ${n} of ${MAX_CARS}`);
    if (room.isHost) {
      const alone = n === 1 && s.bots === 0;
      const start = this.button(alone ? 'Waiting…' : 'Start', () => this.game.startRoomRace(), 'main', { disabled: alone });
      return el('section.card.wide', this.head('Lobby', this.gear()), invite, here, this.grid(room),
        el('div.plan', this.raceLine(s), this.button('Change race', () => this.show('raceSettings'), 'second.slim')), el('footer', car, start));
    }
    return el('section.card.wide', this.head('Lobby', this.gear()), s && this.raceLine(s), here, this.grid(room),
      el('p.hint.centre', room.racing ? 'They are mid-race. You will be in the next one.' : me?.ready ? 'Waiting for the host to start…' : 'Pick a car, then tap Ready.'),
      el('details', el('summary', 'Invite someone else'), invite), el('footer', car, this.button(me?.ready ? 'Not ready' : 'Ready', () => this.game.toggleReady(), me?.ready ? '' : 'main')));
  }

  raceSettings() {
    const { room } = this.game;
    if (!room?.isHost) return el('section.card');
    return el('section.card.wide', this.head('Race settings'), this.raceChoices(room.settings, () => { saveSettings(); room.setSettings(room.settings); this.draw(); }, { solo: false, people: room.players.length }),
      el('footer', this.button('Back to the lobby', () => this.back(), 'main')));
  }

  qr(text) {
    const code = qrcode(0, 'M'); code.addData(text); code.make();
    const n = code.getModuleCount(); let path = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) path += `M${x + 3} ${y + 3}h1v1h-1z`;
    const box = el('button.qr', { type: 'button', 'aria-label': 'QR code to join. Tap to make it bigger', onclick: () => box.classList.toggle('huge') });
    box.innerHTML = `<svg viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path fill="#1a1016" d="${path}"/></svg>`;
    return box;
  }

  // ---- after a race

  results({ setup, rows, cup, host, trial }) {
    const champion = cup?.final && rows.reduce((a, b) => (b.total > a.total ? b : a));
    const mine = rows.find(r => r.me), breakaway = setup.mode === 'breakaway';
    const title = trial ? (trial.record ? 'New best lap!' : 'Time trial') : cup?.final ? `${CUPS[setup.cup.id].name}` : mine ? `${placeName(mine.place)} place` : 'Results';
    const table = el('table.results', el('thead', el('tr', el('th', '#'), el('th', 'Driver'), breakaway ? el('th', 'Points') : [el('th', 'Time'), el('th.lapcol', 'Best lap')], cup && el('th', 'Cup'))),
      el('tbody', (cup?.final ? [...rows].sort((a, b) => b.total - a.total) : rows).map((r, i) => el(`tr${r.me ? '.me' : ''}`, el('td', i + 1), el('td', el('span.driver', this.swatch(r), el('span', r.name))), breakaway ? el('td', r.score) : [el('td', r.time === null ? 'Not finished' : clock(r.time)), el('td.lapcol', clock(r.best))], cup && el('td', cup.final ? r.total : `+${r.gain} = ${r.total}`)))));
    const again = [];
    if (host) again.push(cup && !cup.final ? this.button(`Next: ${cup.next}`, () => this.game.nextRace(), 'main') : this.button(trial ? 'Go again' : 'Race again', () => this.game.rematch(), 'main'));
    else again.push(el('p.hint.centre', 'Waiting for the host…'));
    again.unshift(this.button(this.game.room ? 'Lobby' : 'Menu', () => this.game.quitRace()));
    return el('section.card.wide.done', el('h2.title', title), cup?.final && el('p.centre', champion.me ? 'You win the cup!' : `${champion.name} wins the cup`),
      trial && el('p.centre', trial.record ? `${clock(trial.best)} – your ghost will now drive that lap.` : `Best lap ${clock(trial.best)}. The one to beat is ${clock(trial.target)}.`),
      mine?.rank > 0 && !trial && el('p.centre.good', `That is number ${mine.rank} on the scoreboard for ${setup.laps} lap${setup.laps > 1 ? 's' : ''} here.`), table, el('footer', again));
  }

  paused({ online, by }) {
    return el('section.card.small', el('h2.title', 'Paused'), online && el('p.centre', `${by} paused the race for everyone.`),
      this.button(online ? 'Carry on, everyone' : 'Carry on', () => this.game.resume(), 'main'), this.button('Put me back on the road', () => this.game.resume(true)),
      !online && this.button('Start again', () => this.game.rematch()), this.button('Settings', () => this.show('options')),
      this.button(this.game.view === 'chase' ? 'Watch from above' : 'Follow my car', () => { this.game.switchView(); this.draw(); }), this.button('Leave the race', () => this.game.quitRace(true)));
  }

  // ---- scoreboard, help and settings

  scores({ track = settings.setup.track, list = 'lap', speed = settings.setup.speed } = {}) {
    const go = patch => { this.data = { track, list, speed, ...patch }; this.draw(); }, times = bestTimes(track, listFor(speed, list));
    return el('section.card.wide', this.head('Scoreboard'),
      el('label.name', el('span', 'Track'), el('select', { 'data-key': 'scoretrack', onchange: e => go({ track: e.target.value }) }, Object.entries(ROOMS).map(([id, r]) => el('optgroup', { label: r.name }, TRACKS.filter(t => t.room === id).map(t => el('option', { value: t.id, selected: t.id === track }, t.name)))))),
      this.pick('Speed', Object.entries(SPEEDS).map(([id, v]) => [id, v.name]), speed, v => go({ speed: v })),
      this.pick('Best', LISTS.map(l => [l, l === 'lap' ? 'Single lap' : `${l} lap${l > 1 ? 's' : ''}`]), list, v => go({ list: v })),
      times.length ? el('ol.times', times.map((t, i) => el('li', el('b', i + 1), this.swatch(t), el('span', t.name, el('small', carById(t.car).name)), el('strong', clock(t.time))))) : el('p.empty', 'No times here yet. Set the first one.'),
      el('p.hint', 'Kept on this phone. When you race friends your scoreboards are combined, so you all see the same best times.'));
  }

  help() {
    const touch = document.body.classList.contains('touching');
    return el('section.card', this.head('How to play'),
      el('ul.help', touch ? [el('li', el('b', 'Steer'), ' by sliding your thumb left and right. It works anywhere on that side of the screen, not just on the pad.'), el('li', settings.auto ? 'Your car goes by itself. Pull the ' : 'Push the ', el('b', 'slider'), settings.auto ? ' back to brake, and keep holding it back to reverse.' : ' up to go. Pull it back to brake, and keep holding it back to reverse.'), el('li', 'Tap the ', el('b', 'round button'), ' to use a pick-up.')]
        : [el('li', el('b', 'Arrow keys or WASD'), ' to drive. ', el('b', 'Space'), ' uses a pick-up.'), el('li', el('b', 'R'), ' puts you back on the road, ', el('b', 'C'), ' changes the view, ', el('b', 'Esc'), ' pauses.'), el('li', 'An Xbox controller works too: triggers to go and brake, X for pick-ups.')],
        el('li', 'Tuck in close behind another car for a little extra speed.'), el('li', 'Drive over the orange arrows for a boost, and always hit jumps at full speed.'), el('li', 'Spills: runny ones are slippery, thick ones are slow.')),
      el('h3', 'Pick-ups'), el('ul.items', Object.entries(ITEMS).map(([id, it]) => { const icon = el('i'); icon.innerHTML = ICONS[id]; return el('li', icon, el('span', el('b', it.name), it.text)); })),
      el('h3', 'Games'), el('ul.help', Object.values(MODES).map(m => el('li', el('b', m.name), ` – ${m.text}`))));
  }

  options() {
    const save = patch => { Object.assign(settings, patch); saveSettings(); this.game.settingsChanged(); this.draw(); };
    const slide = (label, key) => el('label.slide', el('span', label), el('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(settings[key]), oninput: e => { settings[key] = Number(e.target.value); saveSettings(); this.game.settingsChanged(); } }));
    return el('section.card', this.head('Settings'), slide('Sounds', 'sound'), slide('Music', 'music'),
      this.pick('Accelerate', [[false, 'With the slider'], [true, 'By itself']], settings.auto, auto => save({ auto })),
      this.pick('Steering thumb', [[false, 'Left'], [true, 'Right']], settings.lefty, lefty => save({ lefty })),
      this.pick('Graphics', [['auto', 'Automatic'], ['best', 'Best'], ['fast', 'Fastest']], settings.graphics, graphics => save({ graphics })),
      this.pick('Buzz on bumps', [[true, 'On'], [false, 'Off']], settings.buzz, buzz => save({ buzz })),
      this.sure ? el('div.pair', this.button('Yes, clear every time', () => { clearBoard(); this.sure = false; this.draw(); }, 'second'), this.button('Keep them', () => { this.sure = false; this.draw(); })) : this.button('Clear the scoreboard', () => { this.sure = true; this.draw(); }));
  }
}
