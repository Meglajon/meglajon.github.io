import { TOWER } from '../config.js';
import { TAU } from '../engine/maths.js';

/** A small repeatable random source, so the trees stay put on every redraw. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * Paints the snowy garden once into its own canvas. It is only repainted when
 * the chapter or the window size changes.
 */
export function paintBackdrop({ width, height, ground, pixelsPerUnit, chapter, sprites }) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * pixelsPerUnit);
  canvas.height = Math.ceil(height * pixelsPerUnit);
  const context = canvas.getContext('2d');
  context.scale(pixelsPerUnit, pixelsPerUnit);
  context.translate(width / 2, height - ground);

  const garden = {
    context, width, height, sky: chapter.sky, random: seededRandom(2512),
    top: ground - height, bottom: ground,
  };
  paintSnow(garden);
  paintDrifts(garden);
  paintSparkles(garden);
  paintLine(garden);
  paintTrees(garden, sprites);
  paintFence(garden);
  return canvas;
}

function paintSnow({ context, width, height, top, sky }) {
  const light = context.createRadialGradient(0, 0, 30, 0, 0, Math.max(-top, width / 2) * 1.08);
  light.addColorStop(0, sky.near);
  light.addColorStop(0.45, sky.middle);
  light.addColorStop(1, sky.far);
  context.fillStyle = light;
  context.fillRect(-width / 2, top, width, height);
}

function paintDrifts({ context, width, height, top, sky, random }) {
  context.lineCap = 'round';
  for (let index = 0; index < 34; index += 1) {
    const x = (random() - 0.5) * width;
    const y = top + random() * height;
    const length = 40 + random() * 90;
    if (Math.hypot(x, y) < TOWER.lineRadius * 0.8) continue;

    context.globalAlpha = 0.22;
    context.strokeStyle = sky.shade;
    context.lineWidth = 5;
    curve(context, x, y, length);
    context.globalAlpha = 0.5;
    context.strokeStyle = '#fff';
    context.lineWidth = 4;
    curve(context, x, y - 6, length);
  }
  context.globalAlpha = 1;
}

function curve(context, x, y, length) {
  context.beginPath();
  context.moveTo(x - length / 2, y);
  context.quadraticCurveTo(x, y - 18, x + length / 2, y);
  context.stroke();
}

function paintSparkles({ context, width, height, top, random }) {
  context.fillStyle = '#fff';
  for (let index = 0; index < 130; index += 1) {
    context.globalAlpha = 0.35 + random() * 0.5;
    context.beginPath();
    context.arc((random() - 0.5) * width, top + random() * height, 0.8 + random() * 1.6, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;
}

/** The line of trodden snow that separates "near" from "far". */
function paintLine({ context, sky }) {
  context.lineCap = 'round';
  context.setLineDash([2, 17]);
  context.lineWidth = 8;
  context.strokeStyle = sky.shade;
  context.globalAlpha = 0.45;
  arc(context, 0);
  context.lineWidth = 6;
  context.strokeStyle = '#fff';
  context.globalAlpha = 0.9;
  arc(context, -2);
  context.setLineDash([]);
  context.globalAlpha = 1;
}

function arc(context, shift) {
  context.beginPath();
  context.arc(0, shift, TOWER.lineRadius, Math.PI, TAU);
  context.stroke();
}

/** Trees crowd the far corners, where the visitors come from. */
function paintTrees({ context, width, height, top, sky, random }, sprites) {
  const trees = [];
  for (const side of [-1, 1]) {
    for (let index = 0; index < 9; index += 1) {
      const along = random() * 230;
      const across = random() * Math.max(10, 90 - along * 0.4);
      trees.push({
        x: side * (width / 2 - across + 10),
        y: top + along,
        size: 84 + random() * 46,
      });
    }
  }

  trees.sort((a, b) => a.y - b.y);
  for (const { x, y, size } of trees) {
    context.save();
    context.translate(x, y);
    sprites.draw(context, 'tree', size);
    context.restore();
  }
  if (sky.tree) shadeFarEnd({ context, width, height, top }, sky.tree);
}

function shadeFarEnd({ context, width, height, top }, strength) {
  const night = context.createLinearGradient(0, top, 0, 0);
  night.addColorStop(0, `rgba(28, 38, 92, ${strength + 0.25})`);
  night.addColorStop(1, 'rgba(28, 38, 92, 0)');
  context.fillStyle = night;
  context.fillRect(-width / 2, top, width, height);
}

/** A candy cane fence either side of the tower: this far and no further. */
function paintFence({ context, width, bottom }) {
  const base = 62;
  context.fillStyle = '#e6eefb';
  context.fillRect(-width / 2, base - 4, width, bottom - base + 4);
  context.strokeStyle = 'rgba(35, 48, 92, 0.12)';
  context.lineWidth = 3;
  context.strokeRect(-width / 2 - 5, base - 4, width + 10, bottom);

  for (let x = 78; x < width / 2 + 20; x += 27) {
    for (const side of [-1, 1]) paintCane(context, side * x, base, side);
  }
}

function paintCane(context, x, base, side) {
  const shape = new Path2D(
    `M${x} ${base}V${base - 34}q0-11 ${side * 9}-11t${side * 9} 11`,
  );
  context.lineCap = 'round';
  context.lineWidth = 9;
  context.strokeStyle = 'rgba(35, 48, 92, 0.25)';
  context.stroke(shape);
  context.lineWidth = 7;
  context.strokeStyle = '#fff';
  context.stroke(shape);
  context.lineCap = 'butt';
  context.setLineDash([6, 7]);
  context.strokeStyle = '#d11f3a';
  context.stroke(shape);
  context.setLineDash([]);
}
