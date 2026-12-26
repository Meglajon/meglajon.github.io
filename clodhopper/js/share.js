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
  };
}

export function packTrack(t) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, t.name, t.author || '', t.theme, t.layout, t.time || 0]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Takes a bare code or a whole link.
export function unpackTrack(text) {
  try {
    const code = String(text).trim().split('#t=').pop();
    if (code.length > 4000) return null;
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));
    const [version, name, author, theme, layout, time] = JSON.parse(new TextDecoder().decode(bytes));
    return version === 1 ? cleanTrack({ name, author, theme, layout, time }) : null;
  } catch { return null; }
}

export const trackLink = t => HOME + '#t=' + packTrack(t);

// Opens GitHub's "new file" page with the track already filled in.
export function githubLink(t) {
  const slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'track';
  const file = `${slug}-${Math.abs([...t.layout].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36).slice(0, 4)}.json`;
  const body = JSON.stringify({ name: t.name, author: t.author, theme: t.theme, time: t.time, layout: t.layout }, null, 2) + '\n';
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
