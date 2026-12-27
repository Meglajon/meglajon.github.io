// Racing between phones without a server of our own.
//
// The host's phone is the middle of a star: every other phone has a direct WebRTC link
// to it. A free public "introductions" service (PeerJS) is used for a second or two while
// phones find each other; after that everything goes straight from phone to phone.
//
// Each link has two channels:
//   conn   reliable, in order: lobby changes, pick-ups, finishes
//   fast   may drop packets, never waits: where the cars are, 20 times a second
import { MAX_CARS } from '../config.js';
import { CARS, COLOURS } from '../data/cars.js';
import { cleanName } from '../store.js';

export const VERSION = 1;
const PREFIX = 'crumbs-and-chrome-', LETTERS = 'ABCDEFGHJKLMNPQRTUVWXY';
const QUIET_LIMIT = { lobby: 45000, race: 9000 };       // how long a phone can go silent before we give up on it
// What a player's phone may tell the others about its own car, and what each message must hold.
const FROM_PLAYERS = { take: ['i'], jam: ['x', 'y', 'z', 'from'], cork: ['s', 'lat', 'from'], hit: [], finish: ['time', 'best'] };
export const fairEvent = e => Boolean(e) && Object.hasOwn(FROM_PLAYERS, e.type) && Number.isInteger(e.car) && FROM_PLAYERS[e.type].every(k => Number.isFinite(e[k]))
  && (e.type !== 'take' || (Number.isInteger(e.i) && e.i >= 0 && e.i < 60)) && Object.values(e).every(v => v === null || typeof v !== 'object');

const now = () => performance.now();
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

// Tests can point the game at a local introductions server with ?peer=host:port.
function peerOptions() {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('peer');
  if (!local) return { debug: 0 };
  const [host, port] = local.split(':');
  return { debug: 0, host, port: Number(port), path: '/', secure: false, config: { iceServers: [] } };
}

function cleanProfile(p) {
  return { name: cleanName(p?.name) || 'Racer', car: CARS.some(c => c.id === p?.car) ? p.car : 'pip', colour: COLOURS.some(c => c.id === p?.colour) ? p.colour : 'red' };
}

class Room {
  constructor(profile, on) {
    this.on = on; this.profile = cleanProfile(profile);
    this.players = []; this.settings = null; this.racing = false; this.closed = false;
    this.offset = 0; this.bestPing = Infinity;
  }
  hostNow() { return now() + this.offset; }

  openFast(link) {
    // Both ends make the same extra channel, so it needs no further introductions.
    try {
      const fast = link.conn.peerConnection.createDataChannel('fast', { negotiated: true, id: 64, ordered: false, maxRetransmits: 0 });
      fast.onmessage = e => { try { this.fastMessage(link, JSON.parse(e.data)); } catch { /* a mangled packet: another is on its way */ } };
      link.fast = fast;
    } catch { link.fast = null; }
  }
  sendFast(link, data) {
    if (link.fast?.readyState === 'open') { if (link.fast.bufferedAmount < 24000) link.fast.send(JSON.stringify(data)); }
    else if (link.conn.open) link.conn.send({ t: 'fast', d: data });
  }
  close() { this.closed = true; clearInterval(this.beat); setTimeout(() => this.peer?.destroy(), 250); }
}

export class HostRoom extends Room {
  static async open(profile, settings, on) {
    const Peer = await loadPeer();
    for (let tries = 0; ; tries++) {
      const room = new HostRoom(profile, on);
      room.isHost = true; room.me = 'host'; room.code = makeCode(); room.settings = settings;
      room.links = new Map(); room.nextPlayer = 1;
      room.players = [{ id: 'host', ...room.profile, ready: true, wins: 0 }];
      try { await room.start(Peer); return room; } catch (error) {
        room.close();
        if (error.type !== 'unavailable-id' || tries > 3) throw error;
      }
    }
  }

  start(Peer) {
    this.peer = new Peer(PREFIX + this.code, peerOptions());
    this.beat = setInterval(() => this.checkLinks(), 1500);
    return new Promise((done, fail) => {
      const late = setTimeout(() => fail(new Error('timeout')), 14000);
      this.peer.on('open', () => { clearTimeout(late); done(); });
      this.peer.on('error', e => { clearTimeout(late); fail(e); });
      this.peer.on('connection', conn => this.welcome(conn));
      // Losing the introductions service only stops new people joining, so quietly go back for it.
      this.peer.on('disconnected', () => { if (!this.closed) setTimeout(() => { if (!this.closed && this.peer.disconnected && !this.peer.destroyed) this.peer.reconnect(); }, 2000); });
    });
  }

  welcome(conn) {
    const link = { conn, player: null, heard: now() };
    conn.on('open', () => { this.links.set(conn, link); this.openFast(link); });
    conn.on('data', m => { link.heard = now(); if (m && typeof m === 'object') this.message(link, m); });
    conn.on('close', () => this.lose(link)); conn.on('error', () => this.lose(link));
  }

  message(link, m) {
    if (m.t === 'fast') { this.fastMessage(link, m.d); return; }
    if (m.t === 'ping') { link.conn.send({ t: 'pong', c: m.c, h: now() }); return; }
    if (m.t === 'hello') {
      if (link.player) return;
      if (m.v !== VERSION) { link.conn.send({ t: 'no', why: 'version' }); return; }
      if (this.players.length >= MAX_CARS) { link.conn.send({ t: 'no', why: 'full' }); return; }
      link.player = { id: `p${this.nextPlayer++}`, ...cleanProfile(m), ready: false, wins: 0 };
      this.players.push(link.player);
      this.on.board?.(m.board);
      link.conn.send({ t: 'welcome', id: link.player.id, board: this.on.shareBoard?.(), racing: this.racing });
      this.on.joined?.(link.player);
      this.tellLobby();
      return;
    }
    const who = link.player;
    if (!who) return;
    if (m.t === 'me') { Object.assign(who, cleanProfile(m), { ready: Boolean(m.ready) }); this.tellLobby(); }
    else if (m.t === 'loaded') { who.loaded = m.n; this.on.loaded?.(); }
    else if (m.t === 'ev' && Array.isArray(m.list)) {
      const fair = m.list.slice(0, 20).filter(e => fairEvent(e) && this.on.ownsCar?.(who.id, e.car));
      if (fair.length) { this.on.events?.(fair); this.send({ t: 'ev', list: fair }, link); }
    } else if (m.t === 'bye') this.lose(link);
  }

  fastMessage(link, d) { link.heard = now(); if (link.player && Array.isArray(d)) this.on.cars?.(d.slice(0, 1), link.player.id); }

  checkLinks() {
    const limit = QUIET_LIMIT[this.racing ? 'race' : 'lobby'];
    for (const link of [...this.links.values()]) if (now() - link.heard > limit) { this.lose(link); link.conn.close(); }
  }

  lose(link) {
    if (!this.links.delete(link.conn) || !link.player) return;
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
  sendCars(list) { for (const link of this.links.values()) if (link.player) this.sendFast(link, list); }
  sendEvents(list) { this.send({ t: 'ev', list }); }

  leave() { this.send({ t: 'bye' }); this.close(); }
}

export class GuestRoom extends Room {
  static async join(code, profile, on) {
    const Peer = await loadPeer(), room = new GuestRoom(profile, on);
    room.isHost = false; room.code = code;
    try { await room.start(Peer); } catch (error) { room.close(); throw error; }
    return room;
  }

  start(Peer) {
    this.peer = new Peer(peerOptions());
    return new Promise((done, fail) => {
      const late = setTimeout(() => fail(new Error('timeout')), 18000);
      const stop = e => { clearTimeout(late); if (this.me) this.lost(); else fail(e); };
      this.peer.on('error', stop);
      this.peer.on('open', () => {
        const conn = this.peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json' });
        this.link = { conn, heard: now() };
        conn.on('open', () => {
          this.openFast(this.link);
          conn.send({ t: 'hello', v: VERSION, ...this.profile, board: this.on.shareBoard?.() });
          this.ping(); this.beat = setInterval(() => this.ping(), 1000);
        });
        conn.on('data', m => {
          this.link.heard = now();
          if (m?.t === 'welcome') { this.me = m.id; clearTimeout(late); this.on.board?.(m.board); done(); }
          else if (m?.t === 'no') stop(new Error(m.why));
          else if (m) this.message(m);
        });
        conn.on('close', () => stop(new Error('closed'))); conn.on('error', stop);
      });
    });
  }

  ping() {
    if (!this.link.conn.open) return;
    this.link.conn.send({ t: 'ping', c: now() });
    if (now() - this.link.heard > 12000) this.lost();
  }

  message(m) {
    switch (m.t) {
      case 'pong': {
        // The quickest round trip gives the truest idea of the host's clock.
        const trip = now() - m.c;
        this.bestPing = Math.min(this.bestPing * 1.02, 1e6);
        if (trip <= this.bestPing) { this.bestPing = trip; this.offset = m.h + trip / 2 - now(); }
        break;
      }
      case 'fast': this.fastMessage(this.link, m.d); break;
      case 'lobby': if (Array.isArray(m.players)) { this.players = m.players.map(p => ({ ...cleanProfile(p), id: String(p.id), ready: Boolean(p.ready), wins: Number(p.wins) || 0 })); this.settings = m.settings; this.racing = m.racing; this.on.lobby?.(); } break;
      case 'setup': this.on.setup?.(m.setup); break;
      case 'go': this.on.go?.(m.at); break;
      case 'ev': if (Array.isArray(m.list)) this.on.events?.(m.list); break;
      case 'left': this.on.left?.({ id: m.id }); break;
      case 'tolobby': this.on.toLobby?.(); break;
      case 'bye': this.lost('host'); break;
    }
  }
  fastMessage(link, d) { link.heard = now(); if (Array.isArray(d)) this.on.cars?.(d); }

  lost(why = 'link') { if (this.closed) return; this.close(); this.on.lost?.(why); }
  setMe(profile, ready) { this.profile = cleanProfile(profile); this.send({ t: 'me', ...this.profile, ready }); }
  send(message) { if (this.link.conn.open) this.link.conn.send(message); }
  sendCars(list) { this.sendFast(this.link, list); }
  sendEvents(list) { this.send({ t: 'ev', list }); }
  leave() { this.send({ t: 'bye' }); this.close(); }
}
