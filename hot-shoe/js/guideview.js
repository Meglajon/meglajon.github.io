/* The second screen: what every button and menu item does, and what to set for the chosen kind of picture. */
import { TABS, ITEMS, advise, route, choose } from "./menus.js";
import { PLACES, PARTS } from "./controls.js";
import { drawMap, markMap } from "./diagrams.js";

export function startGuide({ S, keep, now, el, rich, openSheet, onclose }) {
  const $ = id => document.getElementById(id), nav = $("gnav"), pane = $("gpane");
  let page = "best", open = null, map = null, shown = false, sig = "";
  const name = () => now().shot.name.toLowerCase(), noun = () => ({ portrait: "a portrait", group: "a group", landscape: "a landscape", wildlife: "wildlife", action: "action", closeup: "a close-up", night: "night", everyday: "everyday pictures", video: "video" })[now().shot.id];

  const back = el("button", { className: "gback", textContent: "Back to the meter" }); back.onclick = () => show(false);
  const links = {};
  const link = (id, text, tab) => { const b = el("button", {}, tab ? swatch(tab) : "", text); b.onclick = () => go(id); links[id] = b; return b; };
  nav.append(back, link("best", "Best settings"), el("h2", { textContent: "Buttons" }), ...PLACES.map(p => link(p.id, p.name)), el("h2", { textContent: "Menus" }), ...TABS.map(t => link(t.id, t.name, t)));

  function swatch(t) { const s = el("i", { className: "sw-tab" }, ...Array.from({ length: t.dots }, () => el("u"))); s.style.background = t.colour; return s; }
  function go(id, item) { page = id; open = item || null; sig = ""; refresh(); pane.scrollTop = 0; scrollTo(0, 0); links[id].scrollIntoView({ block: "nearest", inline: "center" }); if (item) reveal(item); }
  function reveal(id) { pane.querySelector(`[data-row="${id}"]`)?.scrollIntoView({ block: "nearest" }); }
  function show(on) { shown = on; document.body.classList.toggle("guide", on); sig = ""; refresh(); if (on) { pane.focus({ preventScroll: true }); scrollTo(0, 0); } else onclose(); }
  $("toGuide").onclick = () => show(true);

  /* one line that opens up */
  function row(id, head, value, body, tick) {
    const on = open === id, r = el("div", { className: "r" + (on ? " open" : "") }), b = el("button", { className: "rh" }, ...head, value ? el("span", { className: "rv", textContent: value }) : "");
    r.dataset.row = id; b.setAttribute("aria-expanded", String(on));
    b.onclick = () => { open = on ? null : id; sig = ""; refresh(); if (open) reveal(id); };
    r.append(el("div", { className: "rt" }, b, tick || ""));
    if (on) r.append(el("div", { className: "rb" }, ...body()));
    return r;
  }
  const para = (t, c = "") => t ? el("p", { className: c, textContent: t }) : "";

  /* a few items are also on the meter screen, so ticking one place ticks both */
  const SHARED = { lvfunc: "movie", lvsize: "size", lvsound: "sound", f36: "mirror", f21: "lenr" };
  const mark = i => SHARED[i.id] && (now().video || i.live) ? [SHARED[i.id], now().v[SHARED[i.id]]] : ["m:" + i.id, advise(i, now()).best];
  const isDone = i => { const [k, v] = mark(i); return S.done[k] === v; };

  function menuRow(i, inBest) {
    const a = advise(i, now()), done = isDone(i);
    let tick = "";
    if (inBest) { tick = el("button", { className: "tick" + (done ? " on" : "") }); tick.setAttribute("aria-label", `${i.name}: ${done ? "done" : "mark as done"}`); tick.setAttribute("aria-pressed", String(done)); tick.onclick = () => { const [k, v] = mark(i); if (done) delete S.done[k]; else S.done[k] = v; keep(); sig = ""; refresh(); }; }
    const dim = i.only && i.only !== now().shot.id;
    return row(i.id, [inBest ? swatch(i.tab) : i.n ? el("span", { className: "rn", textContent: i.n }) : "", el("span", { className: "rl", textContent: i.name.replace("Live View/Movie: ", inBest ? "Live View: " : "Live View/Movie: ") })], dim ? "Video only" : a.best, () => [
      para(i.what),
      dim ? "" : el("p", { className: "tip" }, el("b", { textContent: i.use ? `Advice: ${lower(a.best)}. ` : `For ${noun()}: ${a.best}. ` }), a.live ? "It comes from the meter screen, and changes with the light and what you choose there." : a.why || ""),
      a.live ? (() => { const g = el("button", { className: "plain", textContent: "Show me how to set it" }); g.onclick = () => openSheet({ f21: "lenr", f36: "mirror", wbm: "wb", pstyle: "style", quality: "quality" }[i.id]); return g; })() : "",
      i.opts ? el("dl", {}, ...i.opts.flatMap(([o, t]) => [el("dt", { textContent: o }), el("dd", { textContent: t })])) : "",
      el("ol", { className: "steps" }, ...[...route(i), ...(i.how || [])].map(t => el("li", {}, el("div", {}, ...rich(t))))),
    ], tick);
  }
  const lower = t => /^[A-Z][a-z ]/.test(t) && !/^(Canon|Portrait|Auto|C1)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;

  function partRow(p, i, inBest) {
    const n = now(), advice = choose(p.use, n.shot.id, n.tripod), same = advice === p.use.all;
    return row(p.id, [el("span", { className: "rn", textContent: inBest ? "" : i + 1, hidden: !!inBest }), el("span", { className: "rl", textContent: p.name })], inBest ? p.place.name : "", () => [
      para(p.what), para(advice, "tip"), !same ? "" : "",
      inBest ? (() => { const g = el("button", { className: "plain", textContent: "Show me where it is" }); g.onclick = () => go(p.place.id, p.id); return g; })() : ""]);
  }

  function refresh() {
    if (!shown) return;
    const n = now(), next = JSON.stringify([page, open, n.shot.id, n.tripod, n.v.quality, n.v.wb, n.v.style, n.v.mirror, n.v.lenr]);
    if (next === sig) return; sig = next;
    for (const [id, b] of Object.entries(links)) b.setAttribute("aria-current", String(id === page));
    const place = PLACES.find(p => p.id === page), tab = TABS.find(t => t.id === page), top = pane.scrollTop;
    pane.className = place ? "place" : ""; map = null;
    if (page === "best") {
      const mine = ITEMS.filter(i => advise(i, n).special || (i.only === n.shot.id && !advise(i, n).special) || (["f21", "f36"].includes(i.id) && !advise(i, n).best.startsWith("0")));
      const once = ITEMS.filter(i => i.once && !mine.includes(i)), keys = PARTS.filter(p => p.key.includes(n.shot.id));
      const count = l => l.filter(i => !isDone(i)).length;
      const group = (title, text, list, make) => list.length ? [el("h3", { textContent: title }), para(text, "lead"), ...list.map(make)] : [];
      const save = el("button", { className: "plain", textContent: "Save it all to C1, C2 or C3" }); save.onclick = () => go("y3", "user");
      pane.replaceChildren(el("h2", { textContent: `Best settings for ${noun()}${n.tripod ? ", on a tripod" : ""}` }),
        para(mine.length ? `${count(mine) ? `${count(mine)} menu ${count(mine) === 1 ? "setting" : "settings"} to change.` : "All done."} Tap one to see how, and tick it when it's set. The main settings are on the meter screen.` : "The usual menu settings suit this. The main settings are on the meter screen.", "lead"),
        ...mine.map(i => menuRow(i, true)),
        ...group("Buttons to know", "", keys, (p, i) => partRow(p, i, true)),
        ...group("Set once, then forget", `Good for every kind of picture. ${count(once) ? `${count(once)} left.` : "All done."}`, once, i => menuRow(i, true)),
        el("p", { className: "lead end" }, "Got it how you like it? ", save));
    } else if (place) {
      const parts = PARTS.filter(p => p.place === place), pick = id => { open = open === id ? null : id; sig = ""; refresh(); if (open) reveal(id); };
      map = drawMap(place.id, parts.map(p => p.id), pick); markMap(map, open);
      pane.replaceChildren(el("div", { className: "map" }, map), el("div", { className: "list" }, el("p", { className: "lead", textContent: `Tap a number. Advice is for ${noun()}.` }), ...parts.map((p, i) => partRow(p, i))));
      return;
    } else if (tab) {
      pane.replaceChildren(el("h2", {}, swatch(tab), ` ${tab.name}`), para(`The answers on the right are for ${noun()}${n.tripod ? " on a tripod" : ""}.`, "lead"), ...ITEMS.filter(i => i.tab === tab).map(i => menuRow(i)));
    }
    pane.scrollTop = top;
  }
  return { refresh, show, go };
}
