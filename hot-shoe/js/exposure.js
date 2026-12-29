/* The exposure sums. No page or camera code in here, so it can be tested on its own.
   Everything is counted in thirds of a stop, the same steps the camera's dials use:
     av = 3 x log2(N x N)     f/4 is 12, f/8 is 18
     tv = 3 x log2(1 / time)  1 second is 0, 1/125 is 21
     sv = 3 x log2(ISO / 100) ISO 100 is 0, ISO 800 is 9
   and a correct exposure is  av + tv = 3 x EV + sv  (EV at ISO 100). */

export const AV_MIN = 12, AV_MAX = 27;      // f/4 to f/22, the 24-105mm f/4L
export const TV_MIN = -15, TV_MAX = 39;     // 30 seconds to 1/8000
export const SV_MAX = 18;                   // ISO 6400, the top of the normal range

const F = ["4", "4.5", "5", "5.6", "6.3", "7.1", "8", "9", "10", "11", "13", "14", "16", "18", "20", "22"];
const T = ["30s", "25s", "20s", "15s", "13s", "10s", "8s", "6s", "5s", "4s", "3.2s", "2.5s", "2s", "1.6s", "1.3s", "1s",
  "0.8s", "0.6s", "0.5s", "0.4s", "0.3s", "1/4", "1/5", "1/6", "1/8", "1/10", "1/13", "1/15", "1/20", "1/25", "1/30",
  "1/40", "1/50", "1/60", "1/80", "1/100", "1/125", "1/160", "1/200", "1/250", "1/320", "1/400", "1/500", "1/640",
  "1/800", "1/1000", "1/1250", "1/1600", "1/2000", "1/2500", "1/3200", "1/4000", "1/5000", "1/6400", "1/8000"];
const S = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400];

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const fmtAv = av => "f/" + F[clamp(av, AV_MIN, AV_MAX) - AV_MIN];
export const fmtTv = tv => T[clamp(tv, TV_MIN, TV_MAX) - TV_MIN];
export const fmtSv = sv => String(S[clamp(sv, 0, SV_MAX)]);
export const fNumber = av => 2 ** (av / 6);
export const seconds = tv => 2 ** (-tv / 3);

/* EV (at ISO 100) from a real exposure */
export const evOf = (n, secs, iso) => Math.log2((n * n) / secs) - Math.log2(iso / 100);
/* EV that a set of dial positions is right for */
export const evOfDials = (av, tv, sv) => (av + tv - sv) / 3;

/* Slowest shutter that hands can hold. 1/focal length is the old rule. Canon rates the
   24-105's stabiliser at three stops; this only counts on two, and never goes below 1/30. */
export function shakeLimit(focal, stabiliser) {
  const rule = Math.ceil(3 * Math.log2(focal) - 0.5);
  return Math.max(15, stabiliser ? rule - 6 : rule);
}

/* Pick aperture, shutter and ISO.
   p: { av, avMin, soft, hard, slowest, openFirst }   what this kind of picture needs
   lock: { av, tv, sv }                               anything the photographer has fixed
   comp: exposure compensation in thirds, + is brighter */
export function solve({ ev, comp = 0, p, slowest, lock = {} }) {
  const e = Math.round(3 * ev) - comp;
  const has = k => lock[k] !== undefined && lock[k] !== null;
  let av = has("av") ? lock.av : p.av;
  let sv = has("sv") ? lock.sv : 0;
  let tv;

  if (has("tv")) {
    tv = lock.tv;
    if (!has("sv")) sv = av + tv - e;
    if (!has("av")) {
      if (has("sv")) av = e + sv - tv;
      else if (sv < 0) av -= sv;                                   // too bright: close down
      else if (sv > p.soft) av -= Math.min(sv - p.soft, av - Math.min(av, p.avMin)); // too dark: open up
      av = clamp(av, AV_MIN, AV_MAX);
      if (!has("sv")) sv = av + tv - e;
    }
    sv = clamp(sv, 0, SV_MAX);
  } else {
    const time = () => e + sv - av;
    const raiseIso = top => { while (!has("sv") && time() < slowest && sv < top) sv = Math.min(top, sv + 3); };
    const openUp = () => { if (!has("av")) while (time() < slowest && av > p.avMin) av--; };
    if (p.openFirst) openUp();
    raiseIso(p.soft);
    openUp();
    raiseIso(p.hard);
    if (!has("av")) while (time() > TV_MAX && av < AV_MAX) av++;
    tv = clamp(time(), TV_MIN, TV_MAX);
  }
  /* how far off the result is, in thirds: + is too bright, - is too dark */
  const off = e + sv - av - tv;
  return { av, tv, sv, off, slow: tv < slowest ? slowest - tv : 0 };
}

/* Depth of field for a full-frame sensor (0.03 mm circle of confusion). Distances in metres. */
export function depthOfField(focal, n, dist) {
  const f = focal / 1000, c = 0.00003;
  const H = (f * f) / (n * c) + f;
  const near = (dist * (H - f)) / (H + dist - 2 * f);
  const far = dist >= H ? Infinity : (dist * (H - f)) / (H - dist);
  return { near, far, hyperfocal: H };
}

const LIGHT = [[15.5, "Dazzling light"], [14.5, "Bright sun"], [13.5, "Hazy sun"], [12.5, "Bright cloud"], [11.3, "Overcast"],
  [9.5, "Shade or dull day"], [7.5, "Bright indoors or dusk"], [5.5, "Well-lit room"], [3.5, "Home lighting"], [1, "Dim room or street"]];
export const describe = ev => (LIGHT.find(([v]) => ev >= v) || [0, "Night"])[1];
