// Touch pads, keyboard and gamepad, all turned into one input: gas, brake, lean.
const held = { lean: 0, go: 0 }, keys = new Set();

for (const pad of document.querySelectorAll('.pad')) {
  const touches = new Map(), sides = [...pad.children], name = pad.dataset.pad;
  const update = () => {
    const on = [0, 1].map(s => [...touches.values()].includes(s));
    sides.forEach((el, i) => el.classList.toggle('held', on[i]));
    held[name] = on[0] === on[1] ? (on[1] && name === 'go' ? 1 : 0) : on[1] ? 1 : -1;
  };
  const place = e => {
    const box = pad.getBoundingClientRect();
    touches.set(e.pointerId, e.clientX < box.left + box.width / 2 ? 0 : 1); update();
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* not capturable */ } place(e); });
  pad.addEventListener('pointermove', e => { if (touches.has(e.pointerId)) place(e); });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(end, e => { touches.delete(e.pointerId); update(); });
  }
  pad.addEventListener('contextmenu', e => e.preventDefault());
}

const boostButton = document.getElementById('boost'); let boostHeld = false;
boostButton.addEventListener('pointerdown', e => { e.preventDefault(); try { boostButton.setPointerCapture(e.pointerId); } catch { /* fine */ } boostHeld = true; });
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) boostButton.addEventListener(end, () => { boostHeld = false; });
boostButton.addEventListener('contextmenu', e => e.preventDefault());

const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (typing(e) || document.body.dataset.screen !== 'ride') return;
  if (GAME_KEYS.includes(e.code)) e.preventDefault();
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

export function readInput() {
  const any = (...codes) => codes.some(k => keys.has(k));
  let gas = held.go > 0 || any('ArrowUp', 'KeyW', 'Space') ? 1 : 0;
  let brake = held.go < 0 || any('ArrowDown', 'KeyS') ? 1 : 0;
  let lean = -held.lean + (any('ArrowLeft', 'KeyA') ? 1 : 0) - (any('ArrowRight', 'KeyD') ? 1 : 0);
  let boost = boostHeld || any('ShiftLeft', 'ShiftRight', 'KeyB');
  let pads = [];
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch { /* not allowed here */ }
  for (const pad of pads) {
    if (!pad) continue;
    gas = Math.max(gas, pad.buttons[7]?.value || 0, pad.buttons[0]?.value || 0);
    brake = Math.max(brake, pad.buttons[6]?.value || 0, pad.buttons[1]?.value || 0);
    boost ||= !!(pad.buttons[5]?.pressed || pad.buttons[2]?.pressed);
    const stick = Math.abs(pad.axes[0]) > 0.2 ? pad.axes[0] : (pad.buttons[15]?.value || 0) - (pad.buttons[14]?.value || 0);
    lean -= stick;
  }
  return { gas, brake, boost, lean: Math.max(-1, Math.min(1, lean)) };
}
