// The bike and how it moves. No drawing here, so the track checker can use it too.
export const DT = 1 / 240;
export const WHEEL = 0.34;                       // wheel radius in metres
export const ANCHORS = [[-0.66, -0.5], [0.68, -0.5]];   // rear and front, suspension at full stretch

export const FEEL = {
  gravity: 12, mass: 180, inertia: 62,
  spring: 15000, damper: 1500, travel: 0.3, bumpStop: 90000,
  grip: 1.5, pull: 2150, power: 27000, drag: 2.2, airDrag: 0.25,
  brake: 1700, reverseSpeed: 4,
  pitch: 0.42,                                   // how much the throttle lifts the front
  airLean: 5.6, airLeanRate: 7, airSettle: 2.2, groundLean: 700,
};

// Three bikes to choose from. Each changes a few of the numbers above.
export const BIKES = {
  badger: { name: 'Badger 250', plate: '250', voice: 'middle', text: 'Does everything well', medals: 0, feel: {} },
  flea: { name: 'Flea 125', plate: '125', voice: 'small', text: 'Flips fast, less pull', medals: 2,
    feel: { pull: 1900, power: 22500, airLean: 7.4, airLeanRate: 9.5, spring: 14000 } },
  bullock: { name: 'Bullock 450', plate: '450', voice: 'large', text: 'Huge pull, slow to flip', medals: 5,
    feel: { pull: 2500, power: 34000, airLean: 4.9, airLeanRate: 5.5, pitch: 0.46 } },
};
export const REACH = 1.15;                       // how close you must pass to a star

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
    this.x = x;
    this.y = this.track.height(x) + 0.8;
    this.angle = this.track.slope(x);
    this.vx = 0; this.vy = 0; this.spin = 0;
    this.crashed = false; this.stuck = 0; this.landing = 0; this.lean = 0; this.gas = 0;
    this.airTime = 0; this.airTurn = 0; this.judge = null; this.event = null; this.boosting = false;
  }

  world(lx, ly) {
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return [this.x + lx * c - ly * s, this.y + lx * s + ly * c];
  }

  get grounded() { return this.wheels[0].down || this.wheels[1].down; }
  get speed() { return Math.hypot(this.vx, this.vy); }

  // One tick. input: gas 0-1, brake 0-1, lean -1 (forward) to 1 (back).
  step(input) {
    const F = this.feel, { track } = this;
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    let fx = 0, fy = -F.gravity * F.mass, torque = 0;
    const wasDown = this.grounded, fall = this.vy;
    const live = !this.crashed;
    const gas = live ? input.gas : 0, brake = live ? input.brake : 0, lean = live ? input.lean : 0;
    this.gas = gas; this.event = null;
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
      const hit = track.touch(this.x + rx, this.y + ry, WHEEL);
      wheel.down = !!hit;
      wheel.press += ((hit ? Math.min(hit.depth, 0.4) : 0) - wheel.press) * 0.25;
      if (!hit) { wheel.turn -= (i ? this.vx : this.vx + gas * 9) / WHEEL * DT; return; }
      wheel.nx = hit.nx; wheel.ny = hit.ny;
      const { nx, ny, depth } = hit, tx = ny, ty = -nx;
      const vx = this.vx - this.spin * ry, vy = this.vy + this.spin * rx;
      const vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      wheel.turn -= vt / WHEEL * DT;
      let push = F.spring * depth - F.damper * vn;
      if (depth > F.travel) push += F.bumpStop * (depth - F.travel);
      push = Math.min(60000, Math.max(0, push));
      const floor = track.surface(this.x + rx), mud = floor === 'm';
      let drive = -vt * (mud ? 75 : 4);
      if (i === 0 && twist) drive += twist * kick * Math.min(F.pull, F.power / Math.max(1, vt)) * (mud ? 0.8 : 1);
      if (i === 0 && live && floor === 'z' && vt > -1) drive += 2300;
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
      const hit = track.touch(this.x + rx, this.y + ry, r);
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
    if (down) torque += lean * F.groundLean;

    this.vx += fx / F.mass * DT;
    this.vy += fy / F.mass * DT;
    this.spin += torque / F.inertia * DT;
    if (!down) {
      if (lean) this.spin += (lean * F.airLean - this.spin) * F.airLeanRate * DT;
      else this.spin -= this.spin * F.airSettle * DT;
    } else this.spin -= this.spin * 1.5 * DT;
    this.x += this.vx * DT; this.y += this.vy * DT; this.angle += this.spin * DT;
    if (this.x < 1) { this.x = 1; this.vx = Math.max(0, this.vx); }
    if (this.x > track.length - 3) { this.x = track.length - 3; this.vx = Math.min(0, this.vx); }

    // Tricks: count the turns made in the air, then wait a moment to see the landing hold.
    if (!down) { this.airTime += DT; this.airTurn += this.spin * DT; }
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
      const [hx, hy] = this.world(HEAD[0], HEAD[1]);
      if (track.touch(hx, hy, HEAD[2])) this.crashed = true;
    }
  }
}
