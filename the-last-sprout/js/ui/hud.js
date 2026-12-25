import { LAST_STAND } from '../config.js';
import { ENEMIES } from '../data/enemies.js';
import { GIFT_TYPES } from '../data/gifts.js';
import { iconSvg } from '../render/icons.js';
import { spriteSvg } from '../render/sprites.js';
import { formatTime } from './format.js';

const BANNER_SECONDS = 2.8;
const HEARTS_SHOWN = 3;

const byId = (id) => document.getElementById(id);

/** The band across the top, plus everything that floats over the garden. */
export class Hud {
  constructor() {
    this.parts = {
      level: byId('level-number'),
      chapter: byId('chapter-name'),
      time: byId('time'),
      health: byId('health'),
      healthFill: byId('health-fill'),
      healthFigure: byId('health-figure'),
      lives: byId('lives'),
      glow: byId('danger-glow'),
      boosts: byId('boosts'),
      globe: byId('globe-button'),
      banner: byId('banner'),
    };
    this.shown = {};
    this.bannerSeconds = 0;
    this.bannerQueue = [];
    byId('globe-picture').innerHTML = iconSvg('globe');
  }

  /** Runs `write` only when the value differs from what is already on screen. */
  show(key, value, write) {
    if (this.shown[key] === value) return;
    this.shown[key] = value;
    write(value);
  }

  update(world, chapter, seconds) {
    const { parts } = this;
    const { stats } = world;
    const health = Math.ceil(stats.hp);
    const fullHealth = Math.round(stats.maxHp);
    const isLow = world.healthShare <= LAST_STAND.threshold;

    this.show('level', `Level ${world.level}`, (text) => { parts.level.textContent = text; });
    this.show('chapter', chapter.name, (text) => { parts.chapter.textContent = text; });
    this.show('time', formatTime(world.secondsSurvived), (text) => { parts.time.textContent = text; });

    this.show('health', `${health} / ${fullHealth}`, (text) => {
      parts.healthFigure.textContent = text;
      parts.healthFill.style.clipPath = `inset(0 ${100 - Math.max(0, world.healthShare) * 100}% 0 0)`;
      parts.health.setAttribute('aria-valuenow', health);
      parts.health.setAttribute('aria-valuemax', fullHealth);
    });
    this.show('low', isLow, (low) => parts.health.classList.toggle('is-low', low));
    this.show('lives', stats.lives, (lives) => { parts.lives.innerHTML = heartsFor(lives); });

    const glow = isLow ? 0.75 + Math.sin(performance.now() / 135) * 0.25 : Math.max(0, world.danger - 0.55);
    this.show('glow', glow.toFixed(2), (opacity) => { parts.glow.style.opacity = opacity; });

    this.updateGlobe(world);
    this.updateBoosts(world);
    this.updateBanner(seconds);
  }

  updateGlobe({ globeCharge }) {
    const { globe } = this.parts;
    this.show('globe', globeCharge.toFixed(2), (charge) => {
      globe.style.setProperty('--charge', charge);
      globe.classList.toggle('is-ready', globeCharge >= 1);
      globe.disabled = globeCharge < 1;
    });
  }

  updateBoosts({ boosts }) {
    const running = Object.entries(boosts).map(([type, left]) => [type, Math.ceil(left)]);
    this.show('boosts', JSON.stringify(running), () => {
      this.parts.boosts.innerHTML = running
        .map(([type, left]) => `<li>${iconSvg(GIFT_TYPES[type].icon)}${GIFT_TYPES[type].name} ${left}s</li>`)
        .join('');
    });
  }

  // ---------------------------------------------------------------- Banners

  announceLevel(level, chapter) {
    const note = level === 1 ? 'Hold anywhere to aim and fire' : chapter.name;
    this.queueBanner(`<span><b>Level ${level}</b>${note}</span>`);
  }

  announceEnemy(type) {
    const { name, warning, boss } = ENEMIES[type];
    this.queueBanner(`${spriteSvg(type)}<span><b>${boss ? name : `New: ${name}`}</b>${warning}</span>`);
  }

  queueBanner(html) {
    this.bannerQueue.push(html);
  }

  clearBanners() {
    this.bannerQueue = [];
    this.bannerSeconds = 0;
    this.parts.banner.classList.remove('is-showing');
  }

  updateBanner(seconds) {
    this.bannerSeconds -= seconds;
    if (this.bannerSeconds > 0) return;
    const next = this.bannerQueue.shift();
    if (next) {
      this.parts.banner.innerHTML = next;
      this.bannerSeconds = BANNER_SECONDS;
    }
    this.parts.banner.classList.toggle('is-showing', Boolean(next));
  }
}

function heartsFor(lives) {
  if (lives > HEARTS_SHOWN) return `${iconSvg('heart')} ${lives}`;
  return iconSvg('heart').repeat(lives);
}
