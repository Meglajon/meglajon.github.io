// The way round awkward Wi-Fi. Many routers won't let two phones talk to each other, even
// on the same network. When that happens, messages go out to a free public message service
// and back again instead. It speaks MQTT, a small well-known protocol; only the few parts
// needed here are written out below.
//
// These services are shared and public, so nothing private is ever sent: just nicknames,
// cars and lap times. Everything that arrives is checked before use (see clean.js).

const SERVICES = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const KEEP_ALIVE = 20;                      // seconds
const encode = new TextEncoder(), decode = new TextDecoder();

function services() {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('relay');
  return local ? local.split(',') : SERVICES;
}
export const roomTopic = code => `crumbs-and-chrome/2/${code}`;

const text = s => { const b = encode.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(kind, ...parts) {
  const size = parts.reduce((n, p) => n + p.length, 0), head = [kind];
  let left = size;
  do { head.push((left % 128) | (left > 127 ? 128 : 0)); left = Math.floor(left / 128); } while (left);
  const out = new Uint8Array(head.length + size);
  out.set(head);
  let at = head.length;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// Splits what has arrived into whole packets. Returns [packets, bytes left over].
export function unwrap(bytes) {
  const found = [];
  let at = 0;
  for (;;) {
    let size = 0, scale = 1, n = at + 1;
    for (;;) {
      if (n >= bytes.length) return [found, bytes.slice(at)];
      size += (bytes[n] & 127) * scale; scale *= 128;
      if (!(bytes[n++] & 128)) break;
    }
    if (n + size > bytes.length) return [found, bytes.slice(at)];
    const kind = bytes[at] >> 4, body = bytes.subarray(n, n + size);
    if (kind === 3) { const t = (body[0] << 8) | body[1]; found.push({ kind, topic: decode.decode(body.subarray(2, 2 + t)), message: decode.decode(body.subarray(2 + t)) }); }
    else found.push({ kind, body });
    at = n + size;
  }
}

// One connection to one service. It reconnects by itself until told to stop.
class Line {
  constructor(url, topics, { last, ready, message }) {
    Object.assign(this, { url, topics, last, ready, message, up: false, stopped: false });
    this.dial();
  }
  dial() {
    if (this.stopped) return;
    let ws;
    try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { this.again(); return; }
    ws.binaryType = 'arraybuffer';
    let rest = new Uint8Array(0);
    ws.onopen = () => {
      const id = `cc${Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(36)).join('')}`.slice(0, 22);
      const will = this.last ? [...text(this.last[0]), ...text(JSON.stringify(this.last[1]))] : [];
      ws.send(packet(0x10, [...text('MQTT'), 4, this.last ? 6 : 2, 0, KEEP_ALIVE], text(id), will));
    };
    ws.onmessage = e => {
      const bytes = new Uint8Array(rest.length + e.data.byteLength); bytes.set(rest); bytes.set(new Uint8Array(e.data), rest.length);
      let packets; [packets, rest] = unwrap(bytes);
      for (const p of packets) {
        if (p.kind === 2) { if (p.body[1] === 0) ws.send(packet(0x82, [0, 1], ...this.topics.map(t => [...text(t), 0]))); else ws.close(); }
        else if (p.kind === 9) { this.up = true; clearInterval(this.beat); this.beat = setInterval(() => { if (ws.readyState === 1) ws.send(packet(0xc0)); }, KEEP_ALIVE * 500); this.ready?.(); }
        else if (p.kind === 3) { let m; try { m = JSON.parse(p.message); } catch { continue; } if (m && typeof m === 'object') this.message(m, p.topic); }
      }
    };
    ws.onclose = () => { this.up = false; clearInterval(this.beat); this.again(); };
  }
  again() { if (!this.stopped) { clearTimeout(this.retry); this.retry = setTimeout(() => this.dial(), 2500); } }
  send(topic, data) { if (this.up && this.ws.readyState === 1 && this.ws.bufferedAmount < 200000) this.ws.send(packet(0x30, text(topic), encode.encode(JSON.stringify(data)))); }
  stop() { this.stopped = true; clearTimeout(this.retry); clearInterval(this.beat); if (this.ws?.readyState === 1) { this.ws.send(packet(0xe0)); this.ws.close(); } else this.ws?.close(); }
}

// Looks enough like a PeerJS connection for room.js to treat both the same.
class RelayConn {
  constructor(post, hangUp) { this.post = post; this.hangUp = hangUp; this.open = false; this.relayed = true; this.calls = {}; }
  on(type, act) { (this.calls[type] ||= []).push(act); }
  tell(type, data) { for (const act of this.calls[type] || []) act(data); }
  send(m) { this.post(m); }
  close() { if (this.closed) return; this.closed = true; this.open = false; this.hangUp?.(); }
}

// The host listens on every service, so a guest can come in through whichever one works.
export class HostRelay {
  constructor(code, { ready, guest }) {
    this.base = roomTopic(code); this.conns = new Map();
    this.lines = services().map(url => {
      const line = new Line(url, [`${this.base}/h`], { ready, message: m => {
        if (typeof m.g !== 'string' || !/^[a-z0-9]{6,24}$/.test(m.g) || !m.m) return;
        const key = `${url} ${m.g}`;
        let conn = this.conns.get(key);
        if (!conn) {
          if (this.conns.size > 40 || m.m.t !== 'hello') return;
          conn = new RelayConn(data => line.send(`${this.base}/g/${m.g}`, data), () => this.conns.delete(key));
          conn.line = line; this.conns.set(key, conn);
          guest(conn); conn.open = true; conn.tell('open');
        }
        conn.tell('data', m.m);
      } });
      return line;
    });
  }
  // Car positions are the same for everyone, so they are posted once for all to read.
  shout(lines, data) { for (const line of lines) line.send(`${this.base}/all`, data); }
  stop() { this.lines.forEach(l => l.stop()); }
}

export function guestRelays(code) {
  const base = roomTopic(code);
  return services().map(url => {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(10)), v => (v % 36).toString(36)).join('');
    const conn = new RelayConn(m => line.send(`${base}/h`, { g: id, m }), () => line.stop());
    const line = new Line(url, [`${base}/g/${id}`, `${base}/all`], {
      last: [`${base}/h`, { g: id, m: { t: 'bye' } }],
      ready: () => { if (!conn.open) { conn.open = true; conn.tell('open'); } },
      message: m => conn.tell('data', m),
    });
    return conn;
  });
}
