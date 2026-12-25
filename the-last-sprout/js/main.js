import { SIMULATION, LAST_STAND } from './config.js';
import { BOSS_SONG } from './data/chapters.js';
import { chooseDilemma } from './data/upgrades.js';
import { World } from './engine/world.js';
import { Autopilot } from './engine/autopilot.js';
import { chapterFor, isBossLevel } from './engine/levels.js';
import { SpriteSheet } from './render/sprite-sheet.js';
import { Effects } from './render/effects.js';
import { Renderer } from './render/renderer.js';
import { SoundDesk } from './audio/sound-desk.js';
import { SoundEffects } from './audio/sound-effects.js';
import { Carols } from './audio/carols.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { Controls } from './ui/controls.js';
import { recall, remember } from './ui/saved.js';

const PAUSE_BEFORE_CHOICE = 0.9;
const PAUSE_BEFORE_GAME_OVER = 1.5;
const DEMO_LEVEL = 4;

/**
 * Runs the show: owns the current World, moves it forward in fixed steps, and
 * passes its announcements on to the drawing, the sound and the screens.
 */
class Game {
  constructor({ sprites, savedRun }) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = document.getElementById('garden');

    this.effects = new Effects({ calm });
    this.renderer = new Renderer({ canvas, sprites, effects: this.effects });
    this.desk = new SoundDesk();
    this.sounds = new SoundEffects(this.desk);
    this.carols = new Carols(this.desk);
    this.hud = new Hud();
    this.screens = new Screens({
      onPlay: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.startRun(),
      onChoose: (dilemma, upgrade) => this.takeUpgrade(dilemma, upgrade),
    });
    this.controls = new Controls({
      canvas,
      toWorld: (event) => this.renderer.toWorld(event),
      getWorld: () => this.world,
      isPlaying: () => this.state === 'playing',
      actions: {
        shakeGlobe: () => this.shakeGlobe(),
        takeGift: (side) => this.state === 'playing' && this.world.takeGiftOnSide(side),
        togglePause: () => (this.state === 'paused' ? this.resume() : this.pause()),
        toggleSound: () => this.setMuted(!this.desk.muted),
        choose: (index) => this.state === 'choosing' && this.screens.pick?.(index),
      },
    });

    this.connectButtons();
    this.setMuted(recall('muted', false));
    if (savedRun) this.offerToContinue(savedRun);
    else this.showTitle();

    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  connectButtons() {
    const onClick = (id, action) => document.getElementById(id).addEventListener('click', action);
    onClick('pause-button', () => this.pause());
    onClick('globe-button', () => this.shakeGlobe());
    // A click never arrives from a second finger while the first is firing.
    document.getElementById('globe-button').addEventListener('pointerdown', () => this.shakeGlobe());
    onClick('sound-button', () => this.setMuted(!this.desk.muted));

    new ResizeObserver(() => this.resize()).observe(this.renderer.canvas);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
        this.desk.pause();
      } else if (this.state === 'choosing' || this.state === 'over') {
        this.desk.start();
      }
    });
  }

  resize() {
    // On the title, the tower stands clear of the panel with the Play button.
    const panel = document.getElementById('title-panel');
    const liftedBy = this.state === 'title' ? panel.offsetHeight : 0;
    this.world.resize(this.renderer.resize({ liftedBy }));
  }

  // ------------------------------------------------------- Moving between states

  showTitle() {
    this.state = 'title';
    this.startDemo();
    this.screens.showTitle(recall('bestTime', 0));
    this.resize();
  }

  /** Behind the title, a stand-in player works the cannon. */
  startDemo() {
    this.demoPlayer = new Autopilot();
    this.world = this.createWorld({ invincible: true });
    this.world.stats.damage = 16;
    this.world.startLevel(DEMO_LEVEL);
  }

  createWorld(options = {}) {
    return new World({ ...this.renderer.garden, ...options });
  }

  startRun(checkpoint = null) {
    this.desk.start();
    this.effects.clear();
    this.world = this.createWorld({ checkpoint });
    this.startLevel();
  }

  startLevel() {
    const { level } = this.world;
    this.checkpoint = this.world.toCheckpoint();
    this.hud.clearBanners();
    this.world.startLevel(level);
    this.carols.play(isBossLevel(level) ? BOSS_SONG : chapterFor(level).song);
    this.state = 'playing';
    this.screens.show('playing');
    this.resize();
  }

  offerChoice() {
    this.state = 'choosing';
    this.controls.letGo();
    const dilemma = chooseDilemma(this.world.level, this.world.recentDilemmas);
    this.screens.showChoice(this.world, dilemma);
  }

  takeUpgrade(dilemma, upgrade) {
    this.desk.start();
    this.sounds.react({ type: 'upgradeTaken' });
    this.world.takeUpgrade(dilemma, upgrade);
    this.world.level += 1;
    this.startLevel();
  }

  pause() {
    if (this.state !== 'playing' || this.world.phase !== 'fighting') return;
    this.state = 'paused';
    this.controls.letGo();
    this.screens.showPaused(this.world);
    this.desk.pause();
  }

  resume() {
    this.desk.start();
    if (this.resumeFrom) {
      const checkpoint = this.resumeFrom;
      this.resumeFrom = null;
      this.startRun(checkpoint);
      return;
    }
    this.state = 'playing';
    this.screens.show('playing');
  }

  /** After the page is updated mid-run, wait at the start of the same level. */
  offerToContinue(checkpoint) {
    this.resumeFrom = checkpoint;
    this.checkpoint = checkpoint;
    this.world = this.createWorld({ checkpoint });
    this.state = 'paused';
    this.screens.showPaused(this.world);
  }

  endRun() {
    this.state = 'over';
    this.checkpoint = null;
    this.controls.letGo();
    const previousBest = recall('bestTime', 0);
    const isBest = this.world.secondsSurvived > previousBest;
    const bestTime = Math.max(previousBest, this.world.secondsSurvived);
    remember('bestTime', bestTime);
    this.screens.showOver(this.world, { isBest, bestTime });
    this.carols.play(null);
  }

  /** The run to restore if the page is replaced while someone is playing. */
  get savedRun() {
    return this.state === 'title' ? null : this.checkpoint ?? null;
  }

  // ------------------------------------------------------------------- Buttons

  shakeGlobe() {
    if (this.state === 'playing') this.world.shakeGlobe();
  }

  setMuted(muted) {
    this.desk.setMuted(muted);
    remember('muted', muted);
    document.getElementById('sound-button').setAttribute('aria-pressed', String(!muted));
  }

  // ----------------------------------------------------------------- Every frame

  frame(now) {
    const seconds = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.update(seconds);
    requestAnimationFrame((next) => this.frame(next));
  }

  update(seconds) {
    const isMoving = this.state === 'playing' || this.state === 'title';
    if (isMoving) this.advance(seconds);
    if (this.state !== 'paused') this.effects.update(seconds);

    const { world } = this;
    const chapter = chapterFor(world.level);
    this.renderer.draw(world, chapter, this.state === 'paused' ? 0 : seconds);
    if (this.state !== 'title') this.hud.update(world, chapter, isMoving ? seconds : 0);

    this.carols.setDanger(this.state === 'playing' ? world.danger : 0);
    this.carols.update();
    this.sounds.heartbeat(this.state === 'playing' && world.healthShare <= LAST_STAND.threshold);
  }

  advance(seconds) {
    const { world } = this;
    if (this.state === 'playing') this.controls.update(seconds);

    // Fixed steps keep the game fair whatever the screen's refresh rate.
    this.unspent = (this.unspent ?? 0) + seconds;
    for (let step = 0; step < SIMULATION.maxStepsPerFrame; step += 1) {
      if (this.unspent < SIMULATION.stepSeconds) break;
      this.unspent -= SIMULATION.stepSeconds;
      if (this.state === 'title') this.demoPlayer.steer(world);
      world.step(SIMULATION.stepSeconds);
    }
    this.unspent = Math.min(this.unspent, SIMULATION.stepSeconds);

    for (const announcement of world.takeAnnouncements()) this.react(announcement);
    this.checkForEnding(seconds);
  }

  react(announcement) {
    this.effects.react(announcement);
    if (this.state === 'title') return;
    this.sounds.react(announcement);

    const { type } = announcement;
    if (type === 'levelStarted') this.hud.announceLevel(announcement.level, chapterFor(announcement.level));
    if (type === 'newEnemy') this.hud.announceEnemy(announcement.enemy);
  }

  /** Leaves a moment to take in the end of a level before the next screen. */
  checkForEnding(seconds) {
    const { phase } = this.world;
    if (phase === 'fighting') {
      this.sinceEnding = 0;
      return;
    }
    this.sinceEnding += seconds;
    if (this.state === 'title') this.startDemo();
    else if (phase === 'cleared' && this.sinceEnding > PAUSE_BEFORE_CHOICE) this.offerChoice();
    else if (phase === 'over' && this.sinceEnding > PAUSE_BEFORE_GAME_OVER) this.endRun();
  }
}

async function start(previous = {}) {
  const sprites = new SpriteSheet();
  await Promise.all([sprites.load(), document.fonts?.load('20px "Lilita One"').catch(() => {})]);
  const game = new Game({ sprites, savedRun: previous?.savedRun ?? null });
  window.claude?.hot?.snapshot(() => ({ savedRun: game.savedRun }));
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data);
