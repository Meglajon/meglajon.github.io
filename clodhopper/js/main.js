// Ties the game together: menu, riding, editing and sharing.
import { Track, readLayout } from './track.js';
import { Bike, BIKES, REACH, DT } from './bike.js';
import { drawWorld, drawBike, profile } from './draw.js';
import { readInput } from './controls.js';
import { startSound, engineNote, thump, crunch, chime, ding, whoosh, cheer, setSound, setVoice } from './sound.js';
import { Editor } from './editor.js';
import { cleanTrack, unpackTrack, trackLink, githubLink, sharedTracks, packRide, unpackRide } from './share.js';
import * as store from './store.js';
import { TRACKS } from '../data/tracks.js';

const $ = id => document.getElementById(id);
const canvas = $('stage'), c = canvas.getContext('2d'), body = document.body;
const COLOURS = ['#f2452f', '#e4f222', '#2fb6d8', '#ff8a1f', '#f4f4f4', '#ee5aa8'];
const clock = t => (t >= 60 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}` : t.toFixed(2));
let colour = COLOURS.includes(store.setting('colour')) ? store.setting('colour') : COLOURS[0];
let kind = Object.hasOwn(BIKES, store.setting('bike')) ? store.setting('bike') : 'badger';
let pace = {}, ride = null, tab = 'game', shared = null, w = 0, h = 0;

function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) node[k] = v; else if (k === 'class') node.className = v; else node.setAttribute(k, v);
  node.append(...kids.filter(k => k !== null && k !== undefined)); return node;
}
function sheet(...kids) { $('sheet-body').replaceChildren(...kids); if (!$('sheet').open) $('sheet').showModal(); }
const closeSheet = () => $('sheet').close();
const say = text => sheet(el('p', {}, text), el('button', { class: 'main', onclick: closeSheet }, 'OK'));
function go(screen) { body.dataset.screen = screen; if (screen !== 'ride') engineNote(false); }

/* ---------------------------------------------------------------- menu */
function medalFor(entry, time) {
  if (entry.mine) return null;
  const target = pace[entry.id]?.time ? pace[entry.id].time * 1.08 : entry.time;
  if (!time || !target) return null;
  return time <= target + 0.005 ? 'gold' : time <= target * 1.2 ? 'silver' : time <= target * 1.5 ? 'bronze' : null;
}
function card(entry) {
  const pieces = readLayout(entry.layout) || [], track = new Track(pieces), time = store.best(entry.layout), medal = medalFor(entry, time);
  const view = el('button', { class: 'view', onclick: () => (entry.mine && !pieces.length ? edit(entry) : startRide(entry)) });
  view.innerHTML = profile(track, entry.theme, 6, track.finish + 6, 3.6);
  view.append(el('span', { class: 'words' },
    el('strong', {}, entry.name), el('span', { class: 'best' }, medal ? el('i', { class: 'medal ' + medal, title: medal }) : null, time ? clock(time) : 'Not ridden'),
    el('span', {}, `${Math.round(track.finish)} m${entry.author ? ' · by ' + entry.author : ''}`),
    track.stars.length ? el('span', { class: 'best' }, `${entry.theme === 'sweets' ? '🍭' : '★'} ${Math.min(track.stars.length, store.extra(entry.layout).stars || 0)}/${track.stars.length}`) : null));
  const node = el('article', { class: 'card' }, view);
  if (entry.mine) node.append(el('div', { class: 'acts' },
    el('button', { onclick: () => edit(entry) }, 'Edit'), el('button', { onclick: () => share(entry) }, 'Share'),
    el('button', { onclick: () => sheet(el('h2', {}, `Delete ${entry.name}?`), el('p', {}, 'It will be gone from this device for good.'),
      el('button', { class: 'main', onclick: () => { store.deleteTrack(entry.id); closeSheet(); shelf(); } }, 'Delete track'), el('button', { onclick: closeSheet }, 'Keep it')) }, 'Delete')));
  if (entry.friend) node.append(el('div', { class: 'acts' },
    el('button', { onclick: () => remix(entry) }, 'Make my own version'),
    el('button', { onclick: () => { store.dropFriendTrack(entry.layout); shelf(); } }, 'Remove')));
  return node;
}
function remix(t) {
  const copy = { id: 'my-' + Date.now().toString(36), mine: true, time: 0, name: t.name, author: store.setting('author', ''), theme: t.theme, layout: t.layout };
  store.saveTrack(copy); edit(copy);
}
function shelf() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const note = $('shelf-note'), cards = $('cards'); note.textContent = '';
  if (tab === 'game') cards.replaceChildren(...TRACKS.map(card));
  if (tab === 'mine') {
    cards.replaceChildren(...store.myTracks().map(card));
    if (!store.myTracks().length) note.textContent = 'Tracks you build are kept here, on this device.';
  }
  if (tab === 'friends') {
    const sent = store.friendTracks();
    cards.replaceChildren(...sent.map(card), ...(shared || []).map(card));
    if (!sent.length) note.textContent = 'When a friend sends you a track link, open it and the track is kept here.';
    if (!shared) sharedTracks().then(list => { shared = list; if (tab === 'friends') shelf(); }).catch(() => { shared = []; });
  }
}
document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; shelf(); }; });
COLOURS.forEach((value, i) => {
  const b = el('button', { 'aria-label': ['Red', 'Yellow', 'Blue', 'Orange', 'White', 'Pink'][i], style: `background:${value}`, 'aria-pressed': value === colour });
  b.onclick = () => { colour = value; store.setSetting('colour', value); document.querySelectorAll('#swatches button').forEach(x => x.setAttribute('aria-pressed', x === b)); garage(); };
  $('swatches').append(b);
});
function garage() {
  const won = store.medalCount();
  $('bikes').replaceChildren(...Object.entries(BIKES).map(([id, b]) => {
    const open = won >= b.medals, picture = el('canvas', { width: 200, height: 156 });
    const pen = picture.getContext('2d'), size = { flea: 58, badger: 64, bullock: 70 }[id];
    drawBike(pen, () => 96, () => 100, size, { x: 0, y: 0, angle: 0, lean: 0 }, colour, false, b.plate);
    const button = el('button', { 'aria-pressed': id === kind }, picture, el('b', {}, b.name), open ? b.text : `Win ${b.medals} medals to unlock (${won} so far)`);
    button.disabled = !open;
    button.onclick = () => { kind = id; store.setSetting('bike', id); garage(); };
    return button;
  }));
}
$('quick-ride').onclick = () => startRide(TRACKS.find(t => !store.best(t.layout)) || TRACKS[0]);
$('new-track').onclick = () => edit({ id: 'my-' + Date.now().toString(36), mine: true, name: 'My track', author: store.setting('author', ''), theme: 'farm', layout: 'f12-s12.10-f10', time: 0, ghost: '' });
$('open-code').onclick = () => {
  const box = el('textarea', { id: 'code-box', rows: 4, 'aria-label': 'Track link or code' }), wrong = el('p', { role: 'status' });
  sheet(el('h2', {}, 'Open a track'), el('p', {}, 'Paste a track link or code.'), box, wrong,
    el('button', { class: 'main', onclick: () => { const t = unpackTrack(box.value); if (t) offer(t); else wrong.textContent = 'That is not a Clodhopper track. Check you copied all of it.'; } }, 'Open'),
    el('button', { onclick: closeSheet }, 'Cancel'));
};
// A track somebody sent
function offer(t) {
  store.keepFriendTrack(t); store.addRival(t.layout, t.rider || t.author, t.time); shelf();
  sheet(el('h2', {}, t.name), el('p', {}, [t.author && `Built by ${t.author}.`, t.time && `Time to beat: ${clock(t.time)}${t.rider && t.rider !== t.author ? ` by ${t.rider}` : ''}.`, t.ghost && 'You will race the ghost of that ride.'].filter(Boolean).join(' ') || 'Somebody built this for you.'),
    el('button', { class: 'main', onclick: () => { closeSheet(); startRide({ ...t, id: 'link', friend: true }); } }, 'Ride it'),
    el('button', { onclick: () => { closeSheet(); remix(t); } }, 'Make my own version'),
    el('button', { onclick: closeSheet }, 'Not now'));
}

/* ---------------------------------------------------------------- riding */
function startRide(entry, from = null) {
  startSound(); closeSheet();
  const track = new Track(readLayout(entry.layout) || []);
  const sent = !entry.mine && entry.ghost ? unpackRide(entry.ghost) : null, saved = sent ? null : store.bestRide(entry.layout);
  setVoice(BIKES[kind].voice);
  ride = { entry, track, from, ghostPath: from === null ? sent || saved || pace[entry.id]?.path : null,
    ghostName: sent ? entry.rider || entry.author || 'Friend' : saved ? 'Your best' : pace[entry.id] ? 'Pace' : '', dust: [], view: null };
  $('ride-name').textContent = entry.name; body.dataset.theme = entry.theme;
  reset(); go('ride');
}
function reset() {
  Object.assign(ride, { bike: new Bike(ride.track, ride.from ?? 4, kind), ticks: 0, stars: new Set(), flips: 0, loops: 0, shake: 0, running: false, done: false, path: [], passed: ride.from ?? 4, crashWait: 0, view: null });
  $('shout').className = 'shout'; starCount();
  $('hint').textContent = ride.from === null ? 'Hold Gas to start the clock' : 'Testing from here';
}
function starCount() { const all = ride.track.stars.length; $('star-count').textContent = all ? `${ride.entry.theme === 'sweets' ? '🍭' : '★'} ${ride.stars.size}/${all}` : ''; }
function shout(text) { const s = $('shout'); s.textContent = text; s.className = 'shout'; void s.offsetWidth; s.className = 'shout on'; }
const FLIPS = ['', '', 'Double ', 'Triple '];
function tick() {
  const r = ride, { bike } = r, input = r.done ? { gas: 0, brake: 1, lean: 0 } : readInput();
  if (!r.running && !r.done && input.gas) { r.running = true; $('hint').textContent = ''; }
  if (r.running && !r.done) { if (r.ticks % 20 === 0 && r.path.length < 6600) r.path.push(+bike.x.toFixed(2), +bike.y.toFixed(2), +bike.angle.toFixed(2)); r.ticks++; }
  const before = bike.crashed;
  const firing = bike.boosting; bike.step(input);
  if (bike.boosting && !firing) whoosh();
  if (bike.event && !r.done) {
    const { flips = 0, back, clean, loop, over } = bike.event; r.flips += flips;
    if (over) { whoosh(); shout(bike.flip < 0 ? 'Upside down!' : 'Right way up!'); }
    else if (loop) { r.loops++; shout('Loop the loop!'); cheer(); }
    else if (flips) { shout(`${FLIPS[Math.min(3, flips)]}${back ? 'backflip' : 'front flip'}${clean ? ', clean' : ''}!`.replace(/^./, x => x.toUpperCase())); cheer(); }
    else if (clean) shout('Clean landing');
  }
  if (!bike.crashed && !r.done) r.track.stars.forEach((s, i) => {
    if (!r.stars.has(i) && Math.hypot(s.x - bike.x, s.y - bike.y) < REACH) { r.stars.add(i); ding(); starCount(); }
  });
  if (bike.landing > 6) r.shake = Math.min(1, bike.landing * 0.07);
  if (bike.landing > 3) { thump(bike.landing); puff(bike.x, bike.y - 0.7 * bike.flip, Math.min(14, bike.landing * 1.5), 2); }
  if (bike.wheels[0].down && input.gas && Math.random() < (bike.boosting ? 0.25 : 0.12)) puff(...bike.world(-0.8, -0.7), 1, 1.6);
  if (!before && bike.crashed) {
    crunch(); r.crashWait = 1.15; puff(bike.x, bike.y, 16, 3);
    bike.thrown = { x: bike.x, y: bike.y + 0.3 * bike.flip, vx: bike.vx * 0.9 + 1, vy: bike.flip * Math.max(3, bike.flip * bike.vy * 0.4 + 4), angle: bike.angle };
  }
  if (bike.thrown) {
    const t = bike.thrown, g = bike.flip, floor = x => (g < 0 ? r.track.under : r.track).height(x) + 0.35; t.vy -= g * 12 * DT; t.x += t.vx * DT; t.y += t.vy * DT; t.angle -= t.vx * 0.5 * DT;
    if (g * t.y < floor(t.x)) { t.y = g * floor(t.x); t.vy = g * Math.abs(t.vy) * 0.3; t.vx *= 0.96; }
    if ((r.crashWait -= DT) <= 0) { bike.thrown = null; bike.place(r.passed); }
    return;
  }
  for (const x of r.track.checkpoints) if (bike.x >= x && x > r.passed) r.passed = x;
  if (!r.done && bike.x >= r.track.finish) finish();
}
function finish() {
  const r = ride, { entry } = r, time = Math.round(r.ticks * DT * 100) / 100; r.done = true; chime();
  const whole = r.from === null, old = store.best(entry.layout), record = whole && (!old || time < old);
  if (record) store.saveBest(entry.layout, time, r.path);
  const sentRide = whole ? packRide([...r.path, r.bike.x, r.bike.y, r.bike.angle]) : '';
  if (whole && entry.mine && (!entry.time || time < entry.time)) { entry.time = time; entry.ghost = sentRide; entry.proved = { layout: entry.layout, time }; store.saveTrack(entry); }
  const hadMedals = store.medalCount(), medal = whole && medalFor(entry, time);
  if (whole) store.saveExtra(entry.layout, r.stars.size, medal || undefined);
  const newBike = Object.values(BIKES).find(b => b.medals > hadMedals && b.medals <= store.medalCount()), next = TRACKS[TRACKS.findIndex(t => t.id === entry.id) + 1];
  const gap = whole && !entry.mine && entry.time ? time - entry.time : null, who = entry.rider || entry.author || 'the builder';
  const verdict = gap === null ? '' : gap < 0 ? `You beat ${who} by ${(-gap).toFixed(2)} seconds. ` : gap ? `${who === 'the builder' ? 'The builder' : who} is still ${gap.toFixed(2)} seconds faster. ` : `Dead level with ${who}. `;
  const reply = !entry.mine && whole ? el('button', { onclick: () => challenge(entry, time, sentRide) }, entry.friend ? 'Send your time back' : 'Challenge a friend') : null;
  const board = whole ? store.rivalsOn(entry.layout).filter(x => !entry.mine || x.name !== entry.author) : [], mineBest = whole ? store.best(entry.layout) || time : 0;
  const rows = board.length ? [...board, { name: 'You', time: mineBest, you: true }].sort((a, b) => a.time - b.time) : [];
  const extras = [r.track.stars.length && whole ? `${r.stars.size} of ${r.track.stars.length} ${entry.theme === 'sweets' ? 'lollipops' : 'stars'}.` : '', r.flips ? `${r.flips} ${r.flips === 1 ? 'flip' : 'flips'} landed.` : '', r.loops ? `${r.loops} ${r.loops === 1 ? 'loop' : 'loops'} ridden.` : '', newBike ? `You unlocked the ${newBike.name}. It is in the garage.` : ''].filter(Boolean).join(' ');
  const again = el('button', { onclick: () => { closeSheet(); reset(); } }, 'Ride again');
  setTimeout(() => {
    if (ride !== r || body.dataset.screen !== 'ride') return;
    sheet(el('h2', {}, whole ? (record && old ? 'New best time' : entry.name) : 'Made it'), el('div', { class: 'figure' }, clock(time)),
      el('p', {}, verdict, medal ? el('i', { class: 'medal ' + medal }) : null, medal ? `${medal[0].toUpperCase() + medal.slice(1)} medal. ` : '', whole && old && !record ? `Your best is ${clock(old)}.` : '',
        entry.mine ? (whole ? 'You finished your own track, so it is ready to share.' : 'Now ride the whole track to be able to share it.') : ''),
      extras ? el('p', {}, extras) : '',
      rows.length ? el('ol', { class: 'board' }, ...rows.map((x, i) => el('li', { class: x.you ? 'you' : '' }, el('span', {}, `${i + 1}. ${x.name}`), clock(x.time)))) : '',
      ...(entry.mine ? [whole ? el('button', { class: 'main', onclick: () => share(entry) }, 'Send to friends') : null, el('button', { onclick: () => { closeSheet(); edit(entry); } }, 'Back to the editor'), again]
        : [entry.id !== 'link' && next && TRACKS.some(t => t.id === entry.id) ? el('button', { class: 'main', onclick: () => startRide(next) }, `Next: ${next.name}`) : null, reply, again, el('button', { onclick: leave }, 'All tracks')]).filter(Boolean));
  }, 700);
}
function leave() { closeSheet(); if (ride?.entry.mine) return edit(ride.entry); if (ride?.entry.friend) tab = 'friends'; go('menu'); shelf(); garage(); }
function puff(x, y, many, power) {
  if (ride.dust.length > 160) return;
  for (let i = 0; i < many; i++) ride.dust.push({ x, y, vx: -Math.random() * power - ride.bike.vx * 0.05, vy: Math.random() * power * 1.3, life: 0.5 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.12, clod: Math.random() < 0.4 });
}
$('ride-back').onclick = leave;
$('restart').onclick = () => { reset(); };
addEventListener('keydown', e => { if (body.dataset.screen === 'ride' && !$('sheet').open) { if (e.code === 'KeyR') reset(); if (e.code === 'Escape') leave(); } });
const soundButton = $('sound'), showSound = on => soundButton.setAttribute('aria-pressed', on);
setSound(false); let sounds = store.setting('sound', true); showSound(sounds);
addEventListener('pointerdown', () => { if (sounds) setSound(true); }, { once: true });
addEventListener('keydown', () => { if (sounds) setSound(true); }, { once: true });
soundButton.onclick = () => { sounds = !sounds; setSound(sounds); showSound(sounds); store.setSetting('sound', sounds); };

/* ---------------------------------------------------------------- editing and sharing */
const editor = new Editor(canvas, { say, onTest: from => startRide(editor.draft, from), onShare: () => share(editor.draft), onRobot: robotSays });
function robotSays(best, piece) {
  if (!best.time) return sheet(el('h2', {}, 'The robot got stuck'), el('p', {}, `It came off at the ${piece || 'last piece'}, now picked out in the editor. A good rider may still manage it, but try making that part gentler or adding flat ground before it.`), el('button', { class: 'main', onclick: closeSheet }, 'Back to the editor'));
  sheet(el('h2', {}, 'It can be done'), el('div', { class: 'figure' }, clock(best.time)), el('p', {}, `The robot finished without boost${editor.track.stars.length ? ` and passed ${best.stars.size} of ${editor.track.stars.length} stars` : ''}. You still need to ride it yourself before you share it.`),
    el('button', { class: 'main', onclick: () => { startRide(editor.draft); ride.ghostPath = best.path; ride.ghostName = 'Robot'; } }, 'Race the robot'), el('button', { onclick: closeSheet }, 'Back to the editor'));
}
function edit(entry) { startSound(); editor.sketch(false); go('edit'); editor.open(entry); }
$('edit-back').onclick = () => { editor.sketch(false); go('menu'); tab = 'mine'; shelf(); garage(); $('menu').scrollTop = $('menu').querySelector('.shelf').offsetTop; };

// Uses the phone's own share menu (WhatsApp, Messages...), or copies when there is none.
async function sendOut(button, title, text, url) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); button.textContent = 'Copied, now paste it to a friend'; } catch { button.textContent = 'Could not copy here'; }
}
// Sends the track with your own ride as the one to beat.
function challenge(entry, time, ghost) {
  const name = el('input', { id: 'rider', maxlength: 20, autocomplete: 'off', value: store.setting('author', '') });
  const button = el('button', { class: 'main', onclick: () => {
    store.setSetting('author', name.value);
    sendOut(button, entry.name, `I did ${clock(time)} on ${entry.name}. Your turn.`, trackLink(cleanTrack({ ...entry, time, ghost, rider: name.value })));
  } }, 'Send it');
  sheet(el('h2', {}, `Beat my ${clock(time)}`), el('p', {}, 'Your friend gets a link and races the ghost of this ride.'), el('label', {}, 'Your name or nickname', name), button, el('button', { onclick: () => { closeSheet(); leave(); } }, 'All tracks'));
}
function share(entry) {
  if (!entry.time) {
    return sheet(el('h2', {}, 'Finish it first'), el('p', {}, 'Ride your track from start to finish once, so everyone knows it can be done. Changing the track means riding it again.'),
      el('button', { class: 'main', onclick: () => startRide(entry) }, 'Ride it now'), el('button', { onclick: closeSheet }, 'Not yet'));
  }
  const author = el('input', { id: 'author', maxlength: 20, autocomplete: 'off', value: entry.author || '' }), said = el('p', { role: 'status' });
  const link = el('input', { id: 'link-box', readonly: '', 'aria-label': 'Track link' }), hub = el('a', { target: '_blank', rel: 'noopener' }, 'Open GitHub');
  const current = () => cleanTrack({ ...entry, author: author.value, rider: author.value });
  const update = () => { entry.author = author.value; store.setSetting('author', author.value); store.saveTrack(entry); link.value = trackLink(current()); hub.href = githubLink(current()); };
  author.oninput = update; update();
  sheet(el('h2', {}, `Send ${current().name}`), el('p', {}, `Your friends get a link. They tap it and ride, racing the ghost of your ${clock(entry.time)}.`),
    el('label', {}, 'Your name or nickname', author),
    el('button', { class: 'main', onclick: e => sendOut(e.target, current().name, `Beat my ${clock(entry.time)} on ${current().name}.`, link.value) }, 'Send to friends'),
    link, el('button', { onclick: async () => {
      try { await navigator.clipboard.writeText(link.value); said.textContent = 'Link copied.'; } catch { link.select(); said.textContent = 'Hold on the link above to copy it.'; }
    } }, 'Copy link'), said,
    el('details', {}, el('summary', {}, 'Put it on GitHub for everyone'), el('p', {}, 'This adds it to the Friends tab for every player. It is public and needs a free GitHub account.'), hub),
    el('button', { onclick: closeSheet }, 'Done'));
}

/* ---------------------------------------------------------------- every frame */
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

function ghostAt(path, ticks, track) {
  const f = ticks / 20, i = Math.floor(f) * 3, k = f - Math.floor(f); if (!path || i + 5 >= path.length) return null;
  // The lean of the bike changes sign as it turns over, so never blend across a gate.
  const mix = j => (j === 2 && track && track.hangs(path[i]) !== track.hangs(path[i + 3]) ? path[i + (k < 0.5 ? 2 : 5)] : path[i + j] + (path[i + 3 + j] - path[i + j]) * k);
  return Math.abs(path[i + 3] - path[i]) > 5 ? null : { x: mix(0), y: mix(1), angle: mix(2), lean: 0, roll: track ? track.roll(mix(0)) : 1, flip: track?.hangs(mix(0)) ? -1 : 1 };
}
function follow(view, bike, dt) {
  const scale = Math.max(24, Math.min(36, Math.min(w / 15, w / 26 + 11))) * (1 - Math.min(0.36, Math.max(0, bike.speed - 6) * 0.017));
  const ahead = Math.min(w / scale * 0.3, 1.5 + Math.max(0, bike.vx) * 0.32), level = h > w ? 0.5 : 0.54;
  if (!view) return { x: bike.x + 1.5, y: bike.y, scale, level };
  const k = 1 - Math.exp(-dt * 5);
  view.x += (bike.x + ahead - view.x) * (1 - Math.exp(-dt * 9)); view.y += (bike.y + Math.max(-5, Math.min(3, (bike.track.rideHeight(bike.x + ahead * 1.8) + 0.75 * bike.flip - bike.y) * 0.35)) - view.y) * k; view.scale += (scale - view.scale) * k * 0.5; view.level = level;
  return view;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let demo = null, demoTicks = 0, last = 0, owed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const screen = body.dataset.screen;
  if (screen === 'ride' && ride) {
    if (!$('sheet').open || ride.done) { owed += dt; while (owed >= DT) { owed -= DT; tick(); } }
    const { bike } = ride; ride.view = follow(ride.view, bike, dt);
    for (const p of ride.dust) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 5 * dt; p.life -= dt * 1.5; } ride.dust = ride.dust.filter(p => p.life > 0);
    ride.shake = calm ? 0 : Math.max(0, ride.shake - dt * 3.5);
    const jolt = Math.sin(now * 0.09) * ride.shake * 0.16, seen = { ...ride.view, y: ride.view.y + jolt };
    drawWorld(c, w, h, seen, { theme: ride.entry.theme, track: ride.track, bike, colour, dust: ride.dust, passed: ride.passed, stars: ride.stars, time: now / 1000, ghost: ghostAt(ride.ghostPath, ride.ticks, ride.track), ghostName: ride.ghostName });
    $('meter').firstElementChild.style.width = bike.nitro * 100 + '%'; $('boost').classList.toggle('ready', bike.nitro > 0.02);
    $('clock').textContent = clock(ride.ticks * DT); $('progress').style.width = Math.min(100, bike.x / ride.track.finish * 100) + '%';
    engineNote(!bike.thrown && !$('sheet').open, dt, { speed: Math.abs(bike.vx * Math.cos(bike.angle) + bike.vy * Math.sin(bike.angle)), gas: Math.max(bike.gas, bike.boosting ? 1 : 0), airborne: !bike.grounded, boost: bike.boosting });
  } else if (screen === 'edit') {
    const still = new Bike(editor.track); still.y -= 0.03; editor.draw(c, w, h, colour, still, dt);
  } else {
    if (!demo) { const t = TRACKS[1]; demo = { track: new Track(readLayout(t.layout)), theme: t.theme, path: null }; }
    demo.path = pace[TRACKS[1].id]?.path;
    if (demo.path) { demoTicks += calm ? 0 : dt * 240; if (demoTicks / 20 * 3 > demo.path.length - 9) demoTicks = 0; }
    const at = ghostAt(demo.path, calm ? 500 : demoTicks, demo.track) || { x: 6, y: 0.75, angle: 0, lean: 0 };
    const scale = Math.max(24, Math.min(46, w / 15));
    drawWorld(c, w, h, { x: at.x + w / scale * 0.12, y: demo.track.height(at.x) * 0.6 + at.y * 0.4, scale, level: 0.56 }, { theme: demo.theme, track: demo.track, bike: at, colour, passed: -1 });
  }
}
requestAnimationFrame(frame);
shelf(); garage();
fetch('data/pace.json?v=' + document.documentElement.dataset.version).then(r => r.json()).then(p => { pace = p; shelf(); }).catch(() => {});

function openLink() {
  if (!location.hash.startsWith('#t=')) return;
  const t = unpackTrack(location.hash); if (t) offer(t); else say('That track link is broken. Ask for it to be sent again.');
}
addEventListener('hashchange', openLink); openLink();
