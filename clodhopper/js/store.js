// What this phone or computer remembers: your tracks, best times and settings.
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('clodhopper.' + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem('clodhopper.' + key, JSON.stringify(value)); return true; } catch { return false; } };

// Stars do not change the ground, so times are kept without them.
export const rideKey = layout => layout.replace(/\*\d+/g, '');

const mine = read('mine', []), friends = read('friends', []), bests = read('bests', {}), settings = read('settings', {});
const extras = read('extras', {}), rivals = read('rivals', {});   // stars and medals; friends' times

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
  const at = friends.findIndex(t => rideKey(t.layout) === rideKey(track.layout));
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
export const best = layout => bests[rideKey(layout)] || 0;
export const bestRide = layout => read('ride.' + rideKey(layout), null);
export function saveBest(layout, time, path) {
  const key = rideKey(layout); bests[key] = time; write('bests', bests); write('ride.' + key, path);
}
export const extra = layout => extras[rideKey(layout)] || {};
export function saveExtra(layout, stars, medal) {
  const had = extra(layout), rank = [undefined, null, 'bronze', 'silver', 'gold'];
  extras[rideKey(layout)] = { stars: Math.max(had.stars || 0, stars), medal: rank.indexOf(medal) > rank.indexOf(had.medal) ? medal : had.medal };
  write('extras', extras);
}
export const medalCount = () => Object.values(extras).filter(e => e.medal).length;
// The times friends have sent for a track, quickest first.
export function addRival(layout, name, time) {
  if (!name || !time) return;
  const board = rivals[rideKey(layout)] ??= [], had = board.find(r => r.name === name);
  if (had) had.time = Math.min(had.time, time); else board.push({ name, time });
  board.sort((a, b) => a.time - b.time); board.length = Math.min(board.length, 12);
  write('rivals', rivals);
}
export const rivalsOn = layout => rivals[rideKey(layout)] || [];
export const setting = (key, fallback) => settings[key] ?? fallback;
export function setSetting(key, value) { settings[key] = value; write('settings', settings); }
