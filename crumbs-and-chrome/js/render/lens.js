// The camera's glass. The scene is drawn to a picture first, then photographed: things far
// from the car fall softly out of focus, bright spots glow, the corners darken a touch and
// the colours are graded. On slower devices all this is skipped and the scene drawn directly.
import { THREE } from './kit.js';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uSharp, uSoft, uClose;
float away(vec2 uv) { float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
float blurAt(vec2 uv) {
  float d = away(uv);
  return clamp(max((d - uFocus - uSharp) / uSoft, (uFocus - uClose - d) / (uClose * 1.1)), 0.0, 1.0);
}`;

export class Lens {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene(); this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();                   // one big triangle covers the screen
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const target = (samples = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: samples > 0 });
    this.photo = target(4); this.photo.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.soft = [target(), target()]; this.glow = [target(), target()];
    const depth = this.depth = { tDepth: { value: this.photo.depthTexture }, uNear: { value: 0.5 }, uFar: { value: 420 }, uFocus: { value: 14 }, uSharp: { value: 20 }, uSoft: { value: 105 }, uClose: { value: 7 } };
    const pass = (uniforms, fragment) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: fragment, depthTest: false, depthWrite: false, toneMapped: false });
    const size = () => ({ value: new THREE.Vector2() });
    // Shrink the picture, keeping only what is out of focus, so sharp things leave no halo.
    this.pickSoft = pass({ tScene: { value: this.photo.texture }, uStep: size(), ...depth }, `${DEPTH} uniform sampler2D tScene; uniform vec2 uStep; varying vec2 vUv;
      void main() { vec4 sum = vec4(0.0); for (int i = 0; i < 4; i++) { vec2 at = vUv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * uStep; float b = blurAt(at) + 0.002; sum += vec4(min(texture2D(tScene, at).rgb, 9.0) * b, b); } gl_FragColor = sum * 0.25; }`);
    this.pickGlow = pass({ tScene: { value: this.photo.texture }, uStep: size() }, `uniform sampler2D tScene; uniform vec2 uStep; varying vec2 vUv;
      void main() { vec3 sum = vec3(0.0); for (int i = 0; i < 16; i++) { vec3 c = min(texture2D(tScene, vUv + (vec2(i & 3, i >> 2) - 1.5) * uStep).rgb, 8.0); float l = max(c.r, max(c.g, c.b)); sum += c * smoothstep(0.95, 2.2, l); } gl_FragColor = vec4(sum / 16.0, 1.0); }`);
    this.smear = pass({ tFrom: { value: null }, uStep: size() }, `uniform sampler2D tFrom; uniform vec2 uStep; varying vec2 vUv;
      void main() { vec4 c = texture2D(tFrom, vUv) * 0.227; c += (texture2D(tFrom, vUv + uStep * 1.385) + texture2D(tFrom, vUv - uStep * 1.385)) * 0.316; c += (texture2D(tFrom, vUv + uStep * 3.231) + texture2D(tFrom, vUv - uStep * 3.231)) * 0.0703; gl_FragColor = c; }`);
    this.print = pass({ tScene: { value: this.photo.texture }, tSoft: { value: null }, tGlow: { value: null }, uExposure: { value: 1 }, uWarm: { value: 0 }, uGlow: { value: 0.5 }, uPixel: size(), uTime: { value: 0 }, ...depth }, `${DEPTH}
      uniform sampler2D tScene, tSoft, tGlow; uniform float uExposure, uWarm, uGlow, uTime; uniform vec2 uPixel; varying vec2 vUv;
      vec3 film(vec3 x) { x *= 0.72; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        vec3 c = texture2D(tScene, vUv).rgb; vec4 s = texture2D(tSoft, vUv);
        float b = blurAt(vUv);
        vec3 far = s.rgb / max(s.a, 0.002);
        c = mix(c, far, smoothstep(0.04, 0.5, b));
        c += texture2D(tGlow, vUv).rgb * uGlow;
        c *= uExposure * mix(vec3(1.0), vec3(1.04, 1.0, 0.95), uWarm);
        c = film(c);
        float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.04);           // a little richer
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);                                        // and punchier
        vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.42;
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;   // stops skies banding
        gl_FragColor = vec4(c, 1.0);
      }`);
  }

  resize(w, h) {
    this.photo.setSize(w, h);
    const small = (list, k) => list.forEach(t => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))));
    small(this.soft, 4); small(this.glow, 8);
    this.pickSoft.uniforms.uStep.value.set(1 / w, 1 / h); this.pickGlow.uniforms.uStep.value.set(2 / w, 2 / h);
    this.print.uniforms.uPixel.value.set(1 / w, 1 / h);
  }

  pass(material, to) { this.quad.material = material; this.renderer.setRenderTarget(to); this.renderer.render(this.scene, this.eye); }
  smooth(pair, times, reach) {
    for (let i = 0; i < times; i++) for (const [from, to, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1]]) {
      this.smear.uniforms.tFrom.value = pair[from].texture; this.smear.uniforms.uStep.value.set((x * reach) / pair[0].width, (y * reach) / pair[0].height);
      this.pass(this.smear, pair[to]);
    }
  }

  shoot(scene, camera, focus) {
    const { renderer, depth } = this, shadows = renderer.shadowMap.autoUpdate;
    depth.uNear.value = camera.near; depth.uFar.value = camera.far; depth.uFocus.value = focus;
    renderer.setRenderTarget(this.photo); renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = false;
    this.pass(this.pickSoft, this.soft[0]); this.smooth(this.soft, 2, 1.1);
    this.pass(this.pickGlow, this.glow[0]); this.smooth(this.glow, 2, 1.4);
    this.print.uniforms.tSoft.value = this.soft[0].texture; this.print.uniforms.tGlow.value = this.glow[0].texture; this.print.uniforms.uTime.value = (this.print.uniforms.uTime.value + 1.7) % 100;
    this.pass(this.print, null);
    renderer.shadowMap.autoUpdate = shadows;
  }
}
