import { ENEMIES } from '../data/enemies.js';
import { GIFT_TYPES } from '../data/gifts.js';
import { TAU } from '../engine/maths.js';

const MAX_CRUMBS = 260;
const SPROUT_LEAVES = ['#8cc63f', '#5f9a28', '#d3eda0'];

/** Crumbs, rings, floating words and screen shake: for show only. */
export class Effects {
  constructor({ calm = false } = {}) {
    this.calm = calm; // honours the "reduce motion" setting
    this.clear();
  }

  clear() {
    this.crumbs = [];
    this.rings = [];
    this.words = [];
    this.shake = 0;
  }

  react(announcement) {
    const { type, x = 0, y = 0 } = announcement;
    switch (type) {
      case 'shotLanded':
        this.burst(x, y, SPROUT_LEAVES, 3, 90);
        if (announcement.lucky) this.say(x, y - 14, 'Lucky!', '#b3152e');
        break;
      case 'enemyBeaten': {
        const { crumbs, boss } = ENEMIES[announcement.enemy];
        this.burst(x, y, crumbs, boss ? 70 : 12, boss ? 330 : 170);
        if (boss) this.jolt(16);
        if (announcement.closeShave) this.say(x, y - 24, 'Close shave!', '#1d1b2e');
        break;
      }
      case 'enemyLanded':
        this.burst(x, y, ENEMIES[announcement.enemy].crumbs, 10, 150);
        break;
      case 'explosion':
        this.ring(x, y, announcement.radius, '#ff9d2e');
        this.burst(x, y, ['#f3b93f', '#ff7a1f', '#fff'], 16, 230);
        this.jolt(5);
        break;
      case 'splash':
        this.ring(x, y, announcement.radius, '#8a4a2b', 0.22);
        break;
      case 'towerHit':
        this.jolt(Math.min(14, 4 + announcement.damage * 0.45));
        this.burst(0, 0, ['#c97a38', '#a5581f', '#fff'], 9, 190);
        break;
      case 'hitBlocked':
        this.ring(0, 0, 74, '#4b8fdc');
        this.say(0, -74, 'Blocked!', '#2f6fbd');
        break;
      case 'narrowEscape':
        this.say(0, -92, 'Hanging on!', '#b3152e', 26);
        this.ring(0, 0, 120, '#e8364f', 0.6);
        break;
      case 'blast':
        this.ring(0, 0, announcement.radius, '#fff', 0.7, 26);
        this.ring(0, 0, announcement.radius * 0.7, '#a9d4f7', 0.6, 18);
        this.burst(0, 0, ['#fff', '#dff0ff', '#a9d4f7'], 50, 420);
        this.jolt(12);
        break;
      case 'giftTaken':
        this.say(x, y - 30, GIFT_TYPES[announcement.gift].name, '#b3152e', 20);
        this.burst(x, y, ['#e8364f', '#f3b93f', '#fff'], 18, 200);
        break;
      default:
    }
  }

  burst(x, y, colours, count, speed) {
    const room = MAX_CRUMBS - this.crumbs.length;
    const total = Math.min(room, this.calm ? Math.ceil(count / 3) : count);
    for (let index = 0; index < total; index += 1) {
      const angle = Math.random() * TAU;
      const pace = speed * (0.3 + Math.random() * 0.7);
      this.crumbs.push({
        x, y,
        speedX: Math.cos(angle) * pace,
        speedY: Math.sin(angle) * pace - speed * 0.35,
        size: 2.5 + Math.random() * 4.5,
        colour: colours[index % colours.length],
        age: 0,
        life: 0.35 + Math.random() * 0.35,
      });
    }
  }

  ring(x, y, radius, colour, life = 0.4, width = 10) {
    this.rings.push({ x, y, radius, colour, life, width, age: 0 });
  }

  say(x, y, text, colour, size = 17) {
    if (this.words.length < 14) this.words.push({ x, y, text, colour, size, age: 0, life: 0.95 });
  }

  jolt(amount) {
    if (!this.calm) this.shake = Math.max(this.shake, amount);
  }

  update(seconds) {
    this.shake = Math.max(0, this.shake - seconds * 38);
    for (const crumb of this.crumbs) {
      crumb.age += seconds;
      crumb.speedY += 520 * seconds;
      crumb.x += crumb.speedX * seconds;
      crumb.y += crumb.speedY * seconds;
    }
    for (const ring of this.rings) ring.age += seconds;
    for (const word of this.words) {
      word.age += seconds;
      word.y -= 32 * seconds;
    }
    const alive = ({ age, life }) => age < life;
    this.crumbs = this.crumbs.filter(alive);
    this.rings = this.rings.filter(alive);
    this.words = this.words.filter(alive);
  }

  draw(context) {
    for (const { x, y, size, colour, age, life } of this.crumbs) {
      context.globalAlpha = 1 - age / life;
      context.fillStyle = colour;
      context.beginPath();
      context.arc(x, y, size, 0, TAU);
      context.fill();
    }
    for (const { x, y, radius, colour, width, age, life } of this.rings) {
      const progress = age / life;
      context.globalAlpha = (1 - progress) * 0.85;
      context.strokeStyle = colour;
      context.lineWidth = width * (1 - progress) + 1;
      context.beginPath();
      context.arc(x, y, radius * (1 - (1 - progress) ** 3), 0, TAU);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  drawWords(context, font) {
    context.textAlign = 'center';
    context.lineJoin = 'round';
    for (const { x, y, text, colour, size, age, life } of this.words) {
      context.globalAlpha = Math.min(1, (1 - age / life) * 2.5);
      context.font = `${size}px ${font}`;
      context.lineWidth = 5;
      context.strokeStyle = '#fff';
      context.strokeText(text, x, y);
      context.fillStyle = colour;
      context.fillText(text, x, y);
    }
    context.globalAlpha = 1;
  }
}
