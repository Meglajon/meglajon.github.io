export const TAU = Math.PI * 2;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const lerp = (from, to, amount) => from + (to - from) * amount;

export const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** The shortest signed turn from one angle to another. */
export function angleDifference(from, to) {
  const difference = (to - from) % TAU;
  if (difference > Math.PI) return difference - TAU;
  if (difference < -Math.PI) return difference + TAU;
  return difference;
}

export function turnTowards(angle, target, maxTurn) {
  return angle + clamp(angleDifference(angle, target), -maxTurn, maxTurn);
}
