// The bike and how it moves. No drawing here, so the track checker can use it too.
export const DT = 1 / 240;
export const WHEEL = 0.34;                       // wheel radius in metres
export const ANCHORS = [[-0.66, -0.5], [0.68, -0.5]];   // rear and front, suspension at full stretch

export const FEEL = {
  gravity: 12, mass: 180, inertia: 62,
  spring: 15000, damper: 1500, travel: 0.3, bumpStop: 90000,
  grip: 2.3, pull: 3600, power: 52000, drag: 2.1, airDrag: 0.25,
  brake: 1700, reverseSpeed: 4,
  pitch: 0.28,                                   // how much the throttle lifts the front
  airLean: 5.6, airLeanRate: 7, airSettle: 2.2, groundLean: 700,
};

// Three bikes to choose from. Each changes a few of the numbers above.
export const BIKES = {
  badger: { name: 'Badger 250', plate: '250', voice: 'middle', text: 'Does everything well', medals: 0, feel: {} },
  flea: { name: 'Flea 125', plate: '125', voice: 'small', text: 'Flips fast, less pull', medals: 2,
    feel: { pull: 3150, power: 43000, airLean: 7.4, airLeanRate: 9.5, spring: 14000 } },
  bullock: { name: 'Bullock 450', plate: '450', voice: 'large', text: 'Huge pull, slow to flip', medals: 5,
    feel: { pull: 4200, power: 62000, airLean: 4.9, airLeanRate: 5.5, pitch: 0.3 } },
};
export const REACH = 1.15;                       // how close you must pass to a star

// The inside of a loop, as something a wheel can press on. half 1 is on the way up, when the
// way in at the bottom left is open; half 2 is on the way down, when the way out is.
function ring(loop, half, px, py, r) {
  const dx = px - loop.x, dy = py - loop.y, d = Math.hypot(dx, dy);
  if (d + r <= loop.r || d > loop.r + 0.7 || d < 0.1) return null;
  if (dy < 0 && (half === 1 ? dx < 0 : dx > 0)) return null;
  return { depth: d + r - loop.r, nx: -dx / d, ny: -dy / d };
}

const HEAD = [0.02, 0.92, 0.17];
const FRAME = [[0, -0.42, 0.12], [-0.8, 0.12, 0.1], [0.55, 0.42, 0.1]];

export class Bike {
  constructor(track, x = 4, kind = 'badger') {
    this.feel = { ...FEEL, ...BIKES[kind].feel }; this.kind = kind; this.nitro = 0;
    this.track = track;
    this.wheels = [{ turn: 0, down: false, press: 0 }, { turn: 0, down: false, press: 0 }];
    this.place(x);
  }

  place(x) {
    const over = this.track.hangs(x), ground = over ? this.track.under : this.track;
    this.x = x; this.flip = over ? -1 : 1; this.loop = 0; this.slip = 0;
    this.y = this.flip * (ground.height(x) + 0.8);
    this.angle = ground.slope(x);
    this.vx = 0; this.vy = 0; this.spin = 0;
    this.crashed = false; this.stuck = 0; this.landing = 0; this.lean = 0; this.gas = 0;
    this.airTime = 0; this.airTurn = 0; this.judge = null; this.event = null; this.boosting = false;
  }

  world(lx, ly) {
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return [this.x + lx * c - ly * s, this.y + this.flip * (lx * s + ly * c)];
  }
  get roll() { return this.track.roll(this.x); }

  // Through a gate: gravity turns over and the bike rolls with it.
  turnOver(flip) {
    this.flip = flip; this.angle = -this.angle; this.spin = -this.spin;
    this.judge = null; this.airTime = 0; this.airTurn = 0; this.loop = 0;
    this.wheels.forEach(w => { w.nx = undefined; });
    const ground = flip < 0 ? this.track.under : this.track, low = ground.height(this.x) + 0.85, was = this.y;
    if (flip * this.y < low) { this.y = flip * low; this.vy = 0; this.slip = was - this.y; }
  }

  // Which part of a loop the bike is on: 0 none, 1 going up, 2 coming down, 3 out the far side.
  loopNow() {
    const l = this.track.loops.find(q => Math.abs(this.x - q.x) < q.r + 2);
    if (!l || this.flip < 0) { this.loop = 0; return null; }
    const dx = this.x - l.x, dy = this.y - l.y;
    if (this.loop === 0 && dx > -0.2 && dx < 1.5 && Math.hypot(dx, dy) < l.r) this.loop = 1;
    else if (this.loop === 1 && dx < 0 && dy > 0) this.loop = 2;
    else if (this.loop === 1 && dx < -0.6 && dy < 0) this.loop = 0;
    else if (this.loop === 2 && dx > 0.2 && dy < 0) {
      this.loop = 3; this.airTurn = 0; this.event = { loop: true }; this.nitro = Math.min(1, this.nitro + 0.25);
    }
    return this.loop === 1 || this.loop === 2 ? l : null;
  }

  get grounded() { return this.wheels[0].down || this.wheels[1].down; }
  get speed() { return Math.hypot(this.vx, this.vy); }

  // One tick. input: gas 0-1, brake 0-1, lean -1 (forward) to 1 (back).
  step(input) {
    const F = this.feel;
    this.event = null;
    const over = this.track.hangs(this.x) ? -1 : 1;
    if (over !== this.flip) { this.turnOver(over); this.event = { over: true }; }
    this.slip *= 0.985;
    const loop = this.loopNow();
    // From here to the end of the step everything is the right way up, as seen in the mirror.
    const g = this.flip, track = g < 0 ? this.track.under : this.track;
    this.y *= g; this.vy *= g;
    const touch = (px, py, r) => {
      const a = track.touch(px, py, r), b = loop && ring(loop, this.loop, px, py, r);
      return a && b ? (a.depth > b.depth ? a : b) : a || b;
    };
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    let fx = 0, fy = -F.gravity * F.mass, torque = 0;
    const wasDown = this.grounded, fall = this.vy;
    const live = !this.crashed;
    const gas = live ? input.gas : 0, brake = live ? input.brake : 0, lean = live ? input.lean : 0;
    this.gas = gas;
    this.boosting = live && !!input.boost && this.nitro > 0;
    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - DT / 1.8);
      if (!wasDown) { fx += c * 700; fy += s * 700; }
    }
    const kick = this.boosting ? 1.65 : 1, twist = this.boosting ? 1 : gas;
    this.lean += (lean - this.lean) * 0.05;

    ANCHORS.forEach(([lx, ly], i) => {
      const wheel = this.wheels[i];
      const rx = lx * c - ly * s, ry = lx * s + ly * c;
      const hit = touch(this.x + rx, this.y + ry, WHEEL);
      wheel.down = !!hit;
      wheel.press += ((hit ? Math.min(hit.depth, 0.4) : 0) - wheel.press) * 0.25;
      if (!hit) { wheel.turn -= (i ? this.vx : this.vx + gas * 9) / WHEEL * DT; return; }
      wheel.nx = hit.nx; wheel.ny = hit.ny;
      const { nx, ny, depth } = hit, tx = ny, ty = -nx;
      const vx = this.vx - this.spin * ry, vy = this.vy + this.spin * rx;
      const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      wheel.turn -= vt / WHEEL * DT;
      const floor = track.surface(this.x + rx), mud = floor === 'm', bouncy = floor === 'e';
      let push = F.spring * depth * (bouncy ? 1.5 : 1) - F.damper * vn * (bouncy && vn > 0 ? 0.1 : 1);
      if (depth > F.travel) push += F.bumpStop * (depth - F.travel);
      push = Math.min(60000, Math.max(0, push));
      let drive = -vt * (mud ? 75 : 4);
      if (i === 0 && twist) drive += twist * kick * Math.min(F.pull, F.power / Math.max(1, vt)) * (mud ? 0.8 : 1);
      if (i === 0 && live && floor === 'z' && vt > -1) drive += 2600;
      if (brake) {
        if (vt > 0.4) drive -= brake * Math.min(F.brake, vt * 900);
        else if (i === 0) drive -= brake * 700 * Math.max(0, 1 + vt / F.reverseSpeed);
      }
      const most = F.grip * push;
      drive = Math.min(most, Math.max(-most, drive));
      const px = nx * push, py = ny * push, dx = tx * drive, dy = ty * drive;
      fx += px + dx; fy += py + dy;
      torque += rx * py - ry * px;
      const cx = rx - nx * WHEEL, cy = ry - ny * WHEEL;
      torque += (cx * dy - cy * dx) * F.pitch;
    });

    for (const [lx, ly, r] of FRAME) {
      const rx = lx * c - ly * s, ry = lx * s + ly * c;
      const hit = touch(this.x + rx, this.y + ry, r);
      if (!hit) continue;
      const vx = this.vx - this.spin * ry, vy = this.vy + this.spin * rx;
      const vn = vx * hit.nx + vy * hit.ny, vt = vx * hit.ny - vy * hit.nx;
      const push = Math.min(50000, Math.max(0, 40000 * hit.depth - 900 * vn));
      const rub = -Math.sign(vt) * Math.min(0.35 * push, Math.abs(vt) * 400);
      const px = hit.nx * push + hit.ny * rub, py = hit.ny * push - hit.nx * rub;
      fx += px; fy += py; torque += rx * py - ry * px;
    }

    const down = this.grounded;
    const drag = (down ? F.drag : F.airDrag) * this.speed;
    fx -= drag * this.vx; fy -= drag * this.vy;
    if (down && !loop) torque += lean * F.groundLean;

    this.vx += fx / F.mass * DT;
    this.vy += fy / F.mass * DT;
    this.spin += torque / F.inertia * DT;
    if (!down) {
      if (lean) this.spin += (lean * F.airLean - this.spin) * F.airLeanRate * DT;
      else this.spin -= this.spin * F.airSettle * DT;
    } else this.spin -= this.spin * 1.5 * DT;
    this.x += this.vx * DT; this.y += this.vy * DT; this.angle += this.spin * DT;
    if (this.x < 1) { this.x = 1; this.vx = Math.max(0, this.vx); }
    if (this.x > this.track.length - 3) { this.x = this.track.length - 3; this.vx = Math.min(0, this.vx); }

    // Tricks: count the turns made in the air, then wait a moment to see the landing hold.
    if (loop) { this.airTime = 0; this.airTurn = 0; this.judge = null; }
    else if (!down) { this.airTime += DT; this.airTurn += this.spin * DT; }
    else if (this.airTime) {
      if (this.airTime > 0.3) {
        const off = this.angle - track.slope(this.x), miss = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
        this.judge = { turn: this.airTurn, air: this.airTime, miss, wait: 0.18 };
      }
      this.airTime = 0; this.airTurn = 0;
    }
    if (this.judge && (this.judge.wait -= DT) <= 0) {
      const { turn, air, miss } = this.judge; this.judge = null;
      const flips = Math.floor((Math.abs(turn) + 1) / (Math.PI * 2)), clean = air > 0.7 && miss < 0.28;
      if (live && (flips || clean)) {
        this.event = { flips, back: turn > 0, clean, air };
        this.nitro = Math.min(1, this.nitro + flips * 0.5 + (clean ? 0.16 : 0));
      }
    }

    this.landing = !wasDown && down ? Math.max(0, -fall) : 0;
    if (live) {
      this.stuck = !down && this.speed < 0.6 ? this.stuck + DT : 0;
      if (this.stuck > 1) this.crashed = true;
      const cs = Math.cos(this.angle), sn = Math.sin(this.angle);
      if (touch(this.x + HEAD[0] * cs - HEAD[1] * sn, this.y + HEAD[0] * sn + HEAD[1] * cs, HEAD[2])) this.crashed = true;
    }
    this.y *= g; this.vy *= g;
  }
}
