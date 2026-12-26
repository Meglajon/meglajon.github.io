// What this phone or computer remembers: your tracks, best times and settings.
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('clodhopper.' + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem('clodhopper.' + key, JSON.stringify(value)); return true; } catch { return false; } };

const mine = read('mine', []), friends = read('friends', []), bests = read('bests', {}), settings = read('settings', {});

export const myTracks = () => mine;
export function saveTrack(track) {
  const at = mine.findIndex(t => t.id === track.id);
  track.changed = Date.now();
  if (at < 0) mine.unshift(track); else mine[at] = track;
  return write('mine', mine);
}
export function deleteTrack(id) {
  const at = mine.findIndex(t => t.id === id);
  if (at >= 0) mine.splice(at, 1);
  write('mine', mine);
}
// Tracks opened from a friend's link, newest first.
export const friendTracks = () => friends;
export function keepFriendTrack(track) {
  const at = friends.findIndex(t => t.layout === track.layout);
  if (at >= 0) friends.splice(at, 1);
  friends.unshift({ ...track, id: 'link', friend: true });
  friends.length = Math.min(friends.length, 100);
  write('friends', friends);
}
export function dropFriendTrack(layout) {
  const at = friends.findIndex(t => t.layout === layout);
  if (at >= 0) friends.splice(at, 1);
  write('friends', friends);
}
export const best = layout => bests[layout] || 0;
export const bestRide = layout => read('ride.' + layout, null);
export function saveBest(layout, time, path) {
  bests[layout] = time; write('bests', bests); write('ride.' + layout, path);
}
export const setting = (key, fallback) => settings[key] ?? fallback;
export function setSetting(key, value) { settings[key] = value; write('settings', settings); }
