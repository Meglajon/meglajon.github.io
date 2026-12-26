// Packing tracks into links, and reading shared ones back safely.
import { readLayout } from './track.js';
import { THEMES } from './scenery.js';

export const OWNER = 'Meglajon', REPO = 'meglajon.github.io', FOLDER = 'clodhopper/tracks';
export const HOME = 'https://meglajon.github.io/clodhopper/';

const words = (text, max) => String(text ?? '').normalize('NFC')
  .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);

// Anything from outside goes through here. Returns null unless it is a real track.
export function cleanTrack(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const pieces = readLayout(raw.layout);
  if (!pieces || !pieces.length) return null;
  const time = Number(raw.time);
  return {
    name: words(raw.name, 28) || 'Unnamed track', author: words(raw.author, 20),
    theme: Object.hasOwn(THEMES, raw.theme) ? raw.theme : 'farm', layout: raw.layout,
    time: time > 1 && time < 3600 ? Math.round(time * 100) / 100 : 0,
    rider: words(raw.rider, 20), ghost: unpackRide(raw.ghost) ? raw.ghost : '',
  };
}

// A ride is squeezed to a few hundred letters: small steps between points, one byte each.
const toText = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBytes = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));
const START = [4, 0.8, 0];

export function packRide(path) {
  const points = Math.floor((path?.length || 0) / 3); if (points < 4) return '';
  const every = Math.max(2, Math.ceil(points / 210)), size = 0.022 * every, bytes = [every], at = [...START];
  for (let i = 0; i < points; i += every) for (let k = 0; k < 3; k++) {
    const step = Math.max(-127, Math.min(127, Math.round((path[i * 3 + k] - at[k]) / size)));
    at[k] += step * size; bytes.push(step & 255);
  }
  return toText(bytes);
}
export function unpackRide(text) {
  try {
    if (typeof text !== 'string' || !text || text.length > 1100) return null;
    const bytes = toBytes(text), every = bytes[0], size = 0.022 * every, count = Math.floor((bytes.length - 1) / 3);
    if (every < 2 || every > 60 || count < 2) return null;
    const at = [...START], points = [];
    for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) at[k] += (bytes[1 + i * 3 + k] << 24 >> 24) * size; points.push([...at]); }
    // Smooth curve back through the points, at the game's usual spacing
    const path = [];
    for (let i = 0; i < count - 1; i++) for (let j = 0; j < every; j++) for (let k = 0; k < 3; k++) {
      const t = j / every, p0 = (points[i - 1] || points[i])[k], p1 = points[i][k], p2 = points[i + 1][k], p3 = (points[i + 2] || points[i + 1])[k];
      path.push(p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))));
    }
    return path;
  } catch { return null; }
}

export function packTrack(t) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, t.name, t.author || '', t.theme, t.layout, t.time || 0, t.rider || '', t.ghost || '']));
  return toText(bytes);
}

// Takes a bare code or a whole link.
export function unpackTrack(text) {
  try {
    const code = String(text).trim().split('#t=').pop();
    if (code.length > 9000) return null;
    const bytes = toBytes(code);
    const [version, name, author, theme, layout, time, rider, ghost] = JSON.parse(new TextDecoder().decode(bytes));
    return version === 1 ? cleanTrack({ name, author, theme, layout, time, rider, ghost }) : null;
  } catch { return null; }
}

export const trackLink = t => HOME + '#t=' + packTrack(t);

// Opens GitHub's "new file" page with the track already filled in.
export function githubLink(t) {
  const slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'track';
  const file = `${slug}-${Math.abs([...t.layout].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36).slice(0, 4)}.json`;
  const body = JSON.stringify({ name: t.name, author: t.author, theme: t.theme, time: t.time, layout: t.layout, rider: t.rider || undefined, ghost: t.ghost || undefined }, null, 2) + '\n';
  return `https://github.com/${OWNER}/${REPO}/new/main/${FOLDER}?filename=${encodeURIComponent(file)}&value=${encodeURIComponent(body)}`;
}

export async function sharedTracks() {
  const list = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${FOLDER}`);
  if (!list.ok) throw new Error('GitHub said ' + list.status);
  const files = (await list.json()).filter(f => f.type === 'file' && f.name.endsWith('.json')).slice(0, 200);
  const tracks = await Promise.all(files.map(async f => {
    try {
      const reply = await fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/main/${FOLDER}/${encodeURIComponent(f.name)}`);
      const t = reply.ok ? cleanTrack(await reply.json()) : null;
      return t && { ...t, id: 'gh-' + f.name };
    } catch { return null; }
  }));
  return tracks.filter(Boolean);
}
