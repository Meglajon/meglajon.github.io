export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = (v, n) => ((v % n) + n) % n;
export const angleGap = (from, to) => wrap(to - from + Math.PI, TAU) - Math.PI;
export const smooth = t => t * t * (3 - 2 * t);

// A small repeatable random number maker, so every phone in a race sees the same thing.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function insidePolygon(points, x, z) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i], [xj, zj] = points[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// A rectangle with rounded corners, as a list of points.
export function roundedRect(x0, z0, x1, z1, r = 6, steps = 6) {
  const corners = [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]];
  return corners.flatMap(([cx, cz, from]) => Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + (i / steps) * (Math.PI / 2);
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  }));
}

export function ellipse(cx, cz, rx, rz, steps = 48) {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * TAU;
    return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
  });
}
