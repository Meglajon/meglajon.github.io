// Touch, keyboard and game controller, all turned into the same few numbers.
import { el } from './dom.js';
import { clamp } from '../engine/maths.js';

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'go', KeyW: 'go', ArrowDown: 'brake', KeyS: 'brake', Space: 'use', Enter: 'use', KeyE: 'use', KeyR: 'reset' };

// A pad with a knob that slides along one direction. `moved` gets -1 to 1 from the middle.
// `zone` is the much bigger, unseen area that listens for the thumb: only the direction that
// matters is measured, so a thumb that lands above, below or beside the pad works just as well.
function slidePad(zone, pad, knob, along, moved) {
  let finger = null;
  const reach = 0.3;
  const move = e => {
    const box = pad.getBoundingClientRect(), long = along === 'x' ? box.width : box.height, from = along === 'x' ? e.clientX - box.left : e.clientY - box.top;
    const v = clamp((from - long / 2) / (long * reach), -1, 1);
    knob.style.transform = `translate${along.toUpperCase()}(${v * long * reach}px)`;
    moved(v);
  };
  pad.letGo = () => { finger = null; knob.style.transform = ''; pad.classList.remove('on'); moved(0); };
  zone.addEventListener('pointerdown', e => { finger = e.pointerId; zone.setPointerCapture(finger); pad.classList.add('on'); move(e); e.preventDefault(); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === finger) move(e); });
  for (const type of ['pointerup', 'pointercancel']) zone.addEventListener(type, e => { if (e.pointerId === finger) pad.letGo(); });
}

export class Controls {
  constructor(settings, on) {
    this.settings = settings; this.on = on; this.held = new Set(); this.active = false;
    this.eased = 0; this.touch = { steer: 0, go: 0, brake: 0 }; this.wantUse = false; this.wantReset = false; this.padHeld = {};
    addEventListener('keydown', e => {
      if (!this.active) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { on.pause(); e.preventDefault(); return; }
      if (e.code === 'KeyC' && !e.repeat) { on.view(); return; }
      const key = KEYS[e.code];
      if (!key || e.target.matches?.('input')) return;
      e.preventDefault();
      if (!e.repeat) { if (key === 'use') this.wantUse = true; if (key === 'reset') this.wantReset = true; }
      this.held.add(key);
    });
    addEventListener('keyup', e => this.held.delete(KEYS[e.code]));
    addEventListener('blur', () => this.letGo());
    this.build();
  }

  build() {
    this.knob = el('i');
    this.pad = el('div.steer', { 'aria-hidden': 'true' }, el('b', '‹'), this.knob, el('b', '›'));
    this.lever = el('i');
    this.slider = el('div.drive', { 'aria-hidden': 'true' }, el('b', 'Go'), this.lever, el('b', 'Back'));
    this.item = el('button.item', { 'aria-label': 'Use pick-up' });
    const steerZone = el('div.zone.steering', this.pad), driveZone = el('div.zone.driving', this.slider);
    this.root = el('div.touch', steerZone, driveZone, this.item);
    // Both pads follow your thumb: slide either way from the middle, let go and they spring back.
    // The first and last little bit of travel are ignored so it is easy to hold still or hold flat.
    slidePad(steerZone, this.pad, this.knob, 'x', v => { this.touch.steer = Math.sign(v) * clamp((Math.abs(v) - 0.08) / 0.92, 0, 1) ** 1.5; });
    slidePad(driveZone, this.slider, this.lever, 'y', v => {
      const size = clamp((Math.abs(v) - 0.12) / 0.7, 0, 1);
      this.touch.go = v < 0 ? size : 0; this.touch.brake = v > 0 ? size : 0;
      this.slider.classList.toggle('go', this.touch.go > 0); this.slider.classList.toggle('stop', this.touch.brake > 0);
    });
    this.item.addEventListener('pointerdown', e => { this.wantUse = true; e.preventDefault(); });
    this.root.addEventListener('contextmenu', e => e.preventDefault());
  }

  start() { this.active = true; this.letGo(); this.dress(); }
  // Show the buttons this player has chosen to use.
  dress() { this.root.classList.toggle('auto', this.settings.auto); this.root.classList.toggle('lefty', this.settings.lefty); }
  stop() { this.active = false; this.letGo(); }
  letGo() { this.held.clear(); this.pad.letGo(); this.slider.letGo(); this.eased = 0; this.wantUse = this.wantReset = false; }

  // Auto-accelerate is for touch only: with keys or a controller you always have a pedal.
  read() {
    const h = this.held, out = { steer: 0, go: 0, brake: 0, use: this.wantUse, reset: this.wantReset };
    this.wantUse = this.wantReset = false;
    const touching = document.body.classList.contains('touching');
    // Thumbs and keys jump straight from nothing to full lock, so turn the wheel over a moment.
    const want = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0) || this.touch.steer;
    this.eased += (want - this.eased) * (Math.abs(want) < Math.abs(this.eased) ? 0.3 : 0.15);
    out.steer = Math.abs(this.eased) < 0.01 ? 0 : this.eased;
    out.brake = h.has('brake') ? 1 : this.touch.brake;
    out.go = h.has('go') || (touching && this.settings.auto && !out.brake) ? 1 : this.touch.go;
    const pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.buttons.length > 7);
    if (pad) {
      const x = pad.axes[0] || 0, b = i => pad.buttons[i]?.value || 0;
      const steer = b(15) - b(14) || (Math.abs(x) > 0.16 ? Math.sign(x) * ((Math.abs(x) - 0.16) / 0.84) ** 1.3 : 0);
      if (steer) out.steer = clamp(steer, -1, 1);
      out.go = Math.max(out.go, b(7), b(0)); out.brake = Math.max(out.brake, b(6), b(1));
      const once = (i, act) => { if (b(i) > 0.5) { if (!this.padHeld[i]) act(); this.padHeld[i] = true; } else this.padHeld[i] = false; };
      once(2, () => { out.use = true; }); once(5, () => { out.use = true; }); once(9, () => this.on.pause()); once(3, () => this.on.view()); once(8, () => { out.reset = true; });
    }
    if (out.brake) out.go = 0;
    return out;
  }
}
