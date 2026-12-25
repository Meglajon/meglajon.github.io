import { ENEMIES } from '../data/enemies.js';
import { previewUpgrade } from '../data/upgrades.js';
import { iconSvg } from '../render/icons.js';
import { spriteSvg } from '../render/sprites.js';
import { formatTime } from './format.js';

const byId = (id) => document.getElementById(id);

/** Long enough that a tap meant for the battle cannot pick an upgrade. */
const TAP_GUARD_MS = 550;

/** Shows one full-size screen at a time and reports what was pressed. */
export class Screens {
  constructor({ onPlay, onResume, onRestart, onChoose }) {
    this.onChoose = onChoose;
    this.overlays = {
      choice: byId('choice-screen'),
      paused: byId('pause-screen'),
      over: byId('over-screen'),
    };
    byId('play-button').addEventListener('click', onPlay);
    byId('again-button').addEventListener('click', onPlay);
    byId('resume-button').addEventListener('click', onResume);
    byId('restart-button').addEventListener('click', onRestart);
  }

  show(name) {
    document.body.dataset.screen = name;
    for (const [key, element] of Object.entries(this.overlays)) element.hidden = key !== name;
  }

  showTitle(bestTime) {
    byId('best-time').textContent = bestTime ? `Your best: ${formatTime(bestTime)}` : '';
    byId('play-button').disabled = false;
    this.show('title');
  }

  showChoice(world, dilemma) {
    byId('choice-level').textContent = `Level ${world.level} survived. Take one:`;
    byId('choice-question').textContent = dilemma.question;
    byId('choice-cards').innerHTML = dilemma.options
      .map((upgrade) => cardFor(upgrade, world.stats))
      .join('');
    this.show('choice');

    const openedAt = performance.now();
    this.pick = (index) => {
      if (performance.now() - openedAt < TAP_GUARD_MS || !dilemma.options[index]) return;
      this.pick = null;
      this.onChoose(dilemma, dilemma.options[index]);
    };
    [...byId('choice-cards').children].forEach((card, index) => {
      card.addEventListener('click', () => this.pick?.(index));
    });
  }

  showPaused(world) {
    const { upgradesTaken } = world;
    byId('pause-upgrades').textContent = upgradesTaken.length
      ? `So far you have: ${countRepeats(upgradesTaken)}.`
      : 'No upgrades yet. Survive this level to earn one.';
    this.show('paused');
    byId('resume-button').focus({ preventScroll: true });
  }

  showOver(world, { isBest, bestTime }) {
    const culprit = ENEMIES[world.beatenBy];
    byId('over-culprit').innerHTML = spriteSvg(world.beatenBy);
    byId('over-heading').textContent = `You lasted ${formatTime(world.secondsSurvived)}`;
    byId('over-summary').textContent = [
      `Finished off by: ${culprit.name}.`,
      isBest ? 'That is your best yet.' : `Your best is ${formatTime(bestTime)}.`,
    ].join(' ');
    byId('over-results').innerHTML = [
      ['Level', world.level],
      ['Seen off', world.enemiesBeaten],
      ['Close shaves', world.closeShaves],
    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    this.show('over');
  }
}

function cardFor(upgrade, stats) {
  const changes = previewUpgrade(stats, upgrade)
    .map(({ label, before, after }) => `
      <span class="card-change">${label} <span>${before} → <b>${after}</b></span></span>`)
    .join('');
  return `
    <button class="card">
      <span class="card-picture">${iconSvg(upgrade.icon)}</span>
      <span class="card-words">
        <span class="card-name">${upgrade.name}</span>
        <span class="card-pitch">${upgrade.pitch}</span>
        ${changes}
      </span>
    </button>`;
}

/** ['Spare life', 'Spare life', 'Robin'] becomes "Spare life x2, Robin". */
function countRepeats(names) {
  const counts = new Map();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name)).join(', ');
}
