/* Simple line drawings of where the controls are: the top of the camera, the back, and the lens.
   Every control is a <g data-p="name">. show(view, marks) lights some of them up and numbers them. */
const ribs = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<path d="M${x + (w * (i + 0.5)) / n} ${y}v${h}"/>`).join("");
const notches = (cx, cy, r1, r2, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return `<path d="M${cx + r1 * Math.cos(a)} ${cy + r1 * Math.sin(a)}L${cx + r2 * Math.cos(a)} ${cy + r2 * Math.sin(a)}"/>`; }).join("");

const MODES = [["C3", 208], ["C2", 184], ["C1", 160], ["B", 134], ["M", 110], ["Av", 84], ["Tv", 58], ["P", 34], ["CA", 12], ["\u25A1", -12]];

const TOP = {
  box: "0 0 480 262",
  at: { modeDial: [70, 158], shutter: [398, 48], mainDial: [398, 88], metering: [306, 118], afdrive: [340, 118], iso: [374, 118], lamp: [406, 118], topLcd: [357, 178], shoe: [182, 160] },
  svg: `<path class="body" d="M22 142q0-34 30-42l46-8 34-46q6-10 18-10h92q12 0 18 10l26 40 44 2 6-42q4-26 34-28h52q28 2 32 32l10 72v76q0 22-20 28l-84 8q-80 14-126 14t-96-14l-88-8q-28-6-28-30z"/>
   <path class="body" d="M112 0h144v34H112z"/><path class="thin" d="M112 12h144M112 24h144"/>
   <g data-p="shoe"><path d="M150 128h64v64h-64z"/><path d="M160 138h44v44h-44z"/></g><text x="182" y="212" class="cap" text-anchor="middle">phone sits here</text>
   <g data-p="modeDial"><circle cx="70" cy="158" r="44"/><circle cx="70" cy="158" r="24"/>${MODES.map(([m, a]) => { const r = a * Math.PI / 180; return `<text x="${70 + 34 * Math.cos(r)}" y="${158 - 34 * Math.sin(r) + 4}" text-anchor="middle" data-m="${m}">${m}</text>`; }).join("")}<path class="mark" d="M118 158h10"/></g>
   <g data-p="shutter"><circle cx="398" cy="48" r="16"/><circle cx="398" cy="48" r="10"/></g>
   <g data-p="mainDial"><rect x="372" y="78" width="52" height="20" rx="8"/>${ribs(375, 80, 46, 16, 9)}</g>
   ${[["metering", 306, "WB"], ["afdrive", 340, "AF"], ["iso", 374, "ISO"], ["lamp", 406, ""]].map(([p, x, t]) => `<g data-p="${p}"><circle cx="${x}" cy="118" r="9.5"/><text x="${x}" y="142" class="cap" text-anchor="middle">${t}</text></g>`).join("")}
   <g data-p="topLcd"><rect x="288" y="150" width="138" height="56" rx="6"/><text x="357" y="183" text-anchor="middle" class="lcd" data-lcd></text></g>`,
};
const BACK = {
  box: "0 0 440 312",
  at: { style: [38, 168], menu: [38, 134], info: [38, 202], stick: [264, 142], dial: [286, 226], set: [286, 226], power: [246, 284], point: [382, 100], star: [352, 95], afon: [322, 92], liveview: [74, 104], play: [38, 236], bin: [38, 268], screen: [148, 190], finder: [169, 84] },
  svg: `<path class="body" d="M14 128q0-22 16-30l62-20 20-34q6-10 18-10h78q12 0 18 10l16 32 130 4q36 4 42 34v160q0 26-24 28h-352q-24 0-24-26z"/>
   <path class="body" d="M126 14h86v20h-86z"/>
   <g data-p="finder"><rect x="120" y="58" width="98" height="52" rx="12"/><rect x="142" y="70" width="54" height="30" rx="4"/><circle cx="226" cy="66" r="5"/></g>
   <g data-p="modeTop"><path d="M34 88l4-30q22-14 48-8l6 26z"/></g>
   <g data-p="liveview"><circle cx="74" cy="104" r="9"/></g>
   ${[["menu", 134, "MENU"], ["style", 168, "\u2740"], ["info", 202, "INFO"], ["play", 236, "\u25B6"], ["bin", 268, ""]].map(([p, y, t]) => `<g data-p="${p}"><circle cx="38" cy="${y}" r="9"/><text x="38" y="${y - 12}" class="cap" text-anchor="middle">${t}</text></g>`).join("")}
   <g data-p="screen"><rect x="62" y="124" width="172" height="140" rx="8"/><rect x="72" y="134" width="152" height="112" rx="3" class="lcdbox"/><text x="148" y="186" text-anchor="middle" class="lcd" data-lcd></text><text x="148" y="208" text-anchor="middle" class="lcd2" data-lcd2></text></g>
   <g data-p="stick"><circle cx="264" cy="142" r="15"/><circle cx="264" cy="142" r="8"/></g>
   <g data-p="dial"><circle cx="286" cy="226" r="42"/>${notches(286, 226, 36, 41, 40)}</g><g data-p="set"><circle cx="286" cy="226" r="15"/><text x="286" y="230" text-anchor="middle" class="cap">SET</text></g>
   <g data-p="power"><circle cx="246" cy="284" r="11"/><path d="M246 284l11-13" class="lever"/><text x="266" y="279" class="cap">\u221F line</text><text x="268" y="289" class="cap">ON</text><text x="268" y="299" class="cap">OFF</text></g>
   ${[["afon", 322, 92, "AF-ON"], ["star", 352, 95, "\u2731"], ["point", 382, 100, "\u229E"]].map(([p, x, y, t]) => `<g data-p="${p}"><circle cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y - 13}" class="cap" text-anchor="middle">${t}</text></g>`).join("")}`,
};
const LENS = {
  box: "0 0 440 250",
  at: { lensAf: [252, 122], is: [252, 176], zoom: [334, 120], focus: [130, 120], window: [212, 70], filter: [40, 120] },
  svg: `<g data-p="filter"><path d="M34 34q-14 90 0 182l14 8V26z"/></g><path class="body" d="M48 26h30v198H48z"/><path class="ring" d="M78 25h7v200h-7z"/>
   <g data-p="focus"><path d="M92 24h78v202H92z"/>${ribs(92, 30, 78, 190, 16)}<text x="131" y="244" class="cap" text-anchor="middle">Focus ring</text></g>
   <path class="body" d="M176 28h130v194H176z"/>
   <g data-p="window"><path d="M190 44h44v50h-44z"/><text x="212" y="74" class="cap" text-anchor="middle">distance</text></g>
   <g data-p="lensAf"><rect x="196" y="104" width="100" height="38" rx="6"/><text x="246" y="118" class="cap" text-anchor="middle">AF    MF</text><rect x="226" y="123" width="40" height="12" rx="4" class="slot"/><rect x="228" y="125" width="17" height="8" rx="2" class="knob" data-k="lensAf"/></g>
   <g data-p="is"><rect x="196" y="156" width="100" height="42" rx="6"/><text x="246" y="170" class="cap" text-anchor="middle">STABILIZER</text><text x="216" y="188" class="cap" text-anchor="middle">ON</text><text x="279" y="188" class="cap" text-anchor="middle">OFF</text><rect x="228" y="179" width="38" height="12" rx="4" class="slot"/><rect x="230" y="181" width="16" height="8" rx="2" class="knob" data-k="is"/></g>
   <g data-p="zoom"><path d="M312 30h46v190h-46z"/>${ribs(312, 36, 46, 178, 10)}<text x="335" y="244" class="cap" text-anchor="middle">Zoom ring</text></g>
   <path class="body" d="M364 38h30v174h-30z"/>${[[24, 176], [35, 148], [50, 120], [70, 92], [105, 64]].map(([f, y]) => `<text x="379" y="${y}" class="cap" text-anchor="middle" data-f="${f}">${f}</text>`).join("")}<path class="body" d="M400 48h16v154h-16z"/>`,
};
const FRONT = {
  box: "0 0 440 312",
  at: { release: [326, 190], dof: [318, 240], timerLamp: [112, 144], mic: [368, 128], grip: [20, 190], ports1: [408, 176], ports2: [408, 244], battery: [64, 298] },
  svg: `<path class="body" d="M34 104q2-28 34-30l84-4 24-44q6-10 20-10h50q14 0 20 10l24 44 94 6q30 2 32 30v164q0 26-28 28H60q-28-2-28-30z"/><path class="body" d="M178 6h90v14h-90z"/>
   <path class="body" d="M34 104q2-28 34-30h20q12 4 12 30v150q0 30-24 44H60q-28-2-28-30z"/><circle class="body" cx="62" cy="70" r="13"/><path class="body" d="M334 78l6-26h52l6 32z"/>
   <circle class="body" cx="222" cy="188" r="94"/><circle class="body" cx="222" cy="188" r="76"/><path class="rim" d="M222 124a64 64 0 1 0 .1 0z"/><circle class="body" cx="222" cy="188" r="44"/><circle class="body" cx="222" cy="188" r="20"/>
   <g data-p="timerLamp"><circle cx="112" cy="144" r="9"/></g><g data-p="mic"><circle cx="358" cy="128" r="3"/><circle cx="368" cy="128" r="3"/><circle cx="378" cy="128" r="3"/></g>
   <g data-p="release"><path d="M316 170q22 0 22 20t-22 20z"/></g><g data-p="dof"><circle cx="318" cy="240" r="8"/></g>
   <g data-p="grip"><rect x="12" y="138" width="16" height="104" rx="5"/></g><g data-p="ports1"><rect x="400" y="146" width="17" height="60" rx="5"/></g><g data-p="ports2"><rect x="400" y="214" width="17" height="60" rx="5"/></g>
   <g data-p="battery"><rect x="42" y="291" width="46" height="14" rx="4"/></g><text x="222" y="60" class="cap" text-anchor="middle">Seen from the front</text>`,
};
const VIEWS = { top: TOP, back: BACK, lens: LENS, front: FRONT };
export const viewOf = p => Object.keys(VIEWS).find(v => VIEWS[v].at[p]) || "back";

/* marks: [{p: control, n: step number}], text: shown on the drawn screen, extra: {mode, lensAf, is, zoom} */
export function drawView(view, marks, text = "", text2 = "", extra = {}) {
  const V = VIEWS[view], el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  el.setAttribute("viewBox", V.box); el.setAttribute("class", "cam"); el.setAttribute("role", "img");
  el.setAttribute("aria-label", { top: "The top of the camera", back: "The back of the camera", lens: "The left side of the lens", front: "The front of the camera" }[view]);
  el.innerHTML = V.svg;
  const lcd = el.querySelector("[data-lcd]"), lcd2 = el.querySelector("[data-lcd2]");
  if (lcd) lcd.textContent = text; if (lcd2) lcd2.textContent = text2;
  if (extra.mode) el.querySelector(`[data-m="${extra.mode}"]`)?.classList.add("on");
  if (extra.zoom) el.querySelectorAll("[data-f]").forEach(t => t.classList.toggle("on", +t.dataset.f === extra.zoom));
  if (extra.lensAf === "MF") el.querySelector('[data-k="lensAf"]')?.setAttribute("x", 247);
  if (extra.is === "OFF") el.querySelector('[data-k="is"]')?.setAttribute("x", 248);
  for (const m of marks) {
    const g = el.querySelector(`[data-p="${m.p}"]`), at = V.at[m.p];
    if (!g || !at) continue;
    g.classList.add("hot");
    const b = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const [dx, dy] = { mainDial: [36, 0], dial: [44, -30], modeDial: [-40, -44], zoom: [-36, -80], lensAf: [58, -16], is: [58, 12], stick: [22, -14], power: [-26, 4], set: [0, 0], menu: [-24, 4], style: [-24, 4], info: [-24, 4], iso: [-14, -22], afdrive: [-14, -22], metering: [-14, -22], point: [20, -16], shutter: [-26, -4] }[m.p] || [-18, -16];
    b.setAttribute("class", "badge"); b.setAttribute("transform", `translate(${at[0] + dx} ${at[1] + dy})`);
    b.innerHTML = `<circle r="13"/><text y="5" text-anchor="middle">${m.n}</text>`;
    el.append(b);
  }
  return el;
}

/* The same drawing with every control numbered, for the guide. onpick(id) runs when one is tapped. */
export function drawMap(view, ids, onpick) {
  const el = drawView(view, []), V = VIEWS[view], move = { dial: [30, -28], power: [-16, 6], lensAf: [44, 14], is: [44, -16], window: [22, -26], shoe: [-32, -32], topLcd: [58, 0] };
  ids.forEach((id, i) => {
    const g = el.querySelector(`[data-p="${id}"]`), at = V.at[id], [dx, dy] = move[id] || [0, 0], b = document.createElementNS("http://www.w3.org/2000/svg", "g");
    b.setAttribute("class", "num"); b.dataset.n = id; b.setAttribute("transform", `translate(${at[0] + dx} ${at[1] + dy})`);
    b.innerHTML = `<circle r="24" class="touch"/><circle r="11.5"/><text y="5" text-anchor="middle">${i + 1}</text>`;
    for (const x of [g, b]) x?.addEventListener("click", () => onpick(id));
    el.append(b);
  });
  return el;
}
export function markMap(el, id) {
  for (const g of el.querySelectorAll("[data-p]")) g.classList.toggle("hot", g.dataset.p === id);
  for (const g of el.querySelectorAll(".num")) g.classList.toggle("sel", g.dataset.n === id);
}
