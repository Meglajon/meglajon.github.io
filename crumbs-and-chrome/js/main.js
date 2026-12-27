// Ties everything together: the picture, the sound, the menus, and the race being run.
import { STEP, COUNTDOWN, CUP_POINTS, MAX_CARS } from './config.js';
import { CARS, COLOURS, BOT_NAMES } from './data/cars.js';
import { CUPS, trackById } from './data/tracks/index.js';
import { Track } from './engine/track.js';
import { Race } from './engine/race.js';
import { clamp, lerp, angleGap } from './engine/maths.js';
import { Stage } from './render/stage.js';
import { Sound } from './audio/sound.js';
import { Music } from './audio/music.js';
import { Controls } from './ui/controls.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { HostRoom, GuestRoom, cleanCode } from './net/room.js';
import { settings, saveSettings, recordTime, listFor, shareBoard, blendBoard, loadGhost, saveGhost } from './store.js';

const SEND_EVERY = 30;                    // milliseconds between telling other phones where our cars are
// The address may carry connection settings used for testing (see net/room.js).
const keepTestSettings = () => { const all = new URLSearchParams(location.search), kept = new URLSearchParams(); for (const k of ['peer', 'relay', 'via']) if (all.has(k)) kept.set(k, all.get(k)); return kept.size ? `?${kept}` : ''; };
const RESTART = 3;                        // seconds of countdown after a shared pause
const NO_HANDS = { steer: 0, go: 0, brake: 0 };
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Game {
  constructor() {
    this.stage = new Stage(document.getElementById('view'));
    this.stage.setGraphics(settings.graphics);
    this.sound = new Sound(); this.sound.setLevels(settings); this.music = new Music(this.sound);
    this.controls = new Controls(settings, { pause: () => this.pause(), view: () => this.switchView() });
    this.hud = new Hud(this.controls, () => this.pause());
    this.screens = new Screens(this);
    document.body.append(this.hud.root, this.screens.root);
    this.tracks = new Map(); this.race = null; this.room = null; this.playing = false; this.holding = false;
    this.stage.onKnock = (thing, car) => { if (this.playing) this.sound.react({ type: 'knock' }, this.near(car), false); };
    this.listen();
    this.music.play('menu');
    const code = cleanCode(new URLSearchParams(location.search).get('join'));
    this.preview(settings.setup.track);
    this.screens.show('home');
    if (code.length === 4) { this.screens.show('friends', { code }); if (settings.name) this.joinRoom(code); }
    this.last = performance.now(); this.spare = 0;
    requestAnimationFrame(t => this.frame(t));
  }

  listen() {
    const wake = e => { this.sound.wake(); if (e.pointerType) document.body.classList.toggle('touching', e.pointerType !== 'mouse'); };
    addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    document.body.classList.toggle('touching', matchMedia('(pointer: coarse)').matches);
    addEventListener('resize', () => this.stage.resize(this.stage.limit));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.sound.ctx?.suspend(); if (this.playing && (!this.room || this.room.isHost)) this.pause(); }
      else { this.sound.ctx?.resume(); this.last = performance.now(); this.stayAwake(); this.room?.comeBack?.(); }
    });
    // Two fingers on the controls must not zoom the page.
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());
  }

  settingsChanged() { this.sound.setLevels(settings); this.controls.dress(); if (this.stage.choice !== settings.graphics) this.stage.setGraphics(settings.graphics); }
// Every race starts with the camera following your car. Looking from above lasts until the race ends.
  setView(view) { this.view = view; this.stage.camera.view = view; this.stage.camera.cut(); }
  switchView() { this.setView(this.view === 'chase' ? 'above' : 'chase'); }
  track(id) { if (!this.tracks.has(id)) this.tracks.set(id, new Track(trackById(id))); return this.tracks.get(id); }
  get me() { return this.race?.player; }
  get myName() { return settings.name || 'You'; }
  get roomName() { return settings.name || (this.room?.isHost ? 'Host' : 'Racer'); }

  // ---- behind the menus: bots having a race of their own

  preview(id) {
    if (this.playing) return;
    const track = this.track(id);
    this.stage.setTrack(track);
    this.demo = new Race({ track, entries: this.botEntries(5, [], 0), laps: 999, level: 'lively', speed: 'steady', items: true });
    this.stage.setCars(this.demo, false);
  }
  botEntries(count, taken, firstId) {
    const colours = shuffle(COLOURS.map(c => c.id).filter(c => !taken.includes(c))), names = shuffle(BOT_NAMES), cars = shuffle(CARS);
    return Array.from({ length: count }, (_, i) => ({ id: firstId + i, name: names[i], car: cars[i % cars.length].id, colour: colours[i % colours.length], owner: 'bot' }));
  }

  // ---- starting races

  // `people` is a list of { id, name, car, colour }. Everything a phone needs to run the race.
  makeSetup(choice, people, cup = null) {
    const trial = choice.mode === 'trial', isCup = choice.mode === 'cup';
    const track = isCup ? CUPS[choice.cup].tracks[cup?.index || 0] : choice.track;
    let entries = people.map(p => ({ name: p.name, car: p.car, colour: p.colour, owner: p.id }));
    if (cup?.entries) entries = [...entries, ...cup.entries.filter(e => e.owner === 'bot')].slice(0, MAX_CARS);   // same rivals all cup
    else if (!trial) entries.push(...this.botEntries(Math.min(choice.bots, MAX_CARS - people.length), people.map(p => p.colour), people.length));
    entries.forEach((e, i) => { e.id = i; });
    return { mode: isCup ? 'race' : choice.mode, track, laps: choice.laps, target: choice.target, items: choice.items, level: choice.level, speed: choice.speed, seed: Math.floor(Math.random() * 1e9), entries,
      cup: isCup ? { id: choice.cup, index: cup?.index || 0, count: CUPS[choice.cup].tracks.length, points: cup?.points || {} } : null };
  }

  startSolo() {
    this.fullscreen();
    this.choice = { ...settings.setup };
    this.begin(this.makeSetup(this.choice, [{ id: 'me', name: this.myName, car: settings.car, colour: settings.colour }]));
  }

  begin(setup) {
    this.setup = setup; this.demo = null; this.saved = false; this.sentAt = 0; this.spare = 0;
    const track = this.track(setup.track);
    this.stage.setTrack(track);
    const race = this.race = new Race({ ...setup, track, me: this.room ? this.room.me : 'me', host: !this.room || this.room.isHost });
    this.stage.setCars(race, true);
    this.startGhost(setup, race);
    this.playing = true; this.holding = false; this.goAt = null; this.paused = null; this.resuming = null; this.setView('chase');
    this.screens.hide(); this.hud.start(race); this.controls.start(); this.music.play(track.def.tune); this.stayAwake();
  }

  startGhost(setup, race) {
    this.path = []; this.ghostAt = 0; this.ghost = setup.mode === 'trial' ? loadGhost(listFor(setup.speed, setup.track)) : null;
    race.ghostTime = this.ghost?.time || null;
    this.stage.setGhost(this.ghost?.car);
  }

  rematch() {
    if (this.room) { this.startRoomRace(); return; }
    this.startSolo();
  }
  nextRace() {
    const { cup, entries } = this.setup, next = { index: cup.index + 1, points: this.cupPoints, entries };
    if (this.room) { this.launch(this.makeSetup(this.room.settings, this.roomPeople(), next)); return; }
    this.begin(this.makeSetup(this.choice, [{ id: 'me', name: this.myName, car: settings.car, colour: settings.colour }], next));
  }

  // On your own, pausing just stops the clock. With friends, the host stops it for everybody;
  // anyone can pause, and anyone can carry on again.
  pause() {
    if (!this.playing || this.screens.name || this.race.over) return;
    if (this.room) { if (Number.isFinite(this.goAt)) this.askPause(this.roomName, true); return; }
    this.holding = true; this.freeze({ online: false });
  }
  resume(reset) {
    this.resetWhenReady = Boolean(reset);
    if (this.room) { this.askPause(this.roomName, false); return; }
    this.holding = false; this.unfreeze();
  }
  freeze(data) { this.controls.stop(); this.sound.drive(null, false); this.screens.show('paused', data, { keep: false }); }
  unfreeze() { this.screens.hide(); this.controls.start(); this.controls.wantReset = this.resetWhenReady; this.resetWhenReady = false; this.last = performance.now(); }

  askPause(who, on) {
    const { room, race } = this;
    if (!room.isHost) { room.send({ t: 'pause', on }); return; }
    if (!this.playing || !Number.isFinite(this.goAt) || race.over || on === Boolean(this.paused)) return;
    if (on) { this.stoppedAt = race.time; this.setState({ ...this.raceState(), by: who }); }
    else this.setState({ ...this.raceState(), by: null, at: room.hostNow() + RESTART * 1000 - this.stoppedAt * 1000 });
    room.send({ t: 'state', s: this.raceState() });
  }
  raceState() { return this.playing && this.setup && Number.isFinite(this.goAt) ? { n: this.setup.seed, at: this.goAt, by: this.paused } : null; }

  // The one place where a shared race starts, stops and starts again, the same on every phone.
  setState({ n, at, by }) {
    if (!this.playing || !this.setup || n !== this.setup.seed) return;
    if (this.goAt === Infinity) this.hud.say('', 0);
    this.goAt = at;
    if (by && !this.paused) { this.paused = by; this.resuming = null; if (!this.race.over) this.freeze({ online: true, by: by === this.roomName ? 'You' : by }); }
    else if (!by && this.paused) { this.paused = null; this.resuming = RESTART + 1; if (!this.race.over) this.unfreeze(); }
  }

  quitRace(early) {
    const { room } = this;
    if (room && early && !room.isHost) { this.leaveRoom(); this.toMenu(); return; }
    if (room?.isHost) { room.racing = false; room.send({ t: 'tolobby' }); room.tellLobby(); }
    this.toMenu();
  }
  toMenu() {
    this.playing = false; this.race = null; this.holding = false; this.paused = null; this.controls.stop(); this.hud.stop(); this.stage.clearCars(); this.sound.drive(null, false);
    this.music.play('menu'); this.preview(this.setup?.track || settings.setup.track);
    this.screens.trail = [['home']];
    if (this.room) this.screens.show('lobby', null, { keep: false }); else this.screens.show('home', null, { keep: false });
  }

  // ---- rooms

  roomEvents() {
    return {
      shareBoard, board: b => blendBoard(b),
      lobby: () => { if (['lobby', 'raceSettings'].includes(this.screens.name)) this.screens.draw(); },
      joined: p => { this.sound.notes([660, 880, 1100], 0.08, { gain: 0.2 }); this.arrived = p.id; if (this.screens.name !== 'lobby') this.toast(`${p.name} has joined`); },
      raceState: () => this.raceState(), askPause: (who, on) => this.askPause(who, on), state: state => this.setState(state),
      trying: () => { this.waitText = 'Trying another way in…'; if (this.screens.name === 'waiting') { this.screens.data.text = this.waitText; this.screens.draw(); } },
      left: player => { if (this.race) { const car = this.race.cars.find(c => c.owner === player.id); if (car && this.playing) this.hud.say(`${car.name} left – a computer driver has taken over`, 2.5); this.race.handOver(player.id); } this.checkLoaded(); },
      loaded: () => this.checkLoaded(),
      ownsCar: (owner, id) => this.race?.cars.some(c => c.id === id && c.owner === owner),
      events: (list, run) => { if (this.race?.run === run) for (const e of list) this.race.hear(e); },
      cars: (list, from) => { if (!this.race) return; for (const c of list) if (!from || this.race.cars.some(x => x.id === c?.[0] && x.owner === from)) { const car = this.race.unpack(c); if (car) car.raw = c; } },
      setup: setup => { this.begin(setup); this.goAt = Infinity; this.hud.say('Waiting for everyone…', 20); requestAnimationFrame(() => requestAnimationFrame(() => this.room?.send({ t: 'loaded', n: setup.seed }))); },
      toLobby: () => { this.toMenu(); this.room.setMe({ ...settings, name: this.roomName }, false); },
      lost: why => { const { code } = this.room || {}; this.room = null; if (this.playing) this.toMenu(); this.screens.show('friends', why === 'host' ? { error: 'The host has closed the room.' } : { error: 'Lost touch with the host. If they are still going, tap Join to get back in.', code }); },
    };
  }

  async hostRoom() {
    this.screens.show('waiting', { text: 'Opening a room…' }); this.wait = {}; const wait = this.wait;
    const choice = settings.setup; if (choice.mode === 'trial') choice.mode = 'race';
    try {
      const room = await HostRoom.open({ ...settings, name: settings.name || 'Host' }, choice, this.roomEvents());
      if (this.wait !== wait) { room.leave(); return; }
      this.room = room; this.screens.trail = [['home']]; this.screens.show('lobby', null, { keep: false }); this.stayAwake();
    } catch { if (this.wait === wait) this.screens.show('friends', { error: 'Could not open a room. Check you are online and try again.' }, { keep: false }); }
  }

  async joinRoom(code) {
    this.screens.show('waiting', { text: `Looking for room ${code}…` }); this.wait = {}; const wait = this.wait;
    try {
      const room = await GuestRoom.join(code, { ...settings, name: settings.name || 'Racer' }, this.roomEvents());
      if (this.wait !== wait) { room.leave(); return; }
      this.room = room; this.screens.trail = [['home']]; this.screens.show('lobby', null, { keep: false }); this.stayAwake();
      history.replaceState(history.state, '', location.pathname + keepTestSettings());
    } catch (error) {
      if (this.wait !== wait) return;
      const why = { full: 'That room is full.', version: 'You have different versions of the game. Refresh the page on both phones.' }[error.message]
        || (error.message === 'nobody' ? `Could not find room ${code}. Check the letters, and that the host has the game open on their screen, then try again.` : 'Could not get through. Check this phone is online, then try again.');
      this.screens.show('friends', { error: why, code }, { keep: false });
    }
  }
  cancelWait() { this.wait = null; this.screens.show('friends', {}, { keep: false }); }
  leaveRoom() { this.room?.leave(); this.room = null; }
  roomLink() { const u = new URL(location.href); u.search = keepTestSettings(); u.hash = ''; u.searchParams.set('join', this.room.code); return u.href; }
  async share(url) {
    const text = `Race me at Crumbs & Chrome. Room ${this.room.code}`;
    try { if (navigator.share) await navigator.share({ title: 'Crumbs & Chrome', text, url }); else { await navigator.clipboard.writeText(url); this.toast('Link copied'); } } catch { /* they changed their mind */ }
  }
  toast(text) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.append(t); setTimeout(() => t.remove(), 1800); }
  profileChanged() { if (this.room) { const me = { ...settings, name: this.roomName }; this.room.isHost ? this.room.setMe(me) : this.room.setMe(me, this.iAmReady()); } }
  iAmReady() { return Boolean(this.room?.players.find(p => p.id === this.room.me)?.ready); }
  toggleReady() { this.fullscreen(); this.room.setMe({ ...settings, name: settings.name || 'Racer' }, !this.iAmReady()); }

  roomPeople() { return this.room.players.map(({ id, name, car, colour }) => ({ id, name, car, colour })); }
  startRoomRace() { this.fullscreen(); this.launch(this.makeSetup(this.room.settings, this.roomPeople())); }
  // Everyone builds the track first; the countdown starts when the slowest phone is ready.
  launch(setup) {
    const { room } = this;
    room.racing = true; room.send({ t: 'setup', setup }); room.tellLobby();
    this.begin(setup); this.goAt = Infinity; this.waitFor = setup.seed; this.hud.say('Waiting for everyone…', 20);
    clearTimeout(this.patience); this.patience = setTimeout(() => this.sendGo(), 12000);
    this.checkLoaded();
  }
  checkLoaded() { if (this.waitFor && this.room?.isHost && this.room.players.every(p => p.id === 'host' || p.loaded === this.waitFor || !this.setup.entries.some(e => e.owner === p.id))) this.sendGo(); }
  sendGo() {
    if (!this.waitFor || !this.room) return;
    clearTimeout(this.patience); this.waitFor = null;
    this.goAt = this.room.hostNow() + COUNTDOWN * 1000 + 350; this.room.send({ t: 'state', s: this.raceState() }); this.hud.say('', 0);
  }

  // ---- running

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const dt = clamp((now - this.last) / 1000, 0, 0.25); this.last = now;
    if (!dt) return;
    this.stage.keepUp(dt);
    if (this.playing && this.race) this.runRace(dt); else this.runMenu(dt);
  }

  runMenu(dt) {
    if (this.screens.name === 'garage') { this.stage.drawGarage(settings.car, settings.colour, dt); return; }
    if (this.demo) { this.spare = Math.min(this.spare + dt, 0.1); while (this.spare >= STEP) { this.demo.step(); this.demo.events.length = this.demo.outbox.length = 0; this.spare -= STEP; } }
    this.stage.drawTour(this.demo, this.spare / STEP, dt);
  }

  runRace(dt) {
    const { race } = this;
    let mix = 1;
    if (this.goAt === null) {                                     // on our own: just let time pass
      if (!this.holding) { this.spare = Math.min(this.spare + dt, 0.12); while (this.spare >= STEP) { this.advance(); this.spare -= STEP; } }
      mix = this.spare / STEP;
    } else if (this.goAt !== Infinity && !this.paused) {          // with friends: keep to the host's clock
      const target = (this.room.hostNow(this.last) - this.goAt) / 1000;      // the screen's own clock, so every frame is evenly spaced
      if (this.resuming) this.countBackIn(race.time - target);
      if (target - race.time > 0.6) race.time = target - 0.1;     // this phone was asleep; skip ahead
      for (let n = 0; n < 12 && race.time + STEP <= target; n++) this.advance();
      mix = clamp((target - race.time) / STEP, 0, 1);
      this.exchange();
    }
    const focus = this.focus();
    this.showGhost(mix);
    const still = this.holding || Boolean(this.paused);
    this.stage.drawRace(race, still ? 1 : mix, dt, focus);
    this.hud.update(this.me, focus);
    this.sound.drive(this.me || focus, !still && !race.over);
    if (race.over && !this.saved) this.finishRace();
  }

  // 3, 2, 1 after a shared pause, so nobody is caught out.
  countBackIn(left) {
    const n = Math.max(0, Math.ceil(left - 0.05));
    if (n >= this.resuming) return;
    this.resuming = n; this.hud.shout(n || 'Go!', n ? '' : 'go'); this.sound.react({ type: 'count', n }, 1, true);
  }

  advance() {
    const { race, me } = this;
    race.step(this.controls.active ? this.controls.read() : NO_HANDS);
    if (race.mode === 'trial') this.recordGhost();
    const events = race.events; race.events = [];
    for (const e of events) {
      this.stage.react(e, race, me); this.hud.react(e, race, me);
      const car = race.cars.find(c => c.id === e.car);
      this.sound.react(e, car ? this.near(car) : 1, car === me);
      if (settings.buzz && car === me && document.body.classList.contains('touching')) { if (e.type === 'bump' && e.hard > 7) navigator.vibrate?.(18); if (e.type === 'hit' || e.type === 'fall') navigator.vibrate?.(60); }
      if (e.type === 'lap' && car === me && race.laps > 1) this.music.hurry(e.lap === race.laps - 1);
      if (e.type === 'lap' && car === me && race.mode === 'trial') this.lapDone(e);
    }
  }

  near(car) { const f = this.focus(); return !f || car === f ? 1 : clamp(1 - Math.hypot(car.x - f.x, car.z - f.z) / 38, 0, 1) * 0.6; }
  focus() {
    const { race, me } = this;
    if (me && !me.out) return me;
    return race.order?.find(c => !c.out) || race.cars[0];         // knocked out: watch the leader
  }

  exchange() {
    const { room, race } = this, now = performance.now();
    if (race.outbox.length) { room.sendEvents(race.outbox, race.run); race.outbox = []; }
    if (now - this.sentAt < SEND_EVERY) return;
    this.sentAt = now;
    if (room.isHost) room.sendCars(race.cars.map(c => (race.mine(c) ? race.pack(c) : c.raw)).filter(Boolean));
    else if (this.me) room.sendCars([race.pack(this.me)]);
  }

  // ---- time trial ghost

  recordGhost() {
    const { me, race } = this;
    if (race.time < 0) return;
    const t = race.time - me.lapStart, last = this.path[this.path.length - 1];
    if (!last || t - last[0] >= 1 / 15) this.path.push([t, me.x, me.y, me.z, me.heading].map(v => Math.round(v * 100) / 100));
  }
  lapDone(event) {
    if (!this.ghost || event.time < this.ghost.time) {
      this.ghost = { time: event.time, car: settings.car, path: this.path }; saveGhost(listFor(this.setup.speed, this.setup.track), this.ghost);
      this.stage.setGhost(settings.car); this.newRecord = true;
    }
    this.path = []; this.ghostAt = 0;
  }
  showGhost(mix) {
    const { race, ghost, me } = this;
    if (!ghost || race.mode !== 'trial' || race.time < 0 || !ghost.path.length) { this.stage.moveGhost(null); return; }
    const t = race.time - me.lapStart - (1 - mix) * STEP, { path } = ghost;
    if (t < (path[this.ghostAt]?.[0] ?? 0)) this.ghostAt = 0;
    while (this.ghostAt < path.length - 1 && path[this.ghostAt + 1][0] <= t) this.ghostAt++;
    const a = path[this.ghostAt], b = path[Math.min(path.length - 1, this.ghostAt + 1)], u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    this.stage.moveGhost(t > ghost.time ? null : [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u), a[4] + angleGap(a[4], b[4]) * u]);
  }

  // ---- the end

  finishRace() {
    this.saved = true;
    const { race, setup, room } = this, trial = setup.mode === 'trial', breakaway = setup.mode === 'breakaway';
    const rows = race.over.map((r, i) => {
      const car = race.cars.find(c => c.id === r.id), person = setup.entries.find(e => e.id === r.id), me = car.owner === race.me;
      const row = { id: r.id, place: i + 1, name: person.name, colour: car.colour, car: car.car, time: r.time ?? null, best: r.best || car.bestLap || null, score: r.score, me, bot: person.owner === 'bot', rank: 0 };
      if (!row.bot && !breakaway) {
        const entry = { ...row, name: me ? settings.name || 'No name' : row.name };
        if (row.best) recordTime(setup.track, listFor(setup.speed, 'lap'), { ...entry, time: row.best });
        if (row.time && !r.guessed) row.rank = recordTime(setup.track, listFor(setup.speed, setup.laps), entry);
      }
      return row;
    });
    let cup = null;
    if (setup.cup) {
      const points = this.cupPoints = {};
      rows.forEach((r, i) => { r.gain = CUP_POINTS[i] || 0; const who = r.bot ? `bot ${r.name}` : setup.entries.find(e => e.id === r.id).owner; r.total = (setup.cup.points[who] || 0) + r.gain; points[who] = r.total; });
      const final = setup.cup.index + 1 >= setup.cup.count;
      cup = { final, next: final ? null : trackById(CUPS[setup.cup.id].tracks[setup.cup.index + 1]).name };
    }
    if (room?.isHost && (!setup.cup || cup.final)) {
      const best = setup.cup ? rows.reduce((a, b) => (b.total > a.total ? b : a)) : rows[0], winner = setup.entries.find(e => e.id === best.id).owner, p = room.players.find(x => x.id === winner);
      if (p) p.wins++;
    }
    const trialInfo = trial ? { record: Boolean(this.newRecord), best: rows[0].best, target: this.ghost?.time } : null;
    this.newRecord = false;
    this.controls.stop(); this.hud.stop();
    this.screens.show('results', { setup, rows, cup, trial: trialInfo, host: !room || room.isHost }, { keep: false });
  }

  // ---- the phone itself

  fullscreen() { if (document.body.classList.contains('touching') && !document.fullscreenElement && window.self === window.top) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }
  async stayAwake() { try { if (this.playing || this.room) this.lock = await navigator.wakeLock?.request('screen'); } catch { /* low battery: the screen may dim */ } }
}

try { window.crumbs = new Game(); document.body.classList.add('ready'); } catch (error) {
  console.error(error);
  document.getElementById('sorry').hidden = false;
}
