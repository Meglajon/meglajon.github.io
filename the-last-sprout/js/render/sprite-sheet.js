import { SPRITES, spriteSvg } from './sprites.js';
import { ICONS, iconSvg } from './icons.js';

const LARGEST = 176; // world units; bosses are the biggest thing we draw

/**
 * Turns the SVG drawings into canvases that are quick to draw many times a
 * frame. Each drawing also gets a white copy, shown for an instant when hit.
 */
export class SpriteSheet {
  constructor() {
    this.images = new Map();
    this.canvases = new Map();
    this.pixelsPerUnit = 0;
  }

  async load() {
    const drawings = [
      ...Object.keys(SPRITES).map((name) => [name, spriteSvg(name, 400)]),
      ...Object.keys(ICONS).map((name) => [`icon:${name}`, iconSvg(name, 400)]),
    ];
    await Promise.all(drawings.map(([name, svg]) => this.loadOne(name, svg)));
  }

  async loadOne(name, svg) {
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    await image.decode();
    this.images.set(name, image);
  }

  /** Throw away the cached canvases when the screen changes sharpness. */
  setSharpness(pixelsPerUnit) {
    if (Math.abs(pixelsPerUnit - this.pixelsPerUnit) < 0.01) return;
    this.pixelsPerUnit = pixelsPerUnit;
    this.canvases.clear();
  }

  draw(context, name, size, { white = 0 } = {}) {
    context.drawImage(this.canvasFor(name, size, false), -size / 2, -size / 2, size, size);
    if (white <= 0) return;
    const previousAlpha = context.globalAlpha;
    context.globalAlpha = previousAlpha * white;
    context.drawImage(this.canvasFor(name, size, true), -size / 2, -size / 2, size, size);
    context.globalAlpha = previousAlpha;
  }

  canvasFor(name, size, white) {
    const pixels = Math.ceil(Math.min(size, LARGEST) * this.pixelsPerUnit);
    const key = `${name}|${pixels}|${white}`;
    if (!this.canvases.has(key)) this.canvases.set(key, this.paint(name, pixels, white));
    return this.canvases.get(key);
  }

  paint(name, pixels, white) {
    const canvas = document.createElement('canvas');
    canvas.width = pixels;
    canvas.height = pixels;
    const context = canvas.getContext('2d');
    context.drawImage(this.images.get(name), 0, 0, pixels, pixels);
    if (white) {
      context.globalCompositeOperation = 'source-in';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, pixels, pixels);
    }
    return canvas;
  }
}
