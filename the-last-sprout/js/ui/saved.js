/**
 * Small things remembered in this browser. Storage can be missing or blocked,
 * so every call copes without it.
 */
const PREFIX = 'the-last-sprout:';

export function recall(key, fallback) {
  try {
    const stored = localStorage.getItem(PREFIX + key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch {
    return fallback;
  }
}

export function remember(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // The game plays perfectly well without it.
  }
}
