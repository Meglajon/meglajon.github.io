/* Turns the phone's camera into a light meter.

   Chrome on Android lets a page switch the camera to manual and set its shutter and ISO. So this works
   like a proper meter: change the phone's exposure until the part being measured comes out mid-grey, then
   the light level follows from the settings that did it. Nothing is recorded, saved or sent anywhere.

   If the phone won't allow that, it falls back to test photos, whose hidden details (EXIF) say what
   exposure was used. */
import { evOf, clamp } from "./exposure.js";

const GREY = 0.15;               // how bright a metered mid-tone comes out in a picture, 0 to 1 linear
const UNIT = 10000;              // browsers count exposure time in 1/10,000ths of a second
const SETTLE = 380;              // ms for a new exposure to reach the picture
const wait = ms => new Promise(r => setTimeout(r, ms));
const timeout = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error("timeout"); })]);
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

export class Meter {
  constructor(video) {
    this.video = video;
    this.kind = "off";           // off, starting, live, photo, blocked, unsupported
    this.lens = { n: 1.7, eq: 25 };  // typical Pixel main camera, until a test photo says otherwise
    this.region = null;          // {x, y, w, h} of the video to measure, 0 to 1
    this.spot = null;            // {x, y, r} inside the region, 0 to 1
    this.onread = () => {}; this.onstate = () => {};
    this.canvas = document.createElement("canvas"); this.canvas.width = 48; this.canvas.height = 32;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
  }
  state(kind, detail = "") { this.kind = kind; this.detail = detail; this.onstate(kind, detail); }
  get running() { return this.kind === "live" || this.kind === "photo"; }

  async start() {
    if (this.running || this.kind === "starting") return;
    const run = this.run = Symbol("run");
    this.state("starting");
    if (!navigator.mediaDevices?.getUserMedia) return this.state("unsupported");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } } });
    } catch (e) { if (this.run === run) this.state(e.name === "NotAllowedError" ? "blocked" : "unsupported", e.name); return; }
    if (this.run !== run) { stream.getTracks().forEach(t => t.stop()); return; }
    this.stream = stream; this.track = stream.getVideoTracks()[0];
    this.track.addEventListener("ended", () => { if (this.run === run) { this.stop(); } });
    this.video.srcObject = stream;
    try { await this.video.play(); } catch { /* it starts by itself once visible */ }

    // the list of what the camera can do sometimes arrives a moment late
    let caps = {};
    for (let i = 0; i < 12 && this.run === run; i++) {
      caps = this.track.getCapabilities?.() || {};
      if (caps.exposureTime && caps.iso) break;
      await wait(150);
    }
    if (this.run !== run) return;
    this.capture = "ImageCapture" in window ? new ImageCapture(this.track) : null;
    this.caps = caps;
    const canSet = caps.exposureTime?.max > caps.exposureTime?.min && caps.iso?.max > caps.iso?.min && (caps.exposureMode || []).includes("manual");
    if (canSet && await this.expose(100, clamp(200, caps.iso.min, caps.iso.max))) {
      this.state("live"); this.loop(run); this.learnLens(run); return;
    }
    if (this.run === run && this.capture && await this.photoReading()) { this.state("photo"); this.photoLoop(run); return; }
    if (this.run === run) { this.stop(); this.state("unsupported", "exposure"); }
  }
  stop() {
    this.run = null;
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = this.track = this.capture = null; this.video.srcObject = null;
    this.state("off");
  }

  async expose(time, iso) {
    const t = clamp(time, this.caps.exposureTime.min, this.caps.exposureTime.max), s = Math.round(clamp(iso, this.caps.iso.min, this.caps.iso.max));
    try { await timeout(this.track.applyConstraints({ advanced: [{ exposureMode: "manual", exposureTime: t, iso: s }] }), 3000); }
    catch { return false; }
    if ((this.track?.getSettings?.().exposureMode || "manual") !== "manual") return false;
    this.exp = { t, iso: s }; this.changed = performance.now();
    return true;
  }
  /* Split a total exposure between shutter and ISO. 10 ms steps match UK mains flicker. */
  plan(total) {
    const { exposureTime: T, iso: S } = this.caps;
    if (total / S.min < 100) return [Math.max(T.min, total / S.min), S.min];
    const t = [100, 200, 300].find(x => x <= T.max && total / x <= 800) || Math.min(300, T.max);
    return [t, total / t];
  }

  /* Average brightness of the measured part, in linear light, plus the middle and edges for spotting backlight */
  look() {
    const v = this.video, vw = v.videoWidth, vh = v.videoHeight, R = this.region || { x: 0, y: 0, w: 1, h: 1 };
    if (!vw || v.readyState < 2) return null;
    const { width: w, height: h } = this.canvas;
    this.ctx.drawImage(v, R.x * vw, R.y * vh, R.w * vw, R.h * vh, 0, 0, w, h);
    return this.sum(this.ctx.getImageData(0, 0, w, h).data, w, h);
  }
  sum(d, w, h) {
    let all = 0, allW = 0, mid = 0, midN = 0, edge = 0, edgeN = 0, sp = 0, spN = 0;
    const s = this.spot;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, l = 0.2126 * LIN[d[i]] + 0.7152 * LIN[d[i + 1]] + 0.0722 * LIN[d[i + 2]];
      const nx = (x + 0.5) / w - 0.5, ny = (y + 0.5) / h - 0.5, r = Math.hypot(nx, ny);
      const k = r < 0.28 ? 2 : 1;                      // leans towards the middle, as the camera's evaluative mode does
      all += l * k; allW += k;
      if (r < 0.2) { mid += l; midN++; } else if (r > 0.38) { edge += l; edgeN++; }
      if (s && Math.hypot(nx + 0.5 - s.x, (ny + 0.5 - s.y) * h / w) < s.r) { sp += l; spN++; }
    }
    const whole = all / allW;
    return { whole, value: spN ? sp / spN : whole, contrast: Math.log2((edge / edgeN + 0.002) / (mid / midN + 0.002)) };
  }

  async loop(run) {
    let misses = 0;
    while (this.run === run) {
      await wait(110);
      if (this.paused || this.busy || document.hidden || performance.now() - this.changed < SETTLE) continue;
      const seen = this.look();
      if (!seen) continue;
      const v = seen.value;
      const err = v > 0.8 ? 3 : v < 0.004 ? -4 : Math.log2(v / GREY);
      const total = this.exp.t * this.exp.iso;
      if (Math.abs(err) > 0.3) {
        const [t, iso] = this.plan(total / 2 ** err);
        const before = this.exp;
        const nt = clamp(t, this.caps.exposureTime.min, this.caps.exposureTime.max), ni = Math.round(clamp(iso, this.caps.iso.min, this.caps.iso.max));
        const change = Math.abs(Math.log2((nt * ni) / (before.t * before.iso)));
        if (change > 0.08 && misses < 12) { misses++; if (!await this.expose(nt, ni)) { if (this.run === run) { this.stop(); this.state("unsupported", "exposure"); } return; } if (Math.abs(err) > 1.2) continue; }
        if (change > 0.08) { if (misses >= 12) misses = 0; continue; }
        // nothing left to change: the light is beyond what the phone can see
        this.report(evOf(this.lens.n, before.t / UNIT, before.iso) + err, seen, err < -2 ? "dark" : "");
        continue;
      }
      misses = 0;
      this.report(evOf(this.lens.n, this.exp.t / UNIT, this.exp.iso) + err, seen, "");
    }
  }
  report(ev, seen, limit) { this.onread({ ev, whole: ev + Math.log2(seen.whole / Math.max(seen.value, 1e-4)), contrast: seen.contrast, limit }); }

  /* One quiet test photo tells us the phone lens's real aperture and field of view */
  async learnLens(run) {
    if (!this.capture || this.lens.known) return;
    await wait(1500);
    if (this.run !== run) return;
    this.busy = true;
    try {
      const x = readExif(await (await timeout(this.capture.takePhoto(), 5000)).arrayBuffer());
      if (x.n > 0.9 && x.n < 5) { this.lens = { n: x.n, eq: x.eq > 15 && x.eq < 60 ? x.eq : this.lens.eq, known: true, model: x.model }; this.onlens?.(this.lens); }
    } catch { /* keep the typical figures */ }
    this.busy = false; this.changed = performance.now();
    if (this.run === run && this.exp) await this.expose(this.exp.t, this.exp.iso);
  }

  /* The slower way: read the exposure out of a photo */
  async photoReading(blob) {
    try {
      const b = blob || await timeout(this.capture.takePhoto(), 6000);
      const x = readExif(await b.arrayBuffer());
      if (!(x.t > 0 && x.iso > 0)) return false;
      const img = await createImageBitmap(b, { imageOrientation: "from-image" }), { width: w, height: h } = this.canvas;
      const R = this.region || { x: 0, y: 0, w: 1, h: 1 };
      this.ctx.drawImage(img, R.x * img.width, R.y * img.height, R.w * img.width, R.h * img.height, 0, 0, w, h);
      img.close();
      const seen = this.sum(this.ctx.getImageData(0, 0, w, h).data, w, h);
      this.report(evOf(x.n || this.lens.n, x.t, x.iso) + clamp(Math.log2(Math.max(seen.value, 0.002) / GREY), -4, 3), seen, "");
      return true;
    } catch { return false; }
  }
  async photoLoop(run) {
    while (this.run === run) { await wait(2500); if (!this.paused && !document.hidden && this.run === run) await this.photoReading(); }
  }
}

/* Just enough of a JPEG reader to find the exposure details */
export function readExif(buf) {
  const v = new DataView(buf), out = {};
  if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return out;
  let p = 2;
  while (p + 4 < v.byteLength) {
    const mark = v.getUint16(p), len = v.getUint16(p + 2);
    if (mark === 0xFFE1 && v.getUint32(p + 4) === 0x45786966) { try { tiff(p + 10); } catch { /* damaged */ } break; }
    if ((mark & 0xFF00) !== 0xFF00 || mark === 0xFFDA) break;
    p += 2 + len;
  }
  return out;
  function tiff(o) {
    const le = v.getUint16(o) === 0x4949, u16 = a => v.getUint16(a, le), u32 = a => v.getUint32(a, le);
    const ratio = a => u32(a) / u32(a + 4);
    const ifd = at => {
      for (let i = 0, n = u16(at); i < n; i++) {
        const e = at + 2 + i * 12, tag = u16(e), type = u16(e + 2), count = u32(e + 4), val = e + 8;
        if (tag === 0x8769) ifd(o + u32(val));
        else if (tag === 0x829A) out.t = ratio(o + u32(val));
        else if (tag === 0x829D) out.n = ratio(o + u32(val));
        else if (tag === 0x8827) out.iso = type === 3 ? u16(val) : u32(val);
        else if (tag === 0xA405) out.eq = type === 3 ? u16(val) : u32(val);
        else if (tag === 0x0110) { let s = ""; const a = count > 4 ? o + u32(val) : val; for (let j = 0; j < count - 1 && j < 40; j++) s += String.fromCharCode(v.getUint8(a + j)); out.model = s; }
      }
    };
    ifd(o + u32(o + 4));
  }
}
