const HEARTBEAT_EVERY = 0.85;

/** Short sounds, one per kind of announcement from the game. */
const SOUNDS = {
  shotFired: (desk) => desk.tone({ channel: desk.effects, frequency: 420, slideTo: 170, wave: 'triangle', length: 0.07, volume: 0.16 }),
  shotLanded: (desk) => desk.hiss({ channel: desk.effects, filter: 'bandpass', frequency: 1300, length: 0.05, volume: 0.16 }),
  enemyBeaten: (desk) => {
    desk.tone({ channel: desk.effects, frequency: 300, slideTo: 760, length: 0.1, volume: 0.2 });
    desk.hiss({ channel: desk.effects, frequency: 2600, length: 0.09, volume: 0.12 });
  },
  explosion: (desk) => boom(desk, 0.5),
  towerHit: (desk) => {
    desk.tone({ channel: desk.effects, frequency: 170, slideTo: 48, wave: 'square', length: 0.24, volume: 0.26 });
    desk.hiss({ channel: desk.effects, filter: 'lowpass', frequency: 800, length: 0.2, volume: 0.5 });
  },
  hitBlocked: (desk) => chime(desk, [1318, 1976], 0.05),
  narrowEscape: (desk) => chime(desk, [220, 208, 196], 0.12),
  lifeLost: (desk) => chime(desk, [392, 523, 659, 784], 0.09),
  blast: (desk) => {
    boom(desk, 0.8);
    chime(desk, [2093, 1760, 1397, 1046], 0.05);
  },
  globeReady: (desk) => chime(desk, [1046, 1318, 1568], 0.07),
  giftsLanded: (desk) => chime(desk, [1568, 1318], 0.08),
  giftTaken: (desk) => chime(desk, [784, 988, 1175, 1568], 0.05),
  gobble: (desk) => {
    for (let index = 0; index < 6; index += 1) {
      desk.tone({ channel: desk.effects, frequency: 520 - index * 30, slideTo: 330, wave: 'sawtooth', at: desk.context.currentTime + index * 0.055, length: 0.05, volume: 0.1 });
    }
  },
  levelCleared: (desk) => chime(desk, [523, 659, 784, 1046, 1318], 0.08),
  upgradeTaken: (desk) => chime(desk, [659, 988], 0.07),
  towerFell: (desk) => {
    boom(desk, 0.9);
    chime(desk, [392, 370, 349, 330, 262], 0.2);
  },
};

/** The shortest gap between two of the same sound, so a crowd is not a din. */
const MINIMUM_GAP = { shotFired: 0.06, shotLanded: 0.05, enemyBeaten: 0.04 };

function chime(desk, frequencies, gap) {
  frequencies.forEach((frequency, index) => {
    const at = desk.context.currentTime + index * gap;
    desk.tone({ channel: desk.effects, frequency, wave: 'triangle', at, length: 0.35, volume: 0.22 });
  });
}

function boom(desk, volume) {
  desk.tone({ channel: desk.effects, frequency: 130, slideTo: 34, length: 0.4, volume });
  desk.hiss({ channel: desk.effects, filter: 'lowpass', frequency: 1100, length: 0.35, volume: volume * 0.7 });
}

export class SoundEffects {
  constructor(desk) {
    this.desk = desk;
    this.lastPlayed = {};
    this.nextHeartbeat = 0;
  }

  react({ type }) {
    const { context } = this.desk;
    if (!context || context.state !== 'running' || !SOUNDS[type]) return;
    const now = context.currentTime;
    if (now - (this.lastPlayed[type] ?? -1) < (MINIMUM_GAP[type] ?? 0.02)) return;
    this.lastPlayed[type] = now;
    SOUNDS[type](this.desk);
  }

  /** A heartbeat under the music while the tower is close to falling. */
  heartbeat(isLastStand) {
    const { desk } = this;
    if (!isLastStand || !desk.context || desk.context.state !== 'running') return;
    const now = desk.context.currentTime;
    if (now < this.nextHeartbeat) return;
    this.nextHeartbeat = now + HEARTBEAT_EVERY;
    for (const delay of [0, 0.2]) {
      desk.tone({ channel: desk.effects, frequency: 64, slideTo: 40, at: now + delay, length: 0.16, volume: 0.75 });
    }
  }
}
