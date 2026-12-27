// Two ways of watching: chasing along behind, or the classic view from above that never turns.
import { THREE } from './kit.js';
import { angleGap, clamp, lerp } from '../engine/maths.js';

export class Camera {
  constructor() {
    this.lens = new THREE.PerspectiveCamera(50, 1, 0.5, 420);
    this.turn = 0; this.lift = 0; this.shake = 0; this.at = new THREE.Vector3(); this.fresh = true; this.view = 'chase';
  }

  resize(w, h) {
    const wide = w / h;
    this.lens.aspect = wide;
    // Tall phone screens need a taller lens to see enough of the road either side.
    this.lens.fov = wide >= 1.25 ? 47 : clamp((2 * Math.atan(Math.tan(0.42) / Math.max(0.42, wide)) * 180) / Math.PI, 47, 74);
    this.portrait = wide < 1;
    this.lens.updateProjectionMatrix();
  }

  cut() { this.fresh = true; }

  follow(car, x, y, z, heading, dt, tall) {
    const chase = this.view === 'chase', falling = car.fallen > 0;
    const spinning = car.spin > 0;
    if (this.fresh) this.turn = heading;
    if (!spinning && !falling) this.turn += angleGap(this.turn, heading) * (1 - Math.exp(-(car.speed < -1 ? 1.4 : 4.2) * dt));
    const pace = clamp(Math.abs(car.speed) / 24, 0, 1.3);
    const wantLift = chase ? this.blocked(x, y, z, tall) : 0;
    this.lift += (wantLift - this.lift) * (1 - Math.exp(-(wantLift > this.lift ? 7 : 2.2) * dt));
    const back = chase ? lerp(12.6 + pace * 1.8, 5, this.lift) : 15, up = chase ? lerp(this.portrait ? 13.5 : 11.6, 23, this.lift) + pace * 1.4 : this.portrait ? 36 : 29;
    const angle = chase ? this.turn : Math.PI, dx = Math.sin(angle), dz = Math.cos(angle);
    const ahead = chase ? 4.6 + pace * 2 : 0;
    const lead = chase ? [0, 0] : [car.vx * 0.16, car.vz * 0.16];
    const goal = new THREE.Vector3(x + lead[0], falling ? this.at.y : y, z + lead[1]);
    if (this.fresh) this.at.copy(goal);
    this.at.x += (goal.x - this.at.x) * (1 - Math.exp(-(chase ? 16 : 5) * dt)); this.at.z += (goal.z - this.at.z) * (1 - Math.exp(-(chase ? 16 : 5) * dt));
    this.at.y += (goal.y - this.at.y) * (1 - Math.exp(-5 * dt));
    this.fresh = false;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const j = this.shake * this.shake * 0.5;
    this.lens.position.set(this.at.x - dx * back + (Math.random() - 0.5) * j, this.at.y + up + (Math.random() - 0.5) * j, this.at.z - dz * back);
    this.lens.lookAt(this.at.x + dx * ahead, this.at.y + 0.6, this.at.z + dz * ahead);
  }

  // Is something tall standing between the camera and the car? If so rise up and look over it.
  blocked(x, y, z, tall) {
    const dx = -Math.sin(this.turn), dz = -Math.cos(this.turn);
    let most = 0;
    for (const c of tall) {
      const ox = c.x - x, oz = c.z - z, along = ox * dx + oz * dz, across = Math.abs(ox * dz - oz * dx), r = (c.r || Math.max(c.hw, c.hd)) + 1.2;
      if (along < 0.5 || along > 14 + r || across > r) continue;
      const line = y + 1 + clamp(along, 0, 14) * 0.85;               // height of the view line above it
      if (c.h > line - 1) most = Math.max(most, clamp((c.h - line + 2) / 7, 0.35, 1));
    }
    return most;
  }

  // A slow drift round the track for the menus.
  tour(track, time) {
    const s = time * 6, a = track.glide(s), b = track.glide(s + 24, 20), swing = Math.sin(time * 0.13);
    this.lens.position.set(a.x + Math.sin(time * 0.1) * 9, 15 + swing * 3, a.z + 13);
    this.lens.lookAt(b.x, 0, b.z - 2);
    this.fresh = true;
  }

  orbit(x, y, z, angle, distance, height, side = 0, drop = 0) {
    this.lens.position.set(x + Math.sin(angle) * distance, y + height, z + Math.cos(angle) * distance);
    this.lens.lookAt(x + side, y + 0.5 + drop, z);
    this.fresh = true;
  }
}
