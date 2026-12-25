/**
 * The choice between levels. Each dilemma offers exactly two upgrades that are
 * meant to be worth about the same, but that win in different ways.
 *
 * An upgrade is a list of changes to the tower's stats:
 *   { stat, add }       adds to the current value
 *   { stat, multiply }  scales the current value
 * The before-and-after figures on the cards are worked out from the same list,
 * so a card can never promise something the game does not do.
 */

const percent = (value) => `${Math.round(value * 100)}%`;
const oneDecimal = (value) => value.toFixed(1).replace(/\.0$/, '');
const whole = (value) => String(Math.round(value));

export const STAT_LABELS = {
  hp: { label: 'Health', format: whole },
  maxHp: { label: 'Full health', format: whole },
  lives: { label: 'Spare lives', format: whole },
  regen: { label: 'Healing a second', format: oneDecimal },
  damageTaken: { label: 'Damage taken', format: percent },
  shieldEvery: { label: 'Shield returns', format: (value) => (value ? `${oneDecimal(value)}s` : 'none') },
  damage: { label: 'Damage', format: oneDecimal },
  fireRate: { label: 'Shots a second', format: oneDecimal },
  barrels: { label: 'Barrels', format: whole },
  pierce: { label: 'Passes through', format: whole },
  splashRadius: { label: 'Splash size', format: whole },
  critChance: { label: 'Triple damage', format: percent },
  nearBonus: { label: 'Bonus up close', format: percent },
  farBonus: { label: 'Bonus far away', format: percent },
  burnShare: { label: 'Burn', format: percent },
  freezeChance: { label: 'Freeze chance', format: percent },
  knockback: { label: 'Push', format: whole },
  robins: { label: 'Robins', format: whole },
  fairyLights: { label: 'Fairy lights', format: whole },
  deepSnow: { label: 'Slowed by', format: percent },
  giftFrequency: { label: 'Presents', format: percent },
  giftStrength: { label: 'Present power', format: percent },
  globeCharge: { label: 'Charge speed', format: percent },
  globePower: { label: 'Globe power', format: percent },
};

/** Some stats would break the game if stacked for ever. */
const STAT_LIMITS = {
  damageTaken: { min: 0.35 },
  shieldEvery: { min: 4 },
  critChance: { max: 0.6 },
  freezeChance: { max: 0.4 },
  deepSnow: { max: 0.6 },
};

export const DILEMMAS = [
  {
    id: 'gun-or-life',
    question: 'A bigger gun, or a second chance?',
    offersLife: true,
    options: [
      {
        name: 'Bigger cannon', icon: 'cannon',
        pitch: 'Every sprout hits harder for the rest of the run.',
        changes: [{ stat: 'damage', multiply: 1.3 }],
      },
      {
        name: 'Spare life', icon: 'heart',
        pitch: 'Fall once and get back up with most of your health.',
        changes: [{ stat: 'lives', add: 1 }],
      },
    ],
  },
  {
    id: 'robin-or-life',
    question: 'A friend with a gun, or a second chance?',
    offersLife: true,
    options: [
      {
        name: 'Robin gunner', icon: 'robin',
        pitch: 'Picks his own targets while you deal with yours.',
        changes: [{ stat: 'robins', add: 1 }],
      },
      {
        name: 'Spare life', icon: 'heart',
        pitch: 'Fall once and get back up with most of your health.',
        changes: [{ stat: 'lives', add: 1 }],
      },
    ],
  },
  {
    id: 'rapid-or-heavy',
    question: 'More sprouts, or meaner sprouts?',
    options: [
      {
        name: 'Rapid fire', icon: 'rapid',
        pitch: 'Shreds swarms, but armour shrugs it off.',
        changes: [{ stat: 'fireRate', multiply: 1.55 }],
      },
      {
        name: 'Frozen sprouts', icon: 'heavy',
        pitch: 'Cracks armour, but wastes punch on small fry.',
        changes: [{ stat: 'damage', multiply: 1.38 }],
      },
    ],
  },
  {
    id: 'twin-or-skewer',
    question: 'Shoot wider, or shoot deeper?',
    options: [
      {
        name: 'Extra barrel', icon: 'barrels',
        pitch: 'Covers more ground with lighter shots.',
        changes: [{ stat: 'barrels', add: 1 }, { stat: 'damage', multiply: 0.9 }],
      },
      {
        name: 'Cocktail sticks', icon: 'skewer',
        pitch: 'Each sprout carries on through its victim.',
        changes: [{ stat: 'pierce', add: 1 }],
      },
    ],
  },
  {
    id: 'repair-or-shield',
    question: 'Safe now, or safer later?',
    options: [
      {
        name: 'Patch it up', icon: 'icing',
        pitch: 'A big dollop of icing over the cracks, right now.',
        changes: [{ stat: 'hp', add: 85 }],
      },
      {
        name: 'Snowflake shield', icon: 'shield',
        pitch: 'Blocks one whole hit, then slowly grows back.',
        changes: [{ stat: 'shieldEvery', start: 16, multiply: 0.75 }],
      },
    ],
  },
  {
    id: 'slow-or-push',
    question: 'Slow them down, or knock them back?',
    options: [
      {
        name: 'Deep snow', icon: 'snowflake',
        pitch: 'Anyone who crosses the line wades instead of walks.',
        changes: [{ stat: 'deepSnow', add: 0.18 }],
      },
      {
        name: 'Springy sprouts', icon: 'spring',
        pitch: 'Every hit shoves its target back up the garden.',
        changes: [{ stat: 'knockback', add: 55 }],
      },
    ],
  },
  {
    id: 'lights-or-gravy',
    question: 'Guard the door, or clear the crowd?',
    options: [
      {
        name: 'Fairy lights', icon: 'lights',
        pitch: 'Two hot bulbs swing across the front and singe visitors.',
        changes: [{ stat: 'fairyLights', add: 2 }],
      },
      {
        name: 'Gravy bombs', icon: 'gravy',
        pitch: 'Sprouts splash half their damage around them.',
        changes: [{ stat: 'splashRadius', add: 42 }],
      },
    ],
  },
  {
    id: 'near-or-far',
    question: 'Let them come close, or keep them away?',
    options: [
      {
        name: 'Nerves of steel', icon: 'target',
        pitch: 'Extra damage, but only on your side of the line.',
        changes: [{ stat: 'nearBonus', add: 0.36 }],
      },
      {
        name: 'Long-range sprouts', icon: 'telescope',
        pitch: 'More damage, but only beyond the line.',
        changes: [{ stat: 'farBonus', add: 0.65 }],
      },
    ],
  },
  {
    id: 'size-or-regen',
    question: 'A bigger tower, or one that mends itself?',
    options: [
      {
        name: 'Extra gingerbread', icon: 'gingerbread',
        pitch: 'More health to lose, and it arrives full.',
        changes: [{ stat: 'maxHp', add: 30 }, { stat: 'hp', add: 30 }],
      },
      {
        name: 'Self-raising flour', icon: 'flour',
        pitch: 'Heals all the time, but too slowly to panic with.',
        changes: [{ stat: 'regen', add: 1.1 }],
      },
    ],
  },
  {
    id: 'reckless-or-careful',
    question: 'Reckless, or careful?',
    options: [
      {
        name: 'Too much sherry', icon: 'sherry',
        pitch: 'A wild rate of fire, but every hit hurts more.',
        changes: [{ stat: 'fireRate', multiply: 1.5 }, { stat: 'damageTaken', multiply: 1.4 }],
      },
      {
        name: 'Royal icing', icon: 'icing',
        pitch: 'Sets rock hard and softens every blow.',
        changes: [{ stat: 'damageTaken', multiply: 0.75 }],
      },
    ],
  },
  {
    id: 'luck-or-certainty',
    question: 'Trust your luck, or trust your gun?',
    options: [
      {
        name: 'Lucky sixpence', icon: 'coin',
        pitch: 'Some sprouts do triple damage. You never know which.',
        changes: [{ stat: 'critChance', add: 0.2 }],
      },
      {
        name: 'Steady hand', icon: 'cannon',
        pitch: 'A smaller boost that never lets you down.',
        changes: [{ stat: 'damage', multiply: 1.23 }],
      },
    ],
  },
  {
    id: 'fire-or-ice',
    question: 'Fire, or ice?',
    options: [
      {
        name: 'Flaming brandy', icon: 'flame',
        pitch: 'Hits keep burning, straight through armour.',
        changes: [{ stat: 'burnShare', add: 0.45 }],
      },
      {
        name: 'Freezer burn', icon: 'snowflake',
        pitch: 'Hits sometimes stop them dead for a second.',
        changes: [{ stat: 'freezeChance', add: 0.12 }],
      },
    ],
  },
  {
    id: 'often-or-strong',
    question: 'More presents, or better ones?',
    options: [
      {
        name: 'Second sleigh', icon: 'present',
        pitch: 'Presents land far more often.',
        changes: [{ stat: 'giftFrequency', multiply: 1.55 }],
      },
      {
        name: 'Luxury hamper', icon: 'mug',
        pitch: 'Every present is stronger and lasts longer.',
        changes: [{ stat: 'giftStrength', multiply: 1.6 }],
      },
    ],
  },
  {
    id: 'globe-speed-or-power',
    question: 'Panic often, or panic properly?',
    options: [
      {
        name: 'Quick shake', icon: 'globe',
        pitch: 'The snow globe is ready again much sooner.',
        changes: [{ stat: 'globeCharge', multiply: 1.45 }],
      },
      {
        name: 'Total whiteout', icon: 'snowflake',
        pitch: 'The snow globe hits harder and reaches further.',
        changes: [{ stat: 'globePower', multiply: 1.5 }],
      },
    ],
  },
];

/** The value a stat would have after one change. */
function valueAfter(stats, change) {
  const current = stats[change.stat];
  if (change.start && !current) return change.start;

  let next = current * (change.multiply ?? 1) + (change.add ?? 0);
  if (change.stat === 'hp') next = Math.min(next, stats.maxHp);

  const { min = -Infinity, max = Infinity } = STAT_LIMITS[change.stat] ?? {};
  return Math.min(max, Math.max(min, next));
}

export function applyUpgrade(stats, upgrade) {
  for (const change of upgrade.changes) {
    stats[change.stat] = valueAfter(stats, change);
  }
}

/** Before-and-after figures for a card, without touching the real stats. */
export function previewUpgrade(stats, upgrade) {
  const preview = { ...stats };
  return upgrade.changes.map((change) => {
    const { label, format } = STAT_LABELS[change.stat];
    const before = format(preview[change.stat]);
    preview[change.stat] = valueAfter(preview, change);
    return { label, before, after: format(preview[change.stat]) };
  });
}

/** A spare life is on offer after the first level and every third one after it. */
export function chooseDilemma(level, recentIds, random = Math.random) {
  const offerLife = level % 3 === 1;
  const matching = DILEMMAS.filter((dilemma) => Boolean(dilemma.offersLife) === offerLife);
  const fresh = matching.filter((dilemma) => !recentIds.includes(dilemma.id));
  const pool = fresh.length > 0 ? fresh : matching;
  return pool[Math.floor(random() * pool.length)];
}
