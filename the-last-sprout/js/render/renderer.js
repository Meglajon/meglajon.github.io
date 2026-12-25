import { VIEW, TOWER, GIFTS, HELPERS } from '../config.js';
import { GIFT_TYPES } from '../data/gifts.js';
import { fairyLightPositions } from '../engine/tower.js';
import { clamp, TAU } from '../engine/maths.js';
import { paintBackdrop } from './backdrop.js';

const DISPLAY_FONT = '"Lilita One", "Arial Black", sans-serif';
const BODY_FONT = '700 {size}px Nunito, system-ui, sans-serif';
const LIGHT_COLOURS = ['#ff5a6e', '#ffd24a', '#4fb8ff', '#7be07b'];
const SNOWFLAKES = 70;
const MAX_SHARPNESS = 2;

/** Draws a World onto the canvas. It reads the game but never changes it. */
export class Renderer {
  constructor({ canvas, sprites, effects }) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.sprites = sprites;
    this.effects = effects;
    this.clock = 0;
    this.backdropKey = '';
    this.snowflakes = Array.from({ length: effects.calm ? 0 : SNOWFLAKES }, () => ({
      x: Math.random(), y: Math.random(), size: 1.5 + Math.random() * 3, drift: Math.random() * TAU,
    }));
    this.resize();
  }

  /**
   * Fits the garden to the window and returns its size in world units.
   * `liftedBy` raises the tower by some screen pixels, to clear a panel.
   */
  resize({ liftedBy = 0 } = {}) {
    const { clientWidth, clientHeight } = this.canvas;
    const sharpness = Math.min(window.devicePixelRatio || 1, MAX_SHARPNESS);
    this.scale = Math.max(0.1, Math.min(clientWidth, clientHeight) / VIEW.shortSide);
    this.pixelsPerUnit = this.scale * sharpness;
    this.width = clientWidth / this.scale;
    this.height = clientHeight / this.scale;
    this.ground = VIEW.groundBelowTower + liftedBy / this.scale;

    this.canvas.width = Math.max(1, Math.round(clientWidth * sharpness));
    this.canvas.height = Math.max(1, Math.round(clientHeight * sharpness));
    this.sprites.setSharpness(this.pixelsPerUnit);
    this.backdropKey = '';
    return this.garden;
  }

  get garden() {
    return { width: this.width, height: this.height, ground: this.ground };
  }

  /** Converts a pointer position into world units, measured from the tower. */
  toWorld({ clientX, clientY }) {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - box.left) / this.scale - this.width / 2,
      y: (clientY - box.top) / this.scale - (this.height - this.ground),
    };
  }

  draw(world, chapter, seconds) {
    this.clock += seconds;
    const { context } = this;
    const shake = this.effects.shake;
    const shakeX = shake ? Math.sin(this.clock * 71) * shake : 0;
    const shakeY = shake ? Math.cos(this.clock * 57) * shake * 0.7 : 0;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(this.backdropFor(chapter), 0, 0);
    context.scale(this.pixelsPerUnit, this.pixelsPerUnit);
    context.translate(this.width / 2 + shakeX, this.height - this.ground + shakeY);

    this.drawAimLine(world);
    this.drawEveryoneInOrder(world);
    this.drawCannon(world);
    this.drawFairyLights(world);
    for (const shot of world.shots) this.drawShot(shot);
    this.drawShields(world);
    this.effects.draw(context);
    for (const gift of world.gifts) this.drawGift(gift);
    this.effects.drawWords(context, DISPLAY_FONT);
    this.drawSnowfall(seconds);
  }

  backdropFor(chapter) {
    const key = `${chapter.name}|${this.canvas.width}|${this.canvas.height}`;
    if (key !== this.backdropKey) {
      this.backdropKey = key;
      this.backdrop = paintBackdrop({ ...this, chapter });
    }
    return this.backdrop;
  }

  // -------------------------------------------------------------- Characters

  /** Things lower down the screen are nearer, so they are drawn last. */
  drawEveryoneInOrder(world) {
    const people = [...world.enemies].sort((a, b) => a.y - b.y);
    for (const enemy of people) if (enemy.y <= 20) this.drawEnemy(world, enemy);
    this.drawTower(world);
    for (const enemy of people) if (enemy.y > 20) this.drawEnemy(world, enemy);
  }

  drawEnemy(world, enemy) {
    const { context } = this;
    const { kind, x, y, age } = enemy;
    const frozen = enemy.frozenFor > 0;
    const step = frozen ? 0 : Math.sin(age * (4 + kind.speed * 0.09));
    const windUp = enemy.mode === 'windUp' ? Math.sin(this.clock * 60) * 3 : 0;

    this.drawShadow(x, y + kind.size * 0.44, kind.size * 0.36);
    context.save();
    context.translate(x + windUp, y - Math.abs(step) * kind.size * 0.06);
    context.rotate(step * (kind.boss ? 0.04 : 0.1));
    if (x < 0) context.scale(-1, 1); // everyone faces the tower
    this.sprites.draw(context, enemy.type, kind.size, { white: enemy.flash * 0.75 });
    context.restore();

    if (frozen) this.drawIce(x, y, kind.size);
    if (enemy.burnFor > 0) this.drawFlame(x, y - kind.size * 0.4);
    if (kind.boss || enemy.hp < enemy.maxHp) this.drawHealthBar(enemy);
  }

  drawShadow(x, y, radius) {
    const { context } = this;
    context.fillStyle = 'rgba(35, 48, 92, 0.24)';
    context.beginPath();
    context.ellipse(x, y, radius, radius * 0.28, 0, 0, TAU);
    context.fill();
  }

  drawIce(x, y, size) {
    const { context } = this;
    context.fillStyle = 'rgba(169, 220, 255, 0.55)';
    context.strokeStyle = '#fff';
    context.lineWidth = 2.5;
    context.beginPath();
    context.roundRect(x - size * 0.46, y - size * 0.5, size * 0.92, size, 9);
    context.fill();
    context.stroke();
  }

  drawFlame(x, y) {
    const { context } = this;
    context.save();
    context.translate(x, y);
    this.sprites.draw(context, 'icon:flame', 22 + Math.sin(this.clock * 22) * 3);
    context.restore();
  }

  drawHealthBar({ x, y, hp, maxHp, kind }) {
    const width = kind.boss ? 110 : kind.size * 0.7;
    const height = kind.boss ? 9 : 5;
    const top = y - kind.size * 0.56 - height;
    this.drawBar(x - width / 2, top, width, height, hp / maxHp, '#e8364f');
  }

  drawBar(x, y, width, height, share, colour) {
    const { context } = this;
    context.fillStyle = '#1d1b2e';
    context.beginPath();
    context.roundRect(x - 1.5, y - 1.5, width + 3, height + 3, height);
    context.fill();
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, Math.max(height, width * clamp(share, 0, 1)), height, height);
    context.fill();
  }

  // ------------------------------------------------------------------- Tower

  drawTower(world) {
    const { context } = this;
    const { stats, tower, healthShare } = world;
    context.save();
    context.translate(0, 22);
    if (tower.invincibleFor > 0 && Math.sin(this.clock * 40) > 0) context.globalAlpha = 0.55;
    this.sprites.draw(context, 'tower', 118);
    if (healthShare < 0.6) this.sprites.draw(context, 'cracks', 118);
    if (healthShare < 0.3) this.sprites.draw(context, 'rubble', 118);
    context.restore();

    for (let robin = 0; robin < stats.robins; robin += 1) {
      const side = robin % 2 === 0 ? 1 : -1;
      context.save();
      context.translate(side * (56 + Math.floor(robin / 2) * 24), 58);
      context.scale(side, 1);
      this.sprites.draw(context, 'robin', 36);
      context.restore();
    }
  }

  drawCannon({ tower, stats }) {
    const { context } = this;
    const length = TOWER.barrelLength;
    context.save();
    context.translate(0, -6);
    for (let barrel = 0; barrel < stats.barrels; barrel += 1) {
      const spread = (barrel - (stats.barrels - 1) / 2) * TOWER.barrelSpread * 2.2;
      context.save();
      context.rotate(tower.aim + spread);
      context.translate(-tower.recoil * 7, 0);
      this.drawBarrel(length);
      context.restore();
    }
    this.disc(0, 0, 18, '#6b4329');
    this.disc(-2, -2, 14, '#8a5a36');
    this.disc(0, 0, 6, '#f3b93f');
    context.restore();
  }

  drawBarrel(length) {
    const { context } = this;
    context.fillStyle = '#1d1b2e';
    context.beginPath();
    context.roundRect(-8, -12.5, length + 13, 25, 7);
    context.fill();
    context.fillStyle = '#e8364f';
    context.fillRect(-6, -10, length + 6, 20);
    context.fillStyle = '#fff';
    for (const x of [10, 26]) context.fillRect(x, -10, 8, 20);
    context.fillStyle = 'rgba(80, 0, 30, 0.22)';
    context.fillRect(-6, 3, length + 6, 7);
    context.fillStyle = '#f3b93f';
    context.beginPath();
    context.roundRect(length - 3, -13, 10, 26, 4);
    context.fill();
  }

  disc(x, y, radius, colour) {
    const { context } = this;
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fill();
  }

  /** Shows where shots will go, more boldly while firing. */
  drawAimLine({ playerAim, isFiring, tower }) {
    if (playerAim === null) return;
    const { context } = this;
    context.save();
    context.rotate(tower.aim);
    context.setLineDash([3, 14]);
    context.lineCap = 'round';
    context.lineWidth = 4;
    context.strokeStyle = `rgba(63, 122, 20, ${isFiring ? 0.7 : 0.35})`;
    context.beginPath();
    context.moveTo(70, 0);
    context.lineTo(this.height, 0);
    context.stroke();
    context.restore();
  }

  drawFairyLights(world) {
    fairyLightPositions(world).forEach(({ x, y }, index) => {
      const colour = LIGHT_COLOURS[index % LIGHT_COLOURS.length];
      this.context.globalAlpha = 0.28;
      this.disc(x, y, HELPERS.lightRadius * 1.9, colour);
      this.context.globalAlpha = 1;
      this.disc(x, y, HELPERS.lightRadius, colour);
      this.disc(x - 4, y - 4, 4, '#fff');
    });
  }

  drawShields({ tower }) {
    const { context } = this;
    const rings = [
      ...(tower.shieldUp ? ['#4b8fdc'] : []),
      ...Array.from({ length: tower.wards }, () => '#f3b93f'),
    ];
    rings.forEach((colour, index) => {
      context.strokeStyle = colour;
      context.globalAlpha = 0.75 + Math.sin(this.clock * 4 + index) * 0.2;
      context.lineWidth = 4;
      context.setLineDash(colour === '#f3b93f' ? [10, 6] : []);
      context.beginPath();
      context.arc(0, 8, 72 + index * 8, 0, TAU);
      context.stroke();
    });
    context.setLineDash([]);
    context.globalAlpha = 1;
  }

  drawShot({ x, y, angle, small }) {
    const { context } = this;
    context.save();
    context.translate(x, y);
    context.rotate(angle + this.clock * 14);
    this.sprites.draw(context, 'sprout', small ? 14 : 22);
    context.restore();
  }

  // ---------------------------------------------------------------- Presents

  drawGift({ type, x, y, secondsLeft }) {
    const { context } = this;
    const { name, effect, icon } = GIFT_TYPES[type];
    const arrival = clamp((GIFTS.lifetime - secondsLeft) * 4, 0, 1);
    const bob = Math.sin(this.clock * 5 + x) * 3;
    const smallText = Math.max(12, 12.5 / this.scale);

    context.save();
    context.translate(x, y);
    context.globalAlpha = arrival;
    this.disc(0, 0, 44, 'rgba(255, 255, 255, 0.92)');
    context.strokeStyle = '#d11f3a';
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + TAU * (secondsLeft / GIFTS.lifetime));
    context.stroke();

    context.save();
    context.translate(0, bob - (1 - arrival) * 60);
    this.sprites.draw(context, `icon:${icon}`, 56);
    context.restore();

    context.textAlign = 'center';
    this.label(name, 0, 66, BODY_FONT.replace('{size}', smallText + 2));
    this.label(effect, 0, 68 + smallText * 1.15, BODY_FONT.replace('{size}', smallText));
    context.restore();
  }

  label(text, x, y, font) {
    const { context } = this;
    context.font = font;
    context.lineJoin = 'round';
    context.lineWidth = 5;
    context.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    context.strokeText(text, x, y);
    context.fillStyle = '#1d1b2e';
    context.fillText(text, x, y);
  }

  // ----------------------------------------------------------------- Weather

  drawSnowfall(seconds) {
    const { context, width, height, ground } = this;
    context.fillStyle = '#fff';
    context.globalAlpha = 0.85;
    for (const flake of this.snowflakes) {
      flake.y = (flake.y + seconds * (0.025 + flake.size * 0.014)) % 1;
      const sway = Math.sin(this.clock * 0.8 + flake.drift) * 14;
      context.beginPath();
      context.arc((flake.x - 0.5) * width + sway, ground - (1 - flake.y) * height, flake.size, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }
}
