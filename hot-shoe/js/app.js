import { solve, shakeLimit, fmtAv, fmtTv, fmtSv, fNumber, describe, depthOfField, evOfDials, clamp, AV_MIN, AV_MAX, TV_MIN, TV_MAX, SV_MAX } from "./exposure.js";
import { SHOTS, OPTIONS, LIGHTS } from "./shots.js";
import { SETTINGS, VIDEO_SWAP, backScreenSteps, dialText } from "./guide.js";
import { startGuide } from "./guideview.js";
import { drawView } from "./diagrams.js";
import { Meter } from "./meter.js";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k !== null && k !== undefined && k !== "")); return n; };
const press = (b, on) => b.setAttribute("aria-pressed", String(!!on));

/* ---------------- what's remembered between visits */
const SAVE = "hot-shoe-1";
let saved = {}; try { saved = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { /* private window */ }
const S = { shot: "portrait", support: "hand", route: "buttons", theme: "auto", cal: 0, level: 0, eye: 3, lens: null, done: {}, ...saved,
  ev: 12, held: false, source: "eye", spot: null, read: null, lock: {}, set: {}, ec: null, focal: null, dist: null };
if (!SHOTS.some(s => s.id === S.shot)) S.shot = "portrait";
if (!LIGHTS[S.eye]) S.eye = 3;
S.ev = LIGHTS[S.eye][1];
const keep = () => { const { shot, support, route, theme, cal, level, eye, lens, done } = S; try { localStorage.setItem(SAVE, JSON.stringify({ shot, support, route, theme, cal, level, eye, lens, done })); } catch { /* fine without */ } };

/* ---------------- working out every setting */
const fmtEc = t => t === 0 ? "0" : (t > 0 ? "+" : "\u2212") + (Math.floor(Math.abs(t) / 3) || "") + ["", "\u2153", "\u2154"][Math.abs(t) % 3];
const stops = x => { const v = Math.round(Math.abs(x) * 10) / 10; return `${v} ${v === 1 ? "stop" : "stops"}`; };
let now;
function work() {
  const shot = SHOTS.find(s => s.id === S.shot), tripod = S.support === "tripod";
  const p = { ...shot, ...(tripod ? shot.tripod : {}) };
  const pick = (k, v) => S.set[k] ?? v;
  const focal = S.focal ?? p.focal, dist = S.dist ?? p.dist, is = pick("is", tripod ? "OFF" : "ON");
  const slowest = tripod ? p.freeze : Math.max(p.freeze, shakeLimit(focal, is === "ON"));
  const comp = S.ec ?? p.comp ?? 0;
  const lock = p.fixTv !== undefined && S.lock.tv === undefined ? { ...S.lock, tv: p.fixTv } : S.lock;
  const r = solve({ ev: S.ev, comp, p, slowest, lock });
  const mode = pick("mode", p.video ? "M" : S.spot || (S.lock.tv !== undefined && S.lock.av !== undefined) ? "M" : S.lock.tv !== undefined ? "Tv" : p.mode);
  const rec = {
    mode, tv: fmtTv(r.tv), av: fmtAv(r.av), sv: fmtSv(r.sv), ec: fmtEc(comp), fec: "0",
    af: p.af, point: p.point, metering: "Evaluative", drive: p.drive,
    wb: shot.id === "landscape" || p.video ? (S.ev >= 13.5 ? "Daylight" : S.ev >= 11.3 ? "Cloudy" : "Auto") : "Auto",
    style: p.style, quality: p.quality || "RAW + L",
    mirror: tripod && p.mirror && r.tv >= -6 && r.tv <= 21 ? "On" : "Off", lenr: r.tv <= 0 ? "Auto" : "Off",
    lensAf: p.lensAf || "AF", movie: p.movie || "Stills only", size: p.size || "1080, 25 fps", sound: p.sound || "Auto", is, zoom: `${focal} mm`, dist: `${dist} m`,
  };
  const v = Object.fromEntries(Object.entries(rec).map(([k, x]) => [k, S.set[k] ?? x]));
  const skip = { tv: ["Av", "P"].includes(v.mode), av: ["Tv", "P"].includes(v.mode), ec: v.mode === "M", fec: true, dist: true, ...(p.video ? { point: true, mirror: true, lenr: true } : {}) };
  now = { video: !!p.video, shot, p, tripod, r, v, focal, dist, slowest, comp, skip, dof: depthOfField(focal, fNumber(r.av), dist) };
  return now;
}
const ORDER = ["mode", "sv", "av", "tv", "ec", "af", "point", "drive", "metering", "wb", "style", "quality", "mirror", "lenr", "zoom", "is", "lensAf"];
const VIDEO_ORDER = ["mode", "movie", "size", "sound", "sv", "av", "tv", "ec", "af", "wb", "style", "zoom", "is", "lensAf"];
const order = () => now.video ? VIDEO_ORDER : ORDER, real = k => now.video && VIDEO_SWAP[k] || k;
const todo = () => order().filter(k => !now.skip[k] && S.done[k] !== now.v[k]);

/* The reason behind a value, in a sentence */
function why(k) {
  const { p, shot, tripod, v, r } = now, w = shot.why;
  if (tripod && w[k + "T"]) return w[k + "T"];
  if (k === "mode" && !(w.mode && v.mode === "M")) return S.spot ? "You're measuring one spot, and M stops the camera changing its mind about it."
    : { Av: "You choose the aperture, the camera matches the shutter.", Tv: "You choose the shutter, the camera matches the aperture.", M: "Both stay where you put them.", P: "The camera picks both." }[v.mode];
  if (k === "sv" && !w.sv) return r.sv === 0 ? "ISO 100 gives the cleanest picture, and there's enough light for it." : r.sv >= 15 ? "It's dark, so this is a grainy setting. A grainy picture still beats a blurred one." : "Just high enough to keep the shutter fast.";
  if (k === "ec" && !w.ec) return "Snow, sand or a white dress? Go to +1. A black dog or a dark stage? Go to \u22121.";
  if (k === "tv" && S.support === "hand" && now.slowest > p.freeze) return `Slower than ${fmtTv(now.slowest)} risks camera shake at ${now.focal} mm.`;
  if (w[k]) return w[k];
  return { af: "One-Shot locks focus on things that stay still.", metering: "Judges the whole scene, and copes well with most of them. The app measures in much the same way.",
    drive: "One picture each time you press.", wb: v.wb === "Auto" ? "The camera judges the colour of the light. It does well except under old-style bulbs." : "A guess from how bright it is. Change it if the light looks different to you.",
    style: "Sets the colours of JPEGs and the preview. RAW files can be changed later.", quality: v.quality === "RAW" ? "RAW on its own keeps bursts going for longer." : "RAW to edit, JPEG to share straight away.",
    mirror: v.mirror === "On" ? "At these speeds the mirror's slap can blur the picture." : "Only helps on a tripod, between about 1/125 and 4 seconds.",
    lenr: v.lenr === "Off" ? "Only matters at 1 second or longer." : "Cleans up the speckles that long pictures collect.",
    lensAf: "The camera focuses for you.", is: v.is === "ON" ? "Steadies your hands by up to three stops. It can't freeze a moving subject." : "It isn't needed on a tripod, and it saves battery.",
    movie: "Turns on video, and lets M mode control the brightness.", size: "Full HD, at the frame rate that suits UK lights and TVs.", sound: "Adjusts itself, which is safest when things change quickly.", fec: "Leave it at 0.", dist: "Used to work out how much will be sharp." }[k] || "";
}

/* The most useful thing to say right now */
function advice() {
  const { r, p, shot, tripod, slowest, dof } = now, fixed = ["av", "tv", "sv"].some(k => S.lock[k] !== undefined), live = S.source !== "eye";
  if (live && S.read?.limit === "dark") return ["Darker than this phone can measure. Take a test picture.", 1];
  if (now.video) { const over = (r.av - p.av + r.off) / 3; if (S.lock.av === undefined && over >= 1.6) return [`Very bright for video. An ND${2 ** Math.round(over)} filter lets you stay at ${fmtAv(p.av)}.`, 1]; }
  if (r.off < 0) return [`Too dark by ${stops(r.off / 3)}. ${fixed ? "Free up a setting you fixed, or add light." : "Add some light."}`, 1];
  if (r.off > 0) return [`Too bright by ${stops(r.off / 3)}. Close the aperture or lower the ISO.`, 1];
  if (r.slow) return [tripod || slowest === p.freeze ? `${fmtTv(r.tv)} may blur movement. You want ${fmtTv(slowest)}, so find more light.` : `${fmtTv(r.tv)} is slow to hold by hand. Lean on something, or use a tripod.`, 1];
  if (live && !S.spot && S.read?.contrast > 1.6 && ["portrait", "group"].includes(shot.id)) return ["Light behind them. Tap a face on the picture to measure that instead.", 1];
  if (S.spot && live && S.wide !== undefined) { const d = S.ev - S.wide; return [Math.abs(d) < 0.3 ? "This spot matches the rest of the picture." : `This spot is ${stops(d)} ${d > 0 ? "brighter" : "darker"} than the whole picture. Tap it again to go back.`, 0]; }
  if (shot.id === "group" && dof.far - dof.near < 1) return [`Only ${(dof.far - dof.near).toFixed(1)} m is sharp front to back. Step back or close the aperture.`, 1];
  return [shot.tips[0], 0];
}

/* ---------------- the second screen: every button and menu */
const guide = startGuide({ S, keep, now: () => now, el, rich, openSheet: k => openSheet(real(k)), onclose: () => draw() });

/* ---------------- drawing the screen */
const CELLS = [["mode", "big s2"], ["tv", "big s4"], ["av", "big"], ["sv", "big"], ["ec", "s5 wide"], ["fec", "s2"], ["wb", "s2"], ["style", ""],
  ["af", ""], ["point", ""], ["metering", ""], ["drive", ""], ["quality", ""], ["mirror", ""], ["lenr", ""]];
const cell = {};
function button(k, cls, into) {
  const b = el("button", { className: `c ${cls}` }), name = el("small", { textContent: SETTINGS[k].short }), val = el("b");
  b.append(name, val); b.onclick = () => openSheet(real(k)); into.append(b); cell[k] = { b, val, cls };
}
for (const [k, c] of CELLS) button(k, c, $("screen"));
const walk = el("button", { id: "walk" }); walk.onclick = () => { const t = todo(); openSheet(t[0] || "mode", true); }; $("screen").append(walk);
for (const [k, c] of [["lensAf", ""], ["is", ""], ["zoom", ""], ["dist", "d"]]) button(k, c, $("lens"));

const AF_XY = { Upper: [20, 3], Left: [3, 13], Centre: [20, 13], Right: [37, 13], Lower: [20, 23] };
const scaleSvg = t => { const x = i => 125 + i * 17; return `<svg class="scale" viewBox="0 0 250 26" aria-hidden="true">${[-6, -3, 0, 3, 6].map(i => `<text x="${x(i)}" y="10" text-anchor="middle">${i ? Math.abs(i / 3) : "0"}</text>`).join("")}<path d="${Array.from({ length: 13 }, (_, i) => `M${x(i - 6)} ${i % 3 ? 15 : 13}v${i % 3 ? 3 : 5}`).join("")}"/><path class="p" d="M${x(t)} 19l5 7h-10z"/></svg>`; };
const pointSvg = v => `<svg class="pts" viewBox="0 0 46 32" aria-hidden="true">${[["Upper"], ["Left"], ["Centre"], ["Right"], ["Lower"], [0, 11.5, 8], [0, 28.5, 8], [0, 11.5, 18], [0, 28.5, 18]].map(([n, x, y]) => { const [a, b] = n ? AF_XY[n] : [x, y]; return `<rect x="${a}" y="${b}" width="6" height="6" class="${n === v || v === "Automatic" ? "on" : ""}"/>`; }).join("")}</svg>`;

let drawn = {};
function put(k, html, state) {
  const sig = html + "|" + state; if (drawn[k] === sig) return; drawn[k] = sig;
  cell[k].val.innerHTML = html; cell[k].b.className = `c ${cell[k].cls} ${state}`;
}
function draw() {
  const { v, skip, focal, dof, dist } = work();
  for (const c of Object.keys(cell)) {
    const k = real(c); if (k !== c || VIDEO_SWAP[c]) cell[c].b.firstChild.textContent = SETTINGS[k].short;
    const mine = k in S.set || S.lock[k] !== undefined || (k === "ec" && S.ec !== null) || (k === "zoom" && S.focal) || (k === "dist" && S.dist);
    const st = [mine ? "mine" : "", skip[k] ? "" : S.done[k] === v[k] ? "ok" : S.done[k] !== undefined ? "todo" : "", (k === "tv" || k === "av") && skip[k] ? "auto" : ""].join(" ");
    let h = v[k];
    if (k === "ec") h = scaleSvg(now.comp);
    if (k === "point") h = v[k] + pointSvg(v[k]);
    if (k === "lensAf") h = `<span class="sw ${v[k] === "MF" ? "r" : ""}"><span class="${v[k] === "AF" ? "on" : ""}">AF</span><i></i><span class="${v[k] === "MF" ? "on" : ""}">MF</span></span>`;
    if (k === "is") h = `<span class="sw ${v[k] === "OFF" ? "r" : ""}"><span class="${v[k] === "ON" ? "on" : ""}">ON</span><i></i><span class="${v[k] === "OFF" ? "on" : ""}">OFF</span></span>`;
    if (k === "zoom") h = `<span class="zoom">${[24, 35, 50, 70, 105].map(f => `<span class="${f === focal ? "on" : ""}">${f}</span>`).join("")}</span>`;
    if (k === "zoom" && ![24, 35, 50, 70, 105].includes(focal)) h = `<span class="zoom">${[24, 35, 50, 70, 105].concat(focal).sort((a, b) => a - b).map(f => `<span class="${f === focal ? "on" : ""}">${f}</span>`).join("")}</span>`;
    if (k === "dist") h = sharp(dof);
    put(c, h, st);
    cell[c].b.setAttribute("aria-label", `${SETTINGS[k].name}: ${k === "dist" ? `${dist} metres, sharp ${sharp(dof)}` : v[k]}. How to change it`);
  }
  cell.dist.b.firstChild.textContent = `${dist} m away, ${sharp(dof).includes("deep") ? "in focus" : "sharp from"}`;
  const left = todo(), fresh = !Object.keys(S.done).length;
  walk.className = left.length ? "" : "done";
  walk.innerHTML = !left.length ? `All set<span>${now.video ? "SET starts filming" : "Take the picture"}</span>` : fresh ? "Set up camera<span>step by step</span>" : `${left.length} to change<span>show me how</span>`;

  for (const b of $("shots").children) press(b, b.dataset.v === S.shot);
  for (const b of $("support").children) press(b, b.dataset.v === S.support);
  $("light").textContent = describe(S.ev);
  $("ev").textContent = (S.source === "eye" ? "judged by eye" : S.spot ? "spot reading" : "measured") + ` \u00B7 EV ${S.ev.toFixed(1)}`;
  press($("hold"), S.held); $("hold").textContent = S.held ? "Held" : "Hold"; $("hold").hidden = S.source === "eye";
  const [text, warn] = advice(), more = now.shot.tips.filter(t => t !== text)[0] || "";
  if ($("sayMain").textContent !== text) $("sayMain").textContent = text; if ($("sayMore").textContent !== more) $("sayMore").textContent = more; $("sayMain").className = warn ? "warn" : "";
  theme(); if (!document.body.classList.contains("guide")) frame(); guide.refresh();
}
/* "2.9 to 3.1 m", or centimetres when it's very thin */
function sharp({ near, far }) {
  if (far === Infinity || far > 200) return `${near.toFixed(1)} m to the horizon`;
  if (far - near < 0.1) return `${Math.max(1, Math.round((far - near) * 100))} cm deep`;
  return `${near.toFixed(near < 10 ? 1 : 0)} to ${far.toFixed(far < 10 ? 1 : 0)} m`;
}
let sun = false;
function theme() {
  if (S.source !== "eye") { if (S.ev > 12.4) sun = true; else if (S.ev < 11.4) sun = false; }
  const t = S.theme === "auto" ? (sun ? "sun" : "dark") : S.theme;
  if (document.documentElement.dataset.theme !== t) { document.documentElement.dataset.theme = t; document.querySelector("meta[name=theme-color]").content = t === "sun" ? "#dfe2da" : "#101213"; }
}

/* ---------------- choosing the kind of picture */
function change(fn) { fn(); S.lock = {}; S.set = {}; S.ec = S.focal = S.dist = null; keep(); draw(); }
for (const s of SHOTS) { const b = el("button", { textContent: s.name }); b.dataset.v = s.id; b.onclick = () => { change(() => { S.shot = s.id; }); b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }; $("shots").append(b); }
for (const b of $("support").children) b.onclick = () => change(() => { S.support = b.dataset.v; });

/* ---------------- the light meter */
const meter = new Meter($("video"));
if (S.lens) meter.lens = S.lens;
meter.onlens = l => { S.lens = l; keep(); };
let smooth = null, lastDraw = 0;
meter.onread = r => {
  if (S.held || $("sheet").open) return;
  const ev = r.ev + S.cal;
  smooth = smooth === null || Math.abs(ev - smooth) > 0.5 ? ev : smooth + (ev - smooth) * 0.3;
  S.read = { ...r, ev, whole: r.whole + S.cal };
  const first = S.source === "eye"; S.source = "phone";
  if (first || Math.abs(smooth - S.ev) > 0.2 || Date.now() - lastDraw > 1000) { if (first || Math.abs(smooth - S.ev) > 0.2) S.ev = clamp(smooth, -5, 19); lastDraw = Date.now(); draw(); }
};
meter.onstate = (kind, detail) => {
  const on = kind === "live" || kind === "photo", bad = kind === "unsupported" || kind === "blocked";
  $("idle").hidden = on;
  $("start").hidden = bad && kind !== "blocked"; $("start").disabled = kind === "starting";
  $("start").textContent = kind === "starting" ? "Starting\u2026" : kind === "blocked" ? "Try again" : "Start the meter";
  $("snap").hidden = kind !== "unsupported"; $("idle").className = bad ? "msg" : "";
  $("idleText").textContent = kind === "blocked" ? "The camera is blocked. Tap the icon beside the web address and allow it." : kind === "unsupported" ? "This browser can't meter live, but a photo works" : "Measure the light with this phone's camera";
  if (!on && !bad && kind !== "starting") { S.source = "eye"; smooth = null; S.read = null; S.spot = null; meter.spot = null; $("spot").hidden = true; S.ev = LIGHTS[S.eye][1]; }
  draw();
};
let wanted = false, lock;
async function awake() { try { if (wanted && !document.hidden) lock = await navigator.wakeLock?.request("screen"); } catch { /* the screen may dim, that's all */ } }
$("start").onclick = async () => {
  wanted = true;
  if (matchMedia("(pointer: coarse)").matches && !document.fullscreenElement && !matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches) document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
  startLevel(); awake(); await meter.start();
};
$("snap").querySelector("input").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  $("idleText").textContent = await meter.photoReading(f) ? "Measured. Take another when the light changes." : "That photo didn't include its exposure details. Take one with the phone's camera app.";
};
for (const [i, [name]] of LIGHTS.entries()) $("eye").append(el("option", { value: i, textContent: name }));
$("eye").value = S.eye;
$("eye").onchange = () => { S.eye = +$("eye").value; S.source = "eye"; S.ev = LIGHTS[S.eye][1]; keep(); draw(); };
$("hold").onclick = () => { S.held = !S.held; meter.paused = S.held; draw(); };
document.addEventListener("visibilitychange", () => {
  if (!wanted) return;
  if (document.hidden) { if (meter.running && !S.held) meter.stop(); } else { awake(); if (!meter.running && meter.kind !== "blocked") meter.start(); }
});

/* Zoom the phone's picture so that it shows what the lens shows, and measure only that part */
function frame() {
  const v = $("video"), vw = v.videoWidth, vh = v.videoHeight, box = $("finder");
  if (!vw) return;
  const long = 34.6 / meter.lens.eq, wide = vw >= vh ? long : long * vw / vh, high = vw >= vh ? long * vh / vw : long;
  let w = (36 / now.focal) / wide, h = (24 / now.focal) / high; const k = Math.max(1, w, h); w /= k; h /= k;
  meter.region = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
  const W = box.clientWidth / w, H = box.clientHeight / h;
  Object.assign(v.style, { width: W + "px", height: H + "px", left: -(1 - w) / 2 * W + "px", top: -(1 - h) / 2 * H + "px" });
}
$("video").addEventListener("resize", () => now && frame()); addEventListener("resize", () => now && frame());
$("finder").addEventListener("click", e => {
  if (!$("idle").hidden || !meter.running) return;
  const b = $("finder").getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
  if (S.spot && Math.hypot(x - S.spot.x, (y - S.spot.y) / 1.5) < 0.09) S.spot = null; else { if (!S.spot) S.wide = S.ev; S.spot = { x: clamp(x, 0.07, 0.93), y: clamp(y, 0.1, 0.9), r: 0.07 }; }
  meter.spot = S.spot; $("spot").hidden = !S.spot; smooth = null;
  if (S.spot) { $("spot").style.left = S.spot.x * 100 + "%"; $("spot").style.top = S.spot.y * 100 + "%"; }
  if (S.held) { S.held = false; meter.paused = false; }
  draw();
});

/* ---------------- a spirit level, which this camera never had */
let tilt = null, levelOn = false;
function startLevel() {
  if (levelOn || !window.DeviceMotionEvent) return; levelOn = true;
  addEventListener("devicemotion", e => {
    const g = e.accelerationIncludingGravity; if (!g || g.x === null) return;
    if (Math.hypot(g.x, g.y) < 4) { $("level").hidden = true; tilt = null; return; }
    let a = Math.atan2(g.x, g.y) * 180 / Math.PI - (screen.orientation?.angle || 0); a = ((a + 540) % 360) - 180;
    const old = tilt; tilt = old === null || Math.abs(a - old) > 20 ? a : old + (a - old) * 0.15;
    const t = tilt - S.level, flat = Math.abs(t) < 0.6;
    $("level").hidden = !$("idle").hidden; $("level").className = flat ? "flat" : "";
    $("level").firstElementChild.style.rotate = `${clamp(-t, -45, 45).toFixed(1)}deg`;
    $("level").lastElementChild.textContent = flat ? "level" : `${Math.abs(t).toFixed(1)}\u00B0`;
  });
}

/* ---------------- how to change one setting */
let walking = false;
function rich(t) { return t.split("*").map((x, i) => i % 2 ? el("em", { textContent: x }) : x); }
function openSheet(k, w = false) { walking = w; sheet(k); if (!$("sheet").open) $("sheet").showModal(); }
function sheet(k) {
  work();
  const { v, skip } = now, d = SETTINGS[k], val = v[k], box = $("sheet"), at = box.querySelector(".body")?.scrollTop, same = box.dataset.k === k;
  let how = d.steps(val, { mode: v.mode, video: now.video }), quick = d.qc && !how.auto && !now.video;
  const useBack = quick && S.route === "back"; if (useBack) how = backScreenSteps(k, val);
  const marks = how.steps.map((s, i) => ({ ...s, n: i + 1 })).filter(s => s.p);
  const shown = k === "tv" ? dialText(val) : k === "av" ? val.slice(2) : val;
  const extra = { mode: v.mode, lensAf: v.lensAf, is: v.is, zoom: now.focal };
  const pic = el("div", { className: "pic" });
  if (how.view === "both") { pic.classList.add("two"); pic.append(drawView("top", marks.filter(m => m.view !== "back"), shown, "", extra), drawView("back", marks.filter(m => m.view === "back"))); }
  else pic.append(drawView(how.view, marks, how.view === "top" ? shown : useBack ? shown : "", useBack ? d.name : "", extra));

  const body = el("div", { className: "body" });
  const route = quick ? el("div", { className: "route" }, ...[["buttons", "Buttons"], ["back", "Back screen"]].map(([r, t]) => { const b = el("button", { textContent: t }); press(b, S.route === r); b.onclick = () => { S.route = r; keep(); sheet(k); }; return b; })) : "";
  body.append(el("ol", { className: "steps" }, ...how.steps.map(s => el("li", {}, el("div", {}, ...rich(s.t))))));
  body.append(el("p", { className: "why" }, el("b", { textContent: k === "dist" ? "" : `Why ${val}? ` }), why(k)));
  if (how.note) body.append(el("p", { className: "note", textContent: how.note }));
  body.append(picker(k));

  const left = todo().filter(x => x !== k), done = el("button", { className: "go", textContent: skip[k] ? "Close" : left.length && walking ? "Done, next" : "Done, it's set" });
  done.onclick = () => {
    if (!skip[k]) S.done[k] = val; keep(); draw();
    if (!walking || skip[k]) return box.close();
    const rest = todo(); if (!rest.length) return finish();
    sheet(rest.find(x => order().indexOf(x) > order().indexOf(k)) || rest[0]);
  };
  const foot = el("div", { className: "foot" }, el("span", { textContent: walking && left.length ? `${left.length} more after this` : "" }));
  if (walking && left.length) { const all = el("button", { className: "plain", textContent: "Already set" }); all.onclick = () => { for (const x of todo()) S.done[x] = now.v[x]; keep(); draw(); finish(); }; all.textContent = "They're all set"; foot.append(all); }
  foot.append(done);
  const x = el("button", { className: "x", textContent: "\u00D7" }); x.setAttribute("aria-label", "Close"); x.onclick = () => box.close();
  box.replaceChildren(pic, el("div", { className: "top" }, el("h2", { id: "shName" }, d.name, el("output", { textContent: val })), route, x), body, foot);
  box.dataset.k = k; if (same && at) body.scrollTop = at;
}
function finish() {
  const { v, shot } = now, box = $("sheet"), b = el("button", { className: "go", textContent: "Back to the meter" }); b.onclick = () => box.close();
  box.dataset.k = "";
  box.replaceChildren(el("div", { className: "end" }, el("h2", { textContent: now.video ? "Press SET to film" : "Take the picture" }), el("output", { textContent: `${v.tv}  \u00B7  ${v.av}  \u00B7  ISO ${v.sv}` }), el("p", { textContent: shot.tips[0] }), b));
}
$("sheet").addEventListener("close", () => { walking = false; draw(); });
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) $("sheet").close(); });

/* Change a value in the app, and let the rest be worked out again around it */
function picker(k) {
  const box = el("div", { className: "pick" }), { r, v } = now, redo = () => { draw(); sheet(k); };
  const step = (label, text, less, more, reset, changed) => {
    const a = el("button", { textContent: "\u2212" }), b = el("button", { textContent: "+" }); a.setAttribute("aria-label", "Less"); b.setAttribute("aria-label", "More"); a.onclick = less; b.onclick = more;
    box.append(el("span", { textContent: label }), a, el("span", { className: "num", textContent: text }), b);
    if (changed) { const c = el("button", { className: "rec", textContent: "Use the suggestion" }); c.onclick = reset; box.append(c); }
  };
  if (["av", "tv", "sv"].includes(k)) {
    const [lo, hi] = { av: [AV_MIN, AV_MAX], tv: [TV_MIN, TV_MAX], sv: [0, SV_MAX] }[k], to = n => { S.lock[k] = clamp(n, lo, hi); redo(); };
    step("Want something else? The others will follow.", v[k], () => to(r[k] - 1), () => to(r[k] + 1), () => { delete S.lock[k]; redo(); }, S.lock[k] !== undefined);
  } else if (k === "ec") step("Darker or brighter", v.ec, () => { S.ec = clamp(now.comp - 1, -6, 6); redo(); }, () => { S.ec = clamp(now.comp + 1, -6, 6); redo(); }, () => { S.ec = null; redo(); }, S.ec !== null);
  else if (k === "dist") { const D = [0.45, 0.5, 0.7, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 15, 20, 30, 50], i = D.reduce((a, x, j) => Math.abs(x - now.dist) < Math.abs(D[a] - now.dist) ? j : a, 0), to = j => { S.dist = D[clamp(j, 0, D.length - 1)]; redo(); };
    step(`Sharp: ${sharp(now.dof)}`, `${now.dist} m`, () => to(i - 1), () => to(i + 1), () => { S.dist = null; redo(); }, S.dist !== null); }
  else {
    const list = k === "zoom" ? [24, 28, 35, 50, 70, 85, 105].map(f => `${f} mm`) : now.video && k === "af" ? OPTIONS.liveAf : OPTIONS[k]; if (!list) return "";
    const set = o => { if (k === "zoom") S.focal = parseInt(o) === now.p.focal ? null : parseInt(o); else { delete S.set[k]; work(); if (now.v[k] !== o) S.set[k] = o; } redo(); };
    box.append(el("span", { textContent: "Want something else?" }), ...list.map(o => { const b = el("button", { textContent: o }); press(b, o === v[k]); b.onclick = () => set(o); return b; }));
  }
  return box;
}

/* ---------------- meter settings: matching it to the camera, level, screen */
const CAL = { av: 18, sv: 6, tv: null };
function prefs() {
  const box = $("prefs"), live = S.source !== "eye", row = (...k) => el("div", { className: "row" }, ...k), btn = (t, fn, on) => { const b = el("button", { className: "plain", textContent: t }); if (on !== undefined) press(b, on); b.onclick = fn; return b; };
  const raw = S.ev - S.cal;
  if (CAL.tv === null) CAL.tv = clamp(Math.round(3 * S.ev) + CAL.sv - CAL.av, TV_MIN, TV_MAX);
  const x = el("button", { className: "x", textContent: "\u00D7" }); x.setAttribute("aria-label", "Close"); x.onclick = () => box.close();
  const cal = live ? [
    el("p", { textContent: `Point both at the same plain, evenly lit wall. On the 5D choose Av, ${fmtAv(CAL.av)}, ISO ${fmtSv(CAL.sv)} and exposure compensation 0, then half-press. Which shutter speed does it show?` }),
    row(btn("\u2212", () => { CAL.tv = clamp(CAL.tv - 1, TV_MIN, TV_MAX); prefs(); }), el("span", { className: "num", textContent: fmtTv(CAL.tv) }), btn("+", () => { CAL.tv = clamp(CAL.tv + 1, TV_MIN, TV_MAX); prefs(); }),
      btn("Match my camera", () => { S.cal = Math.round((evOfDials(CAL.av, CAL.tv, CAL.sv) - raw) * 100) / 100; S.ev = raw + S.cal; smooth = null; keep(); draw(); prefs(); })),
  ] : [el("p", { textContent: "Start the meter first, then come back here. It takes half a minute and makes the readings agree with your 5D." })];
  box.replaceChildren(el("div", { className: "wrap" },
    el("header", {}, el("h2", { textContent: "Meter settings" }), x),
    el("h3", { textContent: "Match it to your camera" }), ...cal,
    S.cal ? row(el("p", { textContent: `Now correcting by ${S.cal > 0 ? "+" : "\u2212"}${stops(S.cal)}.` }), btn("Reset", () => { S.ev = raw; S.cal = 0; CAL.tv = null; smooth = null; keep(); draw(); prefs(); })) : "",
    el("h3", { textContent: "Screen" }), row(...[["auto", "By the light"], ["dark", "Dark"], ["sun", "Bright sun"]].map(([v, t]) => btn(t, () => { S.theme = v; keep(); draw(); prefs(); }, S.theme === v))),
    el("h3", { textContent: "Spirit level" }), el("p", { textContent: "If the phone sits slightly crooked on the camera, level the camera and press this." }),
    row(btn("This is level", () => { if (tilt !== null) { S.level = Math.round(tilt * 10) / 10; keep(); prefs(); } }), S.level ? btn("Reset", () => { S.level = 0; keep(); prefs(); }) : ""),
    el("h3", { textContent: "Start afresh" }), el("p", { textContent: "Forget which settings you've ticked off, for example after someone else has used the camera." }), row(btn("Clear the ticks", () => { S.done = {}; keep(); draw(); box.close(); })),
    el("h3", { textContent: "How it measures" }), el("p", { textContent: "The app changes the phone camera's exposure until the scene comes out mid-grey, then turns that into settings for the 5D. It measures only the part your lens would see. Pictures stay on the phone and nothing is recorded." }),
    el("p", { textContent: `Phone lens: f/${meter.lens.n.toFixed(2)}${meter.lens.known ? ", read from the phone" : ", assumed"}. Expect it to be within about a stop before you match it to your camera, and closer afterwards. This is an estimate, not a tested figure.` }),
    el("p", { textContent: "This is a personal project. It isn't made or approved by Canon." })));
  if (!box.open) box.showModal();
}
$("menu").onclick = () => { CAL.tv = null; prefs(); };

draw();
$("shots").querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
navigator.permissions?.query({ name: "camera" }).then(p => { if (p.state === "granted") { wanted = true; startLevel(); awake(); meter.start(); } }).catch(() => {});
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
export { S, meter };   // for the tests
