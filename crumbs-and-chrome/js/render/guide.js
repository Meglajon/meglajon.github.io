// A big arrow over your car that points the way round the track. It shows for a moment after
// you are put back on the road, and whenever you are facing the wrong way or lost.
import { THREE } from './kit.js';
import { wrap } from '../engine/maths.js';

const AFTER_RETURN = 3, AHEAD = 9;
const OUTLINE = [[0, 2.1], [1.75, 0.1], [0.75, 0.1], [0.75, -1.7], [-0.75, -1.7], [-0.75, 0.1], [-1.75, 0.1]];

export class Guide {
  constructor(scene) {
    // Drawn over everything else, so no teapot can hide it.
    const layer = (size, lift, colour, order) => {
      const shape = new THREE.Shape(OUTLINE.map(([x, z]) => new THREE.Vector2(-x * size, z * size)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      m.position.y = lift; m.renderOrder = order; return m;
    };
    this.arrow = new THREE.Group();
    this.arrow.add(layer(1.28, 0, 0x2b1a24, 20), layer(1.14, 0.02, 0xffffff, 21), layer(0.92, 0.04, 0xff7a1a, 22));
    this.arrow.visible = false; this.arrow.rotation.order = 'YXZ'; scene.add(this.arrow);
    this.left = 0; this.astray = 0; this.size = 0; this.clock = 0;
  }

  returned() { this.left = AFTER_RETURN; }
  hide() { this.left = this.astray = this.size = 0; this.arrow.visible = false; }

  // x, y, z and heading are where the car is drawn, which is a touch smoother than where it is.
  update(car, track, x, y, z, heading, dt) {
    this.clock += dt; this.left = Math.max(0, this.left - dt);
    const i = car.near, facing = Math.sin(heading) * track.tx[i] + Math.cos(heading) * track.tz[i], racing = !car.fallen && !car.out && car.finish === null;
    this.astray = racing && !car.spin && (facing < -0.3 || car.lost > 0.5) ? this.astray + dt : 0;
    const wanted = racing && (this.left > 0 || this.astray > 0.45);
    this.size += ((wanted ? 1 : 0) - this.size) * (1 - Math.exp(-14 * dt));
    this.arrow.visible = this.size > 0.03;
    if (!this.arrow.visible) return;
    // Aim at a point a little further round, so off the road it leads you back on to it.
    const j = wrap(i + Math.round(AHEAD / track.gap), track.n), aim = Math.atan2(track.x[j] - x, track.z[j] - z), nudge = 2.4 + Math.sin(this.clock * 9) * 0.35;
    this.arrow.position.set(x + Math.sin(aim) * nudge, y + 2.2, z + Math.cos(aim) * nudge);
    this.arrow.rotation.set(0, aim, 0); this.arrow.scale.setScalar(this.size * 0.95);
  }
}
