// Touch, keyboard and game controller, all turned into the same few numbers.
import { el } from './dom.js';
import { clamp } from '../engine/maths.js';

const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'go', KeyW: 'go', ArrowDown: 'brake', KeyS: 'brake', Space: 'use', Enter: 'use', KeyE: 'use', KeyR: 'reset' };

export class Controls {
  constructor(settings, on) {
    this.settings = settings; this.on = on; this.held = new Set(); this.active = false;
    this.eased = 0; this.touch = { steer: 0, go: false, brake: false }; this.wantUse = false; this.wantReset = false; this.padHeld = {};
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
    this.go = el('div.pedal.go', { 'aria-hidden': 'true' }, 'Go');
    this.brake = el('div.pedal.brake', { 'aria-hidden': 'true' }, 'Brake');
    this.item = el('button.item', { 'aria-label': 'Use pick-up' });
    this.root = el('div.touch', this.pad, el('div.pedals', this.brake, this.go), this.item);
    // Steering follows your thumb: slide either way from the middle of the pad.
    let finger = null;
    const steer = e => {
      const box = this.pad.getBoundingClientRect(), v = clamp((e.clientX - box.left - box.width / 2) / (box.width * 0.34), -1, 1), size = Math.max(0, (Math.abs(v) - 0.08) / 0.92);
      this.touch.steer = Math.sign(v) * size ** 1.5;               // small slides steer gently
      this.knob.style.transform = `translateX(${v * box.width * 0.34}px)`;
    };
    const end = e => { if (e.pointerId !== finger) return; finger = null; this.touch.steer = 0; this.knob.style.transform = ''; this.pad.classList.remove('on'); };
    this.pad.addEventListener('pointerdown', e => { finger = e.pointerId; this.pad.setPointerCapture(finger); this.pad.classList.add('on'); steer(e); e.preventDefault(); });
    this.pad.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); });
    this.pad.addEventListener('pointerup', end); this.pad.addEventListener('pointercancel', end);
    const press = (node, name) => {
      node.addEventListener('pointerdown', e => { node.setPointerCapture(e.pointerId); this.touch[name] = true; node.classList.add('on'); e.preventDefault(); });
      for (const type of ['pointerup', 'pointercancel']) node.addEventListener(type, () => { this.touch[name] = false; node.classList.remove('on'); });
    };
    press(this.go, 'go'); press(this.brake, 'brake');
    this.item.addEventListener('pointerdown', e => { this.wantUse = true; e.preventDefault(); });
    this.root.addEventListener('contextmenu', e => e.preventDefault());
  }

  start() { this.active = true; this.letGo(); this.dress(); }
  // Show the buttons this player has chosen to use.
  dress() { this.root.classList.toggle('auto', this.settings.auto); this.root.classList.toggle('lefty', this.settings.lefty); }
  stop() { this.active = false; this.letGo(); }
  letGo() { this.held.clear(); this.touch.go = this.touch.brake = false; this.touch.steer = 0; this.knob.style.transform = ''; this.wantUse = this.wantReset = false; }

  // Auto-accelerate is for touch only: with keys or a controller you always have a pedal.
  read() {
    const h = this.held, out = { steer: 0, go: 0, brake: 0, use: this.wantUse, reset: this.wantReset };
    this.wantUse = this.wantReset = false;
    const touching = document.body.classList.contains('touching');
    // Thumbs and keys jump straight from nothing to full lock, so turn the wheel over a moment.
    const want = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0) || this.touch.steer;
    this.eased += (want - this.eased) * (Math.abs(want) < Math.abs(this.eased) ? 0.3 : 0.15);
    out.steer = Math.abs(this.eased) < 0.01 ? 0 : this.eased;
    out.brake = h.has('brake') || this.touch.brake ? 1 : 0;
    out.go = h.has('go') || this.touch.go || (touching && this.settings.auto && !out.brake) ? 1 : 0;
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
