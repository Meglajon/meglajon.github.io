// Colours and roadside scenery for each setting.
export const THEMES = {
  farm: { name: 'Farm', sky: ['#4fbbdb', '#c9ecef'], far: '#8fc7a4', near: '#5fa05a', soil: '#a04a22', deep: '#7a3216', deeper: '#54200d', edge: '#d98a4a', tuft: '#5f9a2e', sun: '#fff6c9' },
  beach: { name: 'Beach', sky: ['#45b3d8', '#fbe6bf'], far: '#3f97b5', near: '#e2bd78', soil: '#dba557', deep: '#bd8339', deeper: '#946028', edge: '#f7dc9c', tuft: '#8aa04a', sun: '#fffbe0' },
  forest: { name: 'Forest', sky: ['#f0a968', '#fbe3b0'], far: '#8a8a63', near: '#3f6646', soil: '#8a4a2a', deep: '#643019', deeper: '#43200f', edge: '#c07f4c', tuft: '#4d7a35', sun: '#fff3cf' },
  night: { name: 'Night', sky: ['#1a1230', '#5a2f5c'], far: '#34204a', near: '#24163a', soil: '#8c4526', deep: '#5c2816', deeper: '#3a170c', edge: '#d58a52', tuft: '#5b6a35', sun: '#f3ecff' },
};

export const chance = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const shape = (c, colour, points) => {
  c.fillStyle = colour; c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
};
const disc = (c, colour, x, y, r) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function pine(c, k) {
  const h = 4 + k * 4;
  c.fillStyle = '#4a2a18'; c.fillRect(-0.16, 0, 0.32, 1.4);
  for (let i = 0; i < 4; i++) {
    const y = 0.8 + i * h * 0.21, w = (1 - i * 0.2) * (1.3 + k * 0.6);
    shape(c, '#2c5a3c', [[-w, y], [0, y + h * 0.36], [w, y]]);
    shape(c, '#3f7a4c', [[-w, y], [0, y + h * 0.36], [-w * 0.1, y]]);
  }
}
function oak(c, k) {
  c.fillStyle = '#5b3520'; c.fillRect(-0.22, 0, 0.44, 2.4);
  for (const [x, y, r] of [[-1, 3, 1.1], [1, 3.1, 1.2], [0, 4, 1.4], [0.1, 2.7, 1.2]]) disc(c, '#3f7d33', x, y + k, r);
  for (const [x, y, r] of [[-1.1, 3.4, 0.6], [-0.3, 4.5, 0.8], [0.8, 3.6, 0.5]]) disc(c, '#62a03f', x, y + k, r);
  c.fillStyle = '#5b3520'; c.fillRect(-0.16, 1.5, 0.32, 1 + k);
}
function bale(c, k) {
  disc(c, '#d9a63a', 0, 0.72, 0.8); disc(c, '#f0c65c', -0.06, 0.76, 0.64);
  c.strokeStyle = '#b9832a'; c.lineWidth = 0.06;
  for (const r of [0.2, 0.36, 0.52]) { c.beginPath(); c.arc(-0.06, 0.76, r, k * 6, k * 6 + 5); c.stroke(); }
}
function barn(c) {
  shape(c, '#b23a26', [[-3, 0], [-3, 3], [-1.9, 4.5], [0, 5.2], [1.9, 4.5], [3, 3], [3, 0]]);
  shape(c, '#5a2418', [[-3.3, 2.8], [-2.05, 4.7], [0, 5.5], [2.05, 4.7], [3.3, 2.8], [3, 2.8], [1.85, 4.4], [0, 5.1], [-1.85, 4.4], [-3, 2.8]]);
  c.fillStyle = '#f6e7cf'; c.fillRect(-1, 0, 2, 2.3); c.fillStyle = '#b23a26'; c.fillRect(-0.85, 0, 0.78, 2.15); c.fillRect(0.07, 0, 0.78, 2.15);
  c.fillStyle = '#f6e7cf'; c.fillRect(-0.45, 3, 0.9, 0.8);
}
function hut(c, k) {
  const colour = ['#e2574c', '#2f8fae', '#f0b63c', '#4d9b76'][Math.floor(k * 4)];
  c.fillStyle = colour; c.fillRect(-1, 0, 2, 2);
  c.fillStyle = '#fff8ec'; for (let i = -1; i < 1; i += 0.5) c.fillRect(i, 0, 0.25, 2);
  shape(c, colour, [[-1.25, 1.95], [0, 3], [1.25, 1.95]]);
  c.fillStyle = '#7a4a2a'; c.fillRect(-0.32, 0, 0.64, 1.4);
}
function palmGrass(c, k) {
  c.strokeStyle = '#7f9a4a'; c.lineWidth = 0.08;
  for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 0.12, 0.7, i * 0.32, 0.9 + k * 0.5); c.stroke(); }
}
function lamp(c) {
  c.fillStyle = '#0f0a1c'; c.fillRect(-0.12, 0, 0.24, 8); c.fillRect(-1.1, 7.6, 2.2, 0.9);
  for (const x of [-0.75, -0.25, 0.25, 0.75]) disc(c, '#fffbe0', x, 8.05, 0.2);
  const glow = c.createLinearGradient(0, 8, 0, 0);
  glow.addColorStop(0, '#fff6c955'); glow.addColorStop(1, '#fff6c900');
  shape(c, glow, [[-1, 7.8], [1, 7.8], [5, 0], [-5, 0]]);
}
function crowd(c, k) {
  for (let i = 0; i < 7; i++) {
    const x = i * 0.62 - 1.9, up = chance(k * 99 + i);
    const colour = ['#e2574c', '#e4f222', '#3fa7c4', '#f2f2f2', '#f0b63c'][Math.floor(up * 5)];
    c.fillStyle = colour; c.fillRect(x - 0.2, 0.7, 0.4, 0.8 + up * 0.2);
    disc(c, ['#e8b48c', '#8d5a3a', '#c98c62'][i % 3], x, 1.72 + up * 0.2, 0.17);
  }
  c.fillStyle = '#fff8ec'; c.fillRect(-2.4, 0, 4.8, 0.85); c.fillStyle = '#c4562a'; c.fillRect(-2.4, 0.3, 4.8, 0.25);
}

const SETS = {
  farm: [oak, bale, oak, bale, crowd, oak, bale, barn, oak, crowd, bale, oak], beach: [hut, palmGrass, hut, palmGrass, crowd, palmGrass],
  forest: [pine, pine, pine, crowd, pine, bale], night: [lamp, crowd, bale, crowd, pine],
};

export function roadside(theme, i) {
  const set = SETS[theme], k = chance(i);
  return { x: i * 7 + chance(i + 50) * 4, draw: set[Math.floor(chance(i + 200) * set.length)], k };
}
