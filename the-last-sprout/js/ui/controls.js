const KEY_TURN_SPEED = 3.6; // radians a second

/**
 * Turns touches, the mouse and the keyboard into aiming, firing and button
 * presses. The cannon fires only while a finger, mouse button or key is down.
 */
export class Controls {
  constructor({ canvas, toWorld, getWorld, isPlaying, actions }) {
    this.toWorld = toWorld;
    this.getWorld = getWorld;
    this.isPlaying = isPlaying;
    this.actions = actions;
    this.heldKeys = new Set();
    this.firingPointer = null;

    canvas.addEventListener('pointerdown', (event) => this.press(event));
    canvas.addEventListener('pointermove', (event) => this.move(event));
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('pointerup', (event) => this.release(event));
    window.addEventListener('pointercancel', (event) => this.release(event));
    window.addEventListener('keydown', (event) => this.keyDown(event));
    window.addEventListener('keyup', (event) => this.keyUp(event));
    window.addEventListener('blur', () => this.letGo());
  }

  // ---------------------------------------------------------------- Pointer

  press(event) {
    if (!this.isPlaying()) return;
    const point = this.toWorld(event);
    if (this.getWorld().tapAt(point)) return;

    event.target.setPointerCapture?.(event.pointerId);
    this.firingPointer = event.pointerId;
    this.pointAt(point);
    this.getWorld().isFiring = true;
  }

  /** The newest finger down does the aiming; a mouse can also aim unpressed. */
  move(event) {
    if (!this.isPlaying()) return;
    const isFiring = event.pointerId === this.firingPointer;
    if (isFiring || event.pointerType === 'mouse') this.pointAt(this.toWorld(event));
  }

  release(event) {
    if (event.pointerId !== this.firingPointer) return;
    this.firingPointer = null;
    this.getWorld().holdFire();
  }

  pointAt({ x, y }) {
    if (Math.hypot(x, y) < 12) return; // too close to the middle to mean anything
    this.getWorld().aim(Math.atan2(y, x));
  }

  /** Forget everything that is held, for example when the game pauses. */
  letGo() {
    this.firingPointer = null;
    this.heldKeys.clear();
    this.getWorld().holdFire();
  }

  // --------------------------------------------------------------- Keyboard

  keyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const isOnButton = event.target instanceof HTMLButtonElement;
    if (event.code === 'Space' && (!isOnButton || this.isPlaying())) event.preventDefault();
    if (event.repeat) return;
    this.heldKeys.add(event.code);

    const { actions } = this;
    const pressed = {
      Space: () => this.fireWithKey(),
      KeyG: actions.shakeGlobe,
      KeyQ: () => actions.takeGift(-1),
      KeyE: () => actions.takeGift(1),
      KeyP: actions.togglePause,
      Escape: actions.togglePause,
      KeyM: actions.toggleSound,
      Digit1: () => actions.choose(0),
      Digit2: () => actions.choose(1),
    }[event.code];
    pressed?.();
  }

  keyUp(event) {
    this.heldKeys.delete(event.code);
    if (event.code === 'Space' && this.firingPointer === null) this.getWorld().holdFire();
  }

  fireWithKey() {
    if (!this.isPlaying()) return;
    const world = this.getWorld();
    world.aimAndFire(world.playerAim ?? world.tower.aim);
  }

  /** Call every frame: turns the cannon while an arrow key is held. */
  update(seconds) {
    const right = this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD');
    const left = this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA');
    if (right === left) return;
    const world = this.getWorld();
    const direction = right ? 1 : -1;
    world.aim((world.playerAim ?? world.tower.aim) + direction * KEY_TURN_SPEED * seconds);
  }
}
