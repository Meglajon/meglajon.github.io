// Racing between phones without a server of our own.
//
// The host's phone is the middle of a star: every other phone has a link to it. A guest
// tries two ways in and keeps whichever answers first:
//   direct  phone to phone (WebRTC). Quickest. PeerJS introduces the phones to each other.
//   relay   out to the internet and back (relay.js). For Wi-Fi that keeps phones apart.
//
// A direct link has two channels: a reliable one for lobby changes, pick-ups and finishes,
// and a "fast" one for car positions that may drop packets but never waits for them.
import { MAX_CARS } from '../config.js';
import { HostRelay, guestRelays } from './relay.js';
import { HostClock } from './clock.js';
import { cleanName } from '../store.js';
import { cleanProfile, cleanPlayers, cleanSettings, cleanSetup, fairEvent } from './clean.js';

export const VERSION = 4;
const PREFIX = 'crumbs-and-chrome-', LETTERS = 'ABCDEFGHJKLMNPQRTUVWXY';
// How many checks in a row a phone can stay silent before we give up on it. Counting checks
// rather than seconds means nobody is dropped just because this phone was asleep.
const QUIET_LIMIT = { lobby: 30, race: 7 }, NO_ANSWER = 13;
const RELAY_EVERY = 75;                   // milliseconds
const RELAY_AFTER = 4000, GIVE_UP = 25000;
const STUN = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };

const now = () => performance.now();
const asked = name => new URLSearchParams(location.search).get(name);
export const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), v => LETTERS[v % LETTERS.length]).join('');
export const cleanCode = text => String(text || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

let loading;
function loadPeer() {
  return (loading ||= new Promise((done, fail) => {
    if (window.Peer) { done(window.Peer); return; }
    const s = document.createElement('script');
    s.src = new URL('../../vendor/peerjs.min.js', import.meta.url).href;
    s.onload = () => done(window.Peer); s.onerror = () => { loading = null; fail(new Error('offline')); };
    document.head.append(s);
  }));
}

// Tests can use a local introductions server with ?peer=host:port. Adding ?via=relay to the
// address skips the direct way in, which is handy for finding out what a network allows.
function peerOptions() {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && asked('peer');
  if (!local) return { debug: 0, config: STUN };
  const [host, port] = local.split(':');
  return { debug: 0, host, port: Number(port), path: '/', secure: false, config: { iceServers: [] } };
}
const directAllowed = () => asked('via') !== 'relay';

class Room {
  constructor(profile, on) {
    this.on = on; this.profile = cleanProfile(profile);
    this.players = []; this.settings = null; this.racing = false; this.closed = false;
  }
  // The host's clock as it will read (or did read) when this phone's says `at`.
  hostNow(at = now()) { return this.clock ? this.clock.read(at) : at; }

  openFast(link) {
    if (link.conn.relayed) return;
    // Both ends make the same extra channel, so it needs no further introductions.
    try {
      const fast = link.conn.peerConnection.createDataChannel('fast', { negotiated: true, id: 64, ordered: false, maxRetransmits: 0 });
      fast.onmessage = e => { try { this.fastMessage(link, JSON.parse(e.data)); } catch { /* a mangled packet: another is on its way */ } };
      link.fast = fast;
    } catch { link.fast = null; }
  }
  sendFast(link, data) {
    if (link.fast?.readyState === 'open') { if (link.fast.bufferedAmount < 24000) link.fast.send(JSON.stringify(data)); return; }
    if (link.conn.open && this.relayTurn()) link.conn.send({ t: 'fast', d: data });
  }
  // Relayed links get fewer updates: it is a shared service, and it is plenty to steer by.
  relayTurn() { if (now() - (this.relayedAt || 0) < RELAY_EVERY) return false; this.relayedAt = now(); return true; }
  close() { this.closed = true; clearInterval(this.beat); setTimeout(() => { this.peer?.destroy(); this.relay?.stop(); this.link?.conn.close(); }, 300); }
}

// ---- hosting

export class HostRoom extends Room {
  static async open(profile, settings, on) {
    for (let tries = 0; ; tries++) {
      const room = new HostRoom(profile, on);
      room.isHost = true; room.me = 'host'; room.code = makeCode(); room.settings = settings;
      room.links = new Map(); room.nextPlayer = 1;
      room.players = [{ id: 'host', ...room.profile, ready: true, wins: 0, via: 'direct' }];
      try { await room.start(); return room; } catch (error) {
        room.close();
        if (error.type !== 'unavailable-id' || tries > 3) throw error;
      }
    }
  }

  // Open as soon as guests have at least one way in; the other carries on connecting.
  start() {
    this.beat = setInterval(() => this.checkLinks(), 1500);
    return new Promise((done, fail) => {
      let relayUp = false, directDown = !directAllowed();
      const late = setTimeout(() => (relayUp ? done() : fail(new Error('timeout'))), 12000);
      const soon = setTimeout(() => { directDown = true; if (relayUp) finish(); }, 4000);
      const finish = () => { clearTimeout(late); clearTimeout(soon); done(); };
      this.relay = new HostRelay(this.code, { ready: () => { relayUp = true; if (directDown) finish(); }, guest: conn => this.welcome(conn) });
      if (directDown) return;
      loadPeer().then(Peer => {
        if (this.closed) return;
        this.peer = new Peer(PREFIX + this.code, peerOptions());
        this.peer.on('open', finish);
        this.peer.on('error', e => { if (e.type === 'unavailable-id') { clearTimeout(late); fail(e); } else { directDown = true; if (relayUp) finish(); } });
        this.peer.on('connection', conn => this.welcome(conn));
        this.peer.on('disconnected', () => setTimeout(() => this.comeBack(), 2000));
      }).catch(() => { directDown = true; if (relayUp) finish(); });
    });
  }

  // Phones cut a page off when it is in the background, for instance while sending the link
  // to a friend. This gets the host back in touch with the introductions service.
  comeBack() { if (!this.closed && this.peer?.disconnected && !this.peer.destroyed) this.peer.reconnect(); }

  welcome(conn) {
    const link = { conn, player: null, quiet: 0 };
    conn.on('open', () => { this.links.set(conn, link); this.openFast(link); });
    conn.on('data', m => { link.quiet = 0; if (m && typeof m === 'object') this.message(link, m); });
    conn.on('close', () => this.lose(link)); conn.on('error', () => this.lose(link));
  }

  message(link, m) {
    if (m.t === 'fast') { this.fastMessage(link, m.d); return; }
    if (m.t === 'ping') { link.conn.send({ t: 'pong', c: m.c, h: now(), s: this.on.raceState?.() || null }); return; }
    if (m.t === 'hello') { link.conn.send(m.v === VERSION ? { t: 'here' } : { t: 'no', why: 'version' }); return; }
    if (m.t === 'join') { this.letIn(link, m); return; }
    const who = link.player;
    if (!who) return;
    if (m.t === 'me') { Object.assign(who, cleanProfile(m), { ready: Boolean(m.ready) }); this.tellLobby(); }
    else if (m.t === 'loaded') { who.loaded = m.n; this.on.loaded?.(); }
    else if (m.t === 'pause') this.on.askPause?.(who.name, Boolean(m.on));
    else if (m.t === 'ev' && Array.isArray(m.list)) {
      const fair = m.list.slice(0, 20).filter(e => fairEvent(e) && this.on.ownsCar?.(who.id, e.car));
      if (fair.length) { this.on.events?.(fair, m.n); this.send({ t: 'ev', n: m.n, list: fair }, link); }
    } else if (m.t === 'bye') this.lose(link);
  }

  letIn(link, m) {
    const fresh = !link.player;                          // asked twice? the first answer went astray
    if (fresh) {
      if (this.players.length >= MAX_CARS) { link.conn.send({ t: 'no', why: 'full' }); return; }
      this.links.set(link.conn, link);
      link.player = { id: `p${this.nextPlayer++}`, ...cleanProfile(m), ready: false, wins: 0, via: link.conn.relayed ? 'relay' : 'direct' };
      this.players.push(link.player);
      this.on.board?.(m.board);
    }
    link.conn.send({ t: 'welcome', id: link.player.id, board: this.on.shareBoard?.(), racing: this.racing });
    if (fresh) this.on.joined?.(link.player);
    this.tellLobby();
  }

  fastMessage(link, d) { link.quiet = 0; if (link.player && Array.isArray(d)) this.on.cars?.(d.slice(0, 1), link.player.id); }

  checkLinks() {
    const limit = QUIET_LIMIT[this.racing ? 'race' : 'lobby'];
    for (const link of [...this.links.values()]) if (++link.quiet > limit) this.lose(link);
  }

  lose(link) {
    if (!this.links.delete(link.conn)) return;
    link.conn.close();
    if (!link.player) return;
    this.players = this.players.filter(p => p !== link.player);
    if (this.closed) return;
    this.send({ t: 'left', id: link.player.id });
    this.on.left?.(link.player);
    this.tellLobby();
  }

  send(message, except) { for (const link of this.links.values()) if (link !== except && link.player && link.conn.open) link.conn.send(message); }
  tellLobby() { this.send({ t: 'lobby', players: this.players, settings: this.settings, racing: this.racing }); this.on.lobby?.(); }
  setMe(profile) { this.profile = cleanProfile(profile); Object.assign(this.players[0], this.profile); this.tellLobby(); }
  setSettings(settings) { this.settings = settings; this.tellLobby(); }
  sendCars(list) {
    const lines = new Set();
    for (const link of this.links.values()) if (link.player) { if (link.conn.relayed) lines.add(link.conn.line); else this.sendFast(link, list); }
    if (lines.size && this.relayTurn()) this.relay.shout(lines, { t: 'fast', d: list });
  }
  sendEvents(list, run) { this.send({ t: 'ev', n: run, list }); }

  leave() { this.send({ t: 'bye' }); this.close(); }
}

// ---- joining

export class GuestRoom extends Room {
  static async join(code, profile, on) {
    const room = new GuestRoom(profile, on);
    room.isHost = false; room.code = code;
    try { await room.start(); } catch (error) { room.close(); throw error; }
    return room;
  }

  start() {
    return new Promise((done, fail) => {
      const tried = new Set(), timers = [];
      let over = false, relaysOut = false, nobodyDirect = false, relayUp = false;
      const stop = why => { if (over) return; over = true; timers.forEach(clearTimeout); this.asking = null; tried.forEach(l => { if (l !== this.link) l.conn.close(); }); if (why) fail(why); else done(); };
      this.asking = { done: () => stop(), no: why => stop(new Error(why)) };

      const attempt = conn => {
        const link = { conn, quiet: 0 };
        tried.add(link);
        let knock;
        const hello = () => { if (over || this.link) clearInterval(knock); else if (conn.open) conn.send({ t: 'hello', v: VERSION }); };
        conn.on('open', () => { hello(); knock = setInterval(hello, 1500); timers.push(knock); });
        conn.on('data', m => {
          link.quiet = 0;
          if (!m || typeof m !== 'object') return;
          if (m.t === 'here' && !this.link && !over) this.choose(link, timers);
          else if (link === this.link) this.message(m);
          else if (m.t === 'no' && !this.link) stop(new Error(m.why));
        });
        const gone = () => { if (link === this.link) { if (over) this.lost(); else stop(new Error('closed')); } };
        conn.on('close', gone); conn.on('error', gone);
      };

      const useRelays = () => {
        if (relaysOut || over || this.link) return;
        relaysOut = true; this.on.trying?.('relay');
        for (const conn of guestRelays(this.code)) { conn.on('open', () => { if (!relayUp) { relayUp = true; timers.push(setTimeout(() => { if (nobodyDirect && !this.link) stop(new Error('nobody')); }, 7000)); } }); attempt(conn); }
      };

      timers.push(setTimeout(() => stop(new Error(relayUp ? 'nobody' : 'blocked')), GIVE_UP));
      if (!directAllowed()) { nobodyDirect = true; useRelays(); return; }
      timers.push(setTimeout(useRelays, RELAY_AFTER));
      loadPeer().then(Peer => {
        if (over || this.link) return;
        this.peer = new Peer(peerOptions());
        this.peer.on('error', e => { if (e.type === 'peer-unavailable') nobodyDirect = true; useRelays(); });
        this.peer.on('open', () => { if (!this.link) attempt(this.peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json' })); });
      }).catch(useRelays);
    });
  }

  // The host has answered on this link, so ask to come in and forget the other ways.
  choose(link, timers) {
    this.link = link;
    this.openFast(link);
    const ask = () => { if (!this.me && link.conn.open) link.conn.send({ t: 'join', v: VERSION, ...this.profile, board: this.on.shareBoard?.() }); };
    ask(); timers.push(setInterval(ask, 3000));
    this.clock = new HostClock();
    this.ping(); for (const wait of [150, 300, 450, 600]) setTimeout(() => this.askTime(), wait);
    this.beat = setInterval(() => this.ping(), 1000);
  }

  askTime() { if (this.link.conn.open) this.link.conn.send({ t: 'ping', c: now() }); }
  ping() {
    this.askTime();
    if (this.me && ++this.link.quiet > NO_ANSWER) this.lost();
  }

  message(m) {
    switch (m.t) {
      case 'welcome': this.me = String(m.id); this.on.board?.(m.board); this.asking?.done(); break;
      case 'no': this.asking?.no(m.why); break;
      case 'pong': {
        this.clock.heard(m.c, m.h, now());
        this.state(m.s);                                    // in case a start or a pause went astray
        break;
      }
      case 'fast': this.fastMessage(this.link, m.d); break;
      case 'lobby': if (Array.isArray(m.players)) { this.players = cleanPlayers(m.players); this.settings = cleanSettings(m.settings); this.racing = Boolean(m.racing); this.on.lobby?.(); } break;
      case 'setup': { const setup = cleanSetup(m.setup); if (setup) this.on.setup?.(setup); break; }
      case 'state': this.state(m.s); break;
      case 'ev': if (Array.isArray(m.list)) this.on.events?.(m.list.filter(e => e && typeof e === 'object'), m.n); break;
      case 'left': this.on.left?.({ id: m.id }); break;
      case 'tolobby': this.on.toLobby?.(); break;
      case 'bye': this.lost('host'); break;
    }
  }
  fastMessage(link, d) { link.quiet = 0; if (Array.isArray(d)) this.on.cars?.(d); }

  // When the race's clock started, and whether anyone has paused it.
  state(s) { if (Number.isFinite(s?.n) && Number.isFinite(s.at)) this.on.state?.({ n: s.n, at: s.at, by: s.by ? cleanName(s.by) || 'Someone' : null }); }

  lost(why = 'link') { if (this.closed) return; this.close(); this.on.lost?.(why); }
  setMe(profile, ready) { this.profile = cleanProfile(profile); this.send({ t: 'me', ...this.profile, ready }); }
  send(message) { if (this.link.conn.open) this.link.conn.send(message); }
  sendCars(list) { this.sendFast(this.link, list); }
  sendEvents(list, run) { this.send({ t: 'ev', n: run, list }); }
  leave() { this.send({ t: 'bye' }); this.close(); }
}
