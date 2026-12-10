"use strict";
/* Final demo: flood-aware slime mould (flood-gp) vs earlier planners. Data: DEMO_DATA (final/data.json). */
const D = DEMO_DATA;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString("en-US");
const pct = (n, d = 1) => n.toFixed(d) + "%";
const LETTER = i => String.fromCharCode(65 + i);
const SVGNS = "http://www.w3.org/2000/svg";
const OPP = ["dry", "flood", "flood-revised", "conventional"];
const P = {
  "flood-gp": {name: "Flood-aware grow & prune", short: "Ours", role: "our final model", desc: "Our final model: practises floods, overgrows, then prunes"},
  "dry": {name: "2012 slime mould", short: "2012", role: "the paper we improve on", desc: "Houbraken et al. 2012 adapted to streets; never sees a flood"},
  "flood": {name: "Flood-aware v1", short: "v1", role: "our first try", desc: "Our first try: practises floods, 2012-style road choice"},
  "flood-revised": {name: "Flood-aware v2", short: "v2", role: "our second try", desc: "Our second try: prefers roads with instant practice gain"},
  "conventional": {name: "Conventional greedy", short: "Greedy", role: "not biological", desc: "Not biological: most practice deliveries per metre"},
};
const SHAPE = {dry: "circle", flood: "square", "flood-revised": "diamond", conventional: "triangle", "flood-gp": "ours"};
const CITY_ORDER = ["velachery", "jayanagar"];
const NAME = {velachery: "Velachery", jayanagar: "Jayanagar"};

const state = {city: "jayanagar", growT: 0, growPlaying: false, growSpeed: 1,
  pruneCap: 1, pruneStep: 0, pruneCompare: false,
  testCap: 1, opponent: "dry", filter: "ours", floodPos: 0, shelter: null, role: "fresh-test"};
const city = () => D.cities[state.city];

/* ---------- geometry & routing ---------- */
function pathD(flat, close = false) {
  let s = "M" + flat[0] + "," + (-flat[1]);
  for (let i = 2; i < flat.length; i += 2) s += "L" + flat[i] + "," + (-flat[i + 1]);
  return close ? s + "Z" : s;
}
function prep(c) {
  if (c._p) return c._p;
  const adj = c.nodes.map(() => []);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const mid = [];
  c.roads.forEach((r, i) => {
    adj[r[0]].push([r[1], i]); adj[r[1]].push([r[0], i]);
    const f = r[3];
    for (let k = 0; k < f.length; k += 2) {
      x0 = Math.min(x0, f[k]); x1 = Math.max(x1, f[k]); y0 = Math.min(y0, -f[k + 1]); y1 = Math.max(y1, -f[k + 1]);
    }
    const m = Math.floor(f.length / 4) * 2;
    mid.push(f.length === 4 ? [(f[0] + f[2]) / 2, -(f[1] + f[3]) / 2] : [f[m], -f[m + 1]]);
  });
  const bg = c.background;
  c._p = {
    adj, mid, d: c.roads.map(r => pathD(r[3])),
    box: {x: x0 - 60, y: y0 - 60, w: x1 - x0 + 120, h: y1 - y0 + 120},
    streets: bg.streets.map(f => pathD(f)).join(""), major: bg.major.map(f => pathD(f)).join(""),
    water: bg.water.map(f => pathD(f, true)).join(""),
  };
  return c._p;
}
function planRoads(c, key) { return c.base.concat(c.plans[key].extra); }
function shortest(c, allowed) {
  const p = prep(c), n = c.nodes.length;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  dist[c.depot] = 0;
  const heap = [[0, c.depot]];
  const push = item => { heap.push(item); let i = heap.length - 1;
    while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top; };
  while (heap.length) {
    const [d, u] = pop();
    if (done[u]) continue; done[u] = 1;
    for (const [v, e] of p.adj[u]) {
      if (!allowed[e]) continue;
      const nd = d + c.roads[e][2];
      if (nd < dist[v]) { dist[v] = nd; prev[v] = e; push([nd, v]); }
    }
  }
  return {dist, prev};
}
function trace(c, res, node) {
  if (!isFinite(res.dist[node])) return null;
  const out = [];
  while (node !== c.depot) { const e = res.prev[node]; out.push(e); const r = c.roads[e]; node = r[0] === node ? r[1] : r[0]; }
  return out.reverse();
}
function allowedMask(c, roads, closed) {
  const a = new Uint8Array(c.roads.length);
  for (const r of roads) a[r] = 1;
  for (const r of closed) a[r] = 0;
  return a;
}
const lengthOf = (c, ids) => ids.reduce((s, e) => s + c.roads[e][2], 0);

/* ---------- SVG map view ---------- */
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
class MapView {
  constructor(host) {
    this.host = host; host.innerHTML = "";
    this.svg = el("svg", {"aria-label": "Street map", role: "img"}, host);
    this.root = el("g", {}, this.svg);
    this.g = {};
    for (const name of ["water", "streets", "major", "net", "under", "plan", "top", "flood", "closed", "route", "marks"])
      this.g[name] = el("g", {}, this.root);
    this.scale = document.createElement("div"); this.scale.className = "scalebar"; host.appendChild(this.scale);
    const zb = document.createElement("div"); zb.className = "zoombtns";
    zb.innerHTML = '<button aria-label="Zoom in">+</button><button aria-label="Zoom out">&minus;</button><button aria-label="Fit map">&#8634;</button>';
    host.appendChild(zb);
    const [zi, zo, zf] = zb.querySelectorAll("button");
    zi.onclick = () => this.zoomBy(0.7); zo.onclick = () => this.zoomBy(1 / 0.7); zf.onclick = () => this.fit();
    this.partners = []; this.onView = null; this.view = null;
    this.bindPointer();
    new ResizeObserver(() => this.apply()).observe(host);
  }
  setCity(c) {
    if (this.c === c) return;
    this.c = c; const p = prep(c);
    for (const k of ["water", "streets", "major", "net"]) this.g[k].innerHTML = "";
    el("path", {d: p.water, class: "m-water"}, this.g.water);
    el("path", {d: p.streets, class: "m-street", "vector-effect": "non-scaling-stroke"}, this.g.streets);
    el("path", {d: p.major, class: "m-major", "vector-effect": "non-scaling-stroke"}, this.g.major);
    el("path", {d: p.d.join(""), class: "m-net", "vector-effect": "non-scaling-stroke"}, this.g.net);
    this.fit(true);
  }
  roads(layer, ids, cls, extra = {}) {
    const g = this.g[layer]; g.innerHTML = "";
    if (!ids || !ids.length) return null;
    const p = prep(this.c);
    return el("path", {d: ids.map(i => p.d[i]).join(""), class: cls, "vector-effect": "non-scaling-stroke", ...extra}, g);
  }
  addRoads(layer, ids, cls, extra = {}) {
    const p = prep(this.c);
    return el("path", {d: ids.map(i => p.d[i]).join(""), class: cls, "vector-effect": "non-scaling-stroke", ...extra}, this.g[layer]);
  }
  clear(...layers) { for (const l of layers) this.g[l].innerHTML = ""; }
  pxScale() {
    const w = this.host.clientWidth || 600, h = this.host.clientHeight || 400;
    return Math.max(this.view.w / w, this.view.h / h);
  }
  fit(silent) { const b = prep(this.c).box; this.setView({...b}, !silent); }
  focus(box) {
    const pad = 1.6, cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const w = Math.max(box.w * pad, 700), h = Math.max(box.h * pad, 500);
    this.setView({x: cx - w / 2, y: cy - h / 2, w, h}, true);
  }
  setView(v, propagate = true) {
    this.view = v; this.apply();
    if (propagate) for (const m of this.partners) { m.view = {...v}; m.apply(); }
  }
  apply() {
    if (!this.view) return;
    const v = this.view;
    this.svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
    const s = this.pxScale();
    const nice = [25, 50, 100, 200, 250, 500, 1000].find(m => m / s >= 70) || 1000;
    this.scale.innerHTML = `${nice >= 1000 ? nice / 1000 + " km" : nice + " m"}<i style="width:${nice / s}px"></i>`;
    if (this.onView) this.onView(s);
  }
  zoomBy(f, cx, cy) {
    const v = this.view, full = prep(this.c).box;
    const nw = Math.min(Math.max(v.w * f, 150), full.w * 1.6), k = nw / v.w;
    if (cx === undefined) { cx = v.x + v.w / 2; cy = v.y + v.h / 2; }
    this.setView({x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k, w: v.w * k, h: v.h * k});
  }
  toMap(px, py) {
    const r = this.svg.getBoundingClientRect(), s = this.pxScale(), v = this.view;
    const ox = (r.width - v.w / s) / 2, oy = (r.height - v.h / s) / 2;
    return [v.x + (px - r.left - ox) * s, v.y + (py - r.top - oy) * s];
  }
  bindPointer() {
    let drag = null;
    this.svg.addEventListener("wheel", e => {
      e.preventDefault(); const [mx, my] = this.toMap(e.clientX, e.clientY);
      this.zoomBy(e.deltaY > 0 ? 1.15 : 1 / 1.15, mx, my);
    }, {passive: false});
    this.svg.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      drag = {x: e.clientX, y: e.clientY, v: {...this.view}, moved: false};
      this.svg.setPointerCapture(e.pointerId);
    });
    this.svg.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; this.svg.classList.add("dragging"); }
      if (!drag.moved) return;
      const s = this.pxScale();
      this.setView({...drag.v, x: drag.v.x - dx * s, y: drag.v.y - dy * s});
    });
    const end = () => { drag = null; this.svg.classList.remove("dragging"); };
    this.svg.addEventListener("pointerup", end); this.svg.addEventListener("pointercancel", end);
  }
  /* constant-pixel markers */
  markers(opts = {}) {
    const g = this.g.marks; g.innerHTML = "";
    const c = this.c, s = this.pxScale(), n = c.nodes;
    for (const [x, y, size] of opts.crosses || []) {
      const k = size * s;
      el("path", {d: `M${x - k},${y - k}L${x + k},${y + k}M${x - k},${y + k}L${x + k},${y - k}`, class: "m-x", "vector-effect": "non-scaling-stroke"}, g);
    }
    c.shelters.forEach((node, i) => {
      const [x, y] = n[node], r = 10 * s;
      const cls = "m-shelter" + (opts.selected === i ? " sel" : "") + (opts.miss && opts.miss.has(i) ? " miss" : "");
      const grp = el("g", {"data-shelter": i, style: opts.onShelter ? "cursor:pointer" : ""}, g);
      el("circle", {cx: x, cy: -y, r, class: cls, "vector-effect": "non-scaling-stroke"}, grp);
      const t = el("text", {x, y: -y, class: "m-label", "font-size": 11 * s}, grp); t.textContent = LETTER(i);
      if (opts.onShelter) grp.addEventListener("click", ev => { ev.stopPropagation(); opts.onShelter(i); });
    });
    const [dx, dy] = n[c.depot], k = 9 * s;
    el("rect", {x: dx - k, y: -dy - k, width: 2 * k, height: 2 * k, rx: 2 * s, class: "m-depot", "vector-effect": "non-scaling-stroke"}, g);
    const t = el("text", {x: dx, y: -dy - 19 * s, class: "m-tag", "font-size": 12 * s, "text-anchor": "middle", "stroke-width": 4 * s}, g);
    t.textContent = "Depot";
  }
  flood(f, cls = "m-flood") {
    this.g.flood.innerHTML = "";
    if (f) el("circle", {cx: f.c[0], cy: -f.c[1], r: f.r, class: cls, "vector-effect": "non-scaling-stroke"}, this.g.flood);
  }
}

/* ---------- small UI helpers ---------- */
function seg(host, items, current, onPick) {
  host.innerHTML = "";
  for (const [value, label] of items) {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(value === current));
    b.innerHTML = label; b.onclick = () => onPick(value);
    host.appendChild(b);
  }
}
const legendItem = (cls, color, label) => `<span><i class="sw ${cls}" style="border-color:${color};background:${cls.includes("dot") ? color : "transparent"}"></i>${label}</span>`;
const tip = $("tip");
function showTip(e, html) { tip.innerHTML = html; tip.hidden = false; tip.style.left = (e.clientX + 14) + "px"; tip.style.top = (e.clientY + 14) + "px"; }
function hideTip() { tip.hidden = true; }

/* ---------- city switch & hero ---------- */
function renderCitySwitch() {
  seg($("citySwitch"), CITY_ORDER.map(k => [k, NAME[k]]), state.city, k => { state.city = k; renderAll(); });
}
function totals(c, role, opp) {
  const rows = c.results[role].headToHead[opp];
  const t = {win: 0, tie: 0, loss: 0, delta: 0};
  for (const r of rows) { t.win += r.win; t.tie += r.tie; t.loss += r.loss; t.delta += r.delta / rows.length; }
  return t;
}
function renderHero() {
  const c = city(), r = c.results["fresh-test"];
  const vsDry = totals(c, "fresh-test", "dry"), vsV1 = totals(c, "fresh-test", "flood");
  const both = {win: 0, tie: 0, loss: 0};
  for (const k of CITY_ORDER) { const t = totals(D.cities[k], "fresh-test", "dry"); both.win += t.win; both.tie += t.tie; both.loss += t.loss; }
  const mid = 1, dryMiss = 100 - r.rates.dry[mid], gpMiss = 100 - r.rates["flood-gp"][mid];
  const wtl = t => `<span class="w">${t.win}</span> <small>wins</small> · <span class="t">${t.tie}</span> <small>ties</small> · <span class="l">${t.loss}</span> <small>losses</small>`;
  $("heroTiles").innerHTML = `
    <div class="tile main"><div class="k">${NAME[state.city]}: ours vs the 2012 slime mould, on ${r.floods} floods neither had seen</div>
      <div class="v">${wtl(vsDry)}</div><div class="s">45 paired runs (5 seeds × 3 flood splits × 3 budgets) · on average <b>+${vsDry.delta.toFixed(1)}</b> deliveries per run</div></div>
    <div class="tile"><div class="k">Missed deliveries at the ${fmt(r.caps[mid])} m budget</div>
      <div class="v">${pct(dryMiss)} <small>&rarr;</small> <span style="color:var(--mould-hi)">${pct(gpMiss)}</span></div>
      <div class="s">2012 method &rarr; ours: ${Math.round(100 * (1 - gpMiss / dryMiss))}% fewer avoidable misses</div></div>
    <div class="tile"><div class="k">Plain flood practice was not enough</div>
      <div class="v">${wtl(vsV1)}</div><div class="s">Ours vs our first flood-aware try (v1), which still lost to the 2012 method in Jayanagar</div></div>
    <div class="tile"><div class="k">Both cities combined, vs the 2012 method</div>
      <div class="v">${wtl(both)}</div><div class="s">90 paired runs on 576 unseen floods</div></div>`;
}

/* ---------- 1. Grow ---------- */
let growMap, growTubes = [], growHalos = [], growRaf = null, growLast = 0, growCity = null, growMax = 1;
function setupGrow() {
  const c = city();
  if (growCity === c) return;
  growCity = c;
  growMap.setCity(c);
  growMap.clear("under", "plan", "top", "route", "closed");
  const p = prep(c);
  growHalos = c.roads.map((_, i) => el("path", {d: p.d[i], class: "m-tube", opacity: 0.1, "vector-effect": "non-scaling-stroke"}, growMap.g.under));
  growTubes = c.roads.map((_, i) => el("path", {d: p.d[i], class: "m-tube", "vector-effect": "non-scaling-stroke"}, growMap.g.plan));
  const last = c.growth.frames[c.growth.frames.length - 1].s;
  growMax = [...last].sort((a, b) => a - b)[Math.floor(last.length * 0.985)];
  growMap.onView = () => growMap.markers();
  growMap.apply();
  drawGrow();
}
function drawGrow() {
  const c = city(), fr = c.growth.frames, n = fr.length - 1;
  const t = Math.min(state.growT, n), i = Math.min(Math.floor(t), n - 1), a = t - i;
  const A = fr[i].s, B = fr[i + 1].s;
  for (let e = 0; e < A.length; e++) {
    const v = Math.min(1, ((A[e] * (1 - a) + B[e] * a)) / growMax);
    const q = Math.sqrt(v);
    growTubes[e].style.strokeWidth = (0.35 + 5.2 * q).toFixed(2);
    growTubes[e].style.opacity = (0.12 + 0.88 * q).toFixed(2);
    growHalos[e].style.strokeWidth = (2 + 14 * q * q).toFixed(1);
  }
  const f = fr[Math.round(t)];
  const fl = f.flood >= 0 ? c.growth.practiceFloods[f.flood] : null;
  growMap.flood(fl, "m-flood practice");
  $("growRound").textContent = fmt(f.round);
  $("growState").innerHTML = f.round === 0 ? "Every tube starts equal: a dense, undecided mesh"
    : fl ? `Practice flood #${f.flood + 1} (${fl.r} m) is closing roads · flow sent to Shelter ${LETTER(f.shelter)}`
    : `Dry round · flow sent to Shelter ${LETTER(f.shelter)}`;
  $("growScrub").value = Math.round(1000 * t / n);
}
function growLoop(ts) {
  const n = city().growth.frames.length - 1;
  if (!growLast) growLast = ts;
  state.growT += (ts - growLast) / 1000 * 2.4 * state.growSpeed;
  growLast = ts;
  if (state.growT >= n) { state.growT = n; setGrowPlaying(false); }
  drawGrow();
  if (state.growPlaying) growRaf = requestAnimationFrame(growLoop);
}
function setGrowPlaying(on) {
  state.growPlaying = on;
  $("growPlay").innerHTML = on ? "&#10074;&#10074; Pause" : "&#9654; Play";
  cancelAnimationFrame(growRaf); growLast = 0;
  if (on) {
    if (state.growT >= city().growth.frames.length - 1) state.growT = 0;
    growRaf = requestAnimationFrame(growLoop);
  }
}
function bindGrow() {
  $("growPlay").onclick = () => setGrowPlaying(!state.growPlaying);
  $("growScrub").oninput = e => { setGrowPlaying(false); state.growT = e.target.value / 1000 * (city().growth.frames.length - 1); drawGrow(); };
  const speeds = () => seg($("growSpeed"), [[0.5, "½×"], [1, "1×"], [2, "2×"]], state.growSpeed, v => { state.growSpeed = v; speeds(); });
  speeds();
  $("growLegend").innerHTML = legendItem("", "var(--mould-hi)", "Slime-mould tube (thicker = more flow)") +
    legendItem("dash", "#4b9cf0", "Practice flood") + legendItem("dot", "#fff", "Depot") + legendItem("ring", "#d5dce4", "Shelter A–H");
}

/* ---------- 2. Overgrow & prune ---------- */
let pruneMap, pruneTimers = [];
const PRUNE_STEPS = ["Normal routes", "Overgrow past the budget", "Prune dead tubes", "Trim to the budget", "Refill: final plan"];
function pruneData() { const c = city(); return c.prune[state.pruneCap]; }
function renderPruneControls() {
  const c = city();
  seg($("pruneCap"), c.caps.map((cap, i) => [i, `${fmt(cap)} m`]), state.pruneCap, i => { state.pruneCap = i; state.pruneStep = 0; renderPrune(); renderPruneControls(); });
  $("pruneSteps").innerHTML = "";
  PRUNE_STEPS.forEach((label, i) => {
    const b = document.createElement("button");
    b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(i === state.pruneStep));
    if (i < state.pruneStep) b.className = "done";
    b.innerHTML = `<i>${i + 1}</i>${label}`;
    b.onclick = () => { state.pruneStep = i; renderPruneControls(); renderPrune(); };
    $("pruneSteps").appendChild(b);
  });
  $("prunePrev").disabled = state.pruneStep === 0;
  $("pruneNext").disabled = state.pruneStep === PRUNE_STEPS.length - 1;
}
function renderPrune() {
  pruneTimers.forEach(clearTimeout); pruneTimers = [];
  const c = city(), pd = pruneData(), cap = pd.cap, step = state.pruneStep;
  pruneMap.setCity(c);
  pruneMap.clear("under", "plan", "top", "flood", "closed", "route");
  const flatLen = list => list.reduce((s, b) => s + lengthOf(c, b), 0);
  const ids = list => list.flat();
  const prunedAll = pd.pruned.concat(pd.repruned);
  const removed = new Set(ids(pd.pruned));
  const afterPrune = pd.overgrown.filter(b => !removed.has(b[0]));
  const removed2 = new Set(ids(prunedAll.concat(pd.trimmed)));
  const kept = pd.overgrown.filter(b => !removed2.has(b[0]));
  const baseM = c.baseM;
  let current, text;
  pruneMap.roads("under", c.base, "m-base");
  if (state.pruneCompare) {
    pruneMap.roads("top", c.plans[`dry@${cap}`].extra, "m-overlay");
  }
  if (step === 0) {
    current = baseM;
    text = `The <b>shortest dry routes</b> from the depot to all eight shelters (${fmt(baseM)} m) are always kept. The budget of <b>${fmt(cap)} m</b> leaves ${fmt(cap - baseM)} m for backup roads.`;
  } else if (step === 1) {
    current = pd.overgrownM;
    const g = pruneMap.g.plan;
    pd.overgrown.forEach((b, i) => pruneTimers.push(setTimeout(() => {
      const path = pruneMap.addRoads("plan", b, "m-plan");
      path.animate([{opacity: 0}, {opacity: 1}], {duration: 350});
    }, 70 * i)));
    void g;
    text = `Like the real organism exploring, the mould adds its <b>strongest tubes first</b>, ${pd.overgrown.length} bypasses in all, and keeps going <b>${fmt(D.overgrowM)} m past the budget</b> (to ${fmt(pd.overgrownM)} m). Long outer detours built from several pieces can now be finished instead of being cut off halfway.`;
  } else if (step === 2) {
    pruneMap.roads("plan", ids(afterPrune), "m-plan");
    const dead = pruneMap.roads("top", ids(pd.pruned), "m-dead");
    if (dead) pruneTimers.push(setTimeout(() => { dead.style.opacity = 0.18; }, 1400));
    const m = flatLen(pd.pruned);
    current = pd.overgrownM - m;
    text = `<b>${pd.pruned.length} tubes (${fmt(m)} m)</b> never got a single truck through in any of the 96 practice floods, so the mould withdraws them. Mostly these are loops beside the normal routes that flood together with them. Nothing that helped is lost.`;
  } else if (step === 3) {
    pruneMap.roads("plan", ids(kept), "m-plan");
    const cut = pd.trimmed.concat(pd.repruned);
    const dead = pruneMap.roads("top", ids(cut), "m-dead");
    if (dead) pruneTimers.push(setTimeout(() => { dead.style.opacity = 0.18; }, 1400));
    current = baseM + flatLen(kept);
    text = cut.length
      ? `Still over budget, so the mould gives up the tube(s) that <b>lose the fewest practice deliveries per metre</b>: ${pd.trimmed.length} trimmed${pd.repruned.length ? `, plus ${pd.repruned.length} piece(s) left useless by that cut` : ""} (${fmt(flatLen(cut))} m).`
      : `After pruning the plan already fits the budget (${fmt(current)} m of ${fmt(cap)} m), so nothing needs trimming.`;
  } else {
    pruneMap.roads("plan", ids(kept), "m-plan");
    if (pd.refill.length) {
      const p = pruneMap.addRoads("plan", ids(pd.refill), "m-plan-hi");
      p.animate([{opacity: 0}, {opacity: 1}], {duration: 600});
    }
    current = pd.finalM;
    const dryUsed = c.plans[`dry@${cap}`].used;
    text = `Spare metres are refilled with useful short tubes${pd.refill.length ? ` (${pd.refill.length} added, ${fmt(flatLen(pd.refill))} m)` : ""}. <b>Final plan: ${fmt(pd.finalM)} m</b> of ${fmt(cap)} m (2012 method: ${fmt(dryUsed)} m). This frozen plan goes to the flood test.`;
  }
  $("pruneText").innerHTML = text;
  const max = Math.max(pd.overgrownM, cap) * 1.04;
  $("pruneMeter").innerHTML = `<div class="row"><span>Prepared road length</span><span class="now tabular">${fmt(current)} m</span></div>
    <div class="bar"><div class="fill${step === 0 ? " base" : ""}" style="width:${100 * current / max}%"></div><div class="cap" style="left:${100 * cap / max}%" title="Budget"></div></div>
    <div class="row"><span>0</span><span>Budget ${fmt(cap)} m &#9646;</span></div>`;
  pruneMap.onView = () => pruneMap.markers();
  pruneMap.apply();
  $("pruneLegend").innerHTML = legendItem("", "#d5dce4", "Normal routes (always kept)") + legendItem("", "var(--mould)", "Mould's backup tubes") +
    legendItem("dash", "var(--closed)", "Withdrawn tube") + (state.pruneCompare ? legendItem("dash", "var(--other)", "2012 method's backups") : "");
}
function bindPrune() {
  $("prunePrev").onclick = () => { state.pruneStep = Math.max(0, state.pruneStep - 1); renderPruneControls(); renderPrune(); };
  $("pruneNext").onclick = () => { state.pruneStep = Math.min(PRUNE_STEPS.length - 1, state.pruneStep + 1); renderPruneControls(); renderPrune(); };
  $("pruneCompare").onchange = e => { state.pruneCompare = e.target.checked; renderPrune(); };
}

/* ---------- 3. Flood test ---------- */
let leftMap, rightMap, lastFocus = null;
function testKeys() { const cap = city().caps[state.testCap]; return {left: `${state.opponent}@${cap}`, right: `flood-gp@${cap}`, cap}; }
function floodLists() {
  const c = city(), {left, right} = testKeys(), A = c.test.outcomes[left], B = c.test.outcomes[right], S = c.shelters.length;
  const ours = [], theirs = [], all = [];
  c.test.floods.forEach((_, f) => {
    let a = 0, b = 0;
    for (let s = 0; s < S; s++) { a += A[f * S + s] === "d"; b += B[f * S + s] === "d"; }
    all.push(f); if (b > a) ours.push(f); if (a > b) theirs.push(f);
  });
  return {ours, theirs, all};
}
function renderTestControls() {
  const c = city();
  seg($("testCap"), c.caps.map((cap, i) => [i, `${fmt(cap)} m`]), state.testCap, i => { state.testCap = i; state.floodPos = 0; state.shelter = null; renderTest(); });
  const sel = $("testOpponent");
  sel.innerHTML = OPP.map(k => `<option value="${k}"${k === state.opponent ? " selected" : ""}>${P[k].name}</option>`).join("");
  sel.onchange = () => { state.opponent = sel.value; state.floodPos = 0; state.shelter = null; renderTest(); };
  const L = floodLists(), them = P[state.opponent].short;
  seg($("testFilter"), [["ours", `Ours delivers more (${L.ours.length})`], ["theirs", `${them} delivers more (${L.theirs.length})`], ["all", `All floods (${L.all.length})`]],
    state.filter, v => { state.filter = v; state.floodPos = 0; state.shelter = null; renderTest(); });
}
function renderTest() {
  renderTestControls();
  const c = city(), S = c.shelters.length, {left, right, cap} = testKeys();
  const list = floodLists()[state.filter];
  leftMap.setCity(c); rightMap.setCity(c);
  const has = list.length > 0;
  state.floodPos = Math.min(state.floodPos, Math.max(0, list.length - 1));
  const f = has ? list[state.floodPos] : null;
  $("floodPrev").disabled = !has || state.floodPos === 0;
  $("floodNext").disabled = !has || state.floodPos >= list.length - 1;
  $("testFocus").disabled = !has;
  const flood = has ? c.test.floods[f] : null;
  if (!has) {
    $("floodLabel").textContent = "No floods in this group";
    $("floodMeta").textContent = `At ${fmt(cap)} m, ${P[state.opponent].name} never delivered more than ours on these 96 floods.`;
  } else {
    $("floodLabel").textContent = `Unseen flood ${f + 1} of 96`;
    $("floodMeta").textContent = `${state.floodPos + 1} of ${list.length} in this group · ${flood.r} m radius · closes ${flood.closed.length} road segments`;
  }
  const closed = flood ? flood.closed : [];
  const closedSet = new Set(closed);
  const full = shortest(c, allowedMask(c, c.roads.map((_, i) => i), closed));
  const fullM = c.test.fullM;
  const sides = [[leftMap, left, "m-other", "leftHead", false], [rightMap, right, "m-plan", "rightHead", true]];
  const out = {};
  for (const [map, key, cls, head, ours] of sides) {
    const roads = planRoads(c, key);
    const res = shortest(c, allowedMask(c, roads, closed));
    const codes = c.test.outcomes[key];
    let delivered = 0, possible = 0;
    const miss = new Set();
    for (let s = 0; s < S; s++) {
      if (!has) continue;
      const code = codes[f * S + s];
      if (code !== "x") possible++;
      if (code === "d") delivered++;
      if (code === "m") miss.add(s);
      const dist = res.dist[c.shelters[s]];
      const want = c.test.metres[key][f * S + s];
      if ((want === null ? Infinity : want) !== dist) console.error("Route mismatch", key, f, s, want, dist);
    }
    out[key] = {res, miss, codes};
    map.roads("under", c.base, "m-base");
    map.roads("plan", c.plans[key].extra, cls);
    map.flood(flood);
    map.roads("closed", closed, "m-closed");
    const crosses = roads.filter(r => closedSet.has(r)).map(r => [...prep(c).mid[r], 4.5]);
    map.clear("route");
    map._marks = {crosses, miss};
    const p = P[key.split("@")[0]];
    $(head).innerHTML = `<div class="who"><b>${p.name}</b><small>${p.desc} · ${fmt(c.plans[key].used)} m prepared</small></div>
      <div class="score">${has ? `<b class="tabular">${delivered} / ${possible}</b><small>shelters reached / reachable</small>` : ""}</div>`;
  }
  // shelter selection
  if (has && (state.shelter === null || state.shelterFlood !== f)) {
    const A = out[left].codes, B = out[right].codes;
    let pick = null;
    for (let s = 0; s < S && pick === null; s++) if (A[f * S + s] !== B[f * S + s]) pick = s;
    for (let s = 0; s < S && pick === null; s++) if (B[f * S + s] === "d") pick = s;
    state.shelter = pick; state.shelterFlood = f;
  }
  const sel = has ? state.shelter : null;
  // routes
  let text = "";
  if (sel !== null) {
    const node = c.shelters[sel];
    const sentences = [];
    for (const [map, key] of sides) {
      const code = out[key].codes[f * S + sel], who = P[key.split("@")[0]];
      const short = key.startsWith("flood-gp") ? "<b>Ours</b>" : `<b>${who.name}</b>`;
      if (code === "d") {
        const path = trace(c, out[key].res, node);
        map.roads("route", path, "m-route-halo");
        map.addRoads("route", path, "m-route");
        sentences.push(`${short} reaches Shelter ${LETTER(sel)} in ${fmt(out[key].res.dist[node])} m.`);
      } else if (code === "m") {
        const path = trace(c, full, node);
        map.roads("route", path, "m-missed");
        sentences.push(`${short} cannot reach it: every prepared road there is flooded, yet an open street route of ${fmt(full.dist[node])} m existed (dashed).`);
      } else {
        sentences.push(`${short}: no open route exists even on the full street map.`);
      }
    }
    text = `<b>Shelter ${LETTER(sel)}.</b> ` + sentences.join(" ");
  } else if (has) {
    text = "Select a shelter below to draw each truck's route.";
  }
  for (const [map] of sides) {
    const m = map._marks;
    map.onView = () => map.markers({crosses: m.crosses, miss: m.miss, selected: sel, onShelter: s => { state.shelter = s; state.shelterFlood = f; renderTest(); }});
    map.apply();
  }
  $("testText").innerHTML = text;
  const focusKey = [state.city, state.testCap, state.opponent, state.filter, f].join("|");
  if (has && focusKey !== lastFocus) { lastFocus = focusKey; focusFlood(); }
  else if (!has && lastFocus !== null) { lastFocus = null; leftMap.fit(); }
  // shelter strip
  const strip = $("shelterStrip"); strip.innerHTML = "";
  const icon = code => code === "d" ? '<span class="mk d">&#10003; reached</span>' : code === "m" ? '<span class="mk m">&#10007; missed</span>' : '<span class="mk x">— cut off</span>';
  for (let s = 0; s < S; s++) {
    const b = document.createElement("button");
    b.className = "shelter"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(sel === s));
    if (!has) { b.disabled = true; b.innerHTML = `<span class="nm">Shelter ${LETTER(s)}</span>`; strip.appendChild(b); continue; }
    const a = out[left].codes[f * S + s], o = out[right].codes[f * S + s];
    if (a !== o) b.classList.add("diff");
    b.innerHTML = `<span class="nm">Shelter ${LETTER(s)}</span><span class="st">${P[state.opponent].short} ${icon(a)}</span><span class="st">Ours ${icon(o)}</span>`;
    b.onclick = () => { state.shelter = s; state.shelterFlood = f; renderTest(); };
    strip.appendChild(b);
  }
  void fullM;
}
function focusFlood() {
  const c = city(), list = floodLists()[state.filter];
  if (!list.length) return;
  const fl = c.test.floods[list[state.floodPos]];
  const pts = [[fl.c[0] - fl.r, -fl.c[1] - fl.r], [fl.c[0] + fl.r, -fl.c[1] + fl.r]];
  if (state.shelter !== null) { const [x, y] = c.nodes[c.shelters[state.shelter]]; pts.push([x, -y]); const [dx, dy] = c.nodes[c.depot]; pts.push([dx, -dy]); }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  leftMap.focus({x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)});
}
function bindTest() {
  $("floodPrev").onclick = () => { state.floodPos--; state.shelter = null; renderTest(); };
  $("floodNext").onclick = () => { state.floodPos++; state.shelter = null; renderTest(); };
  $("testFit").onclick = () => leftMap.fit();
  $("testFocus").onclick = focusFlood;
  leftMap.partners = [rightMap]; rightMap.partners = [leftMap];
  $("testLegend").innerHTML = legendItem("", "#d5dce4", "Normal routes (shared)") + legendItem("", "var(--other)", "Comparison plan's backups") +
    legendItem("", "var(--mould)", "Our backups") + legendItem("dot", "rgba(51,140,237,.6)", "Unseen flood") + legendItem("", "var(--closed)", "Closed road (× = a prepared road under water)") +
    legendItem("", "var(--route-hi)", "Truck's route") + legendItem("dash", "#ffffff", "Open street route the plan missed");
}

/* ---------- 4. Results ---------- */
function marker(shape, x, y, r, attrs) {
  if (shape === "circle") return el("circle", {cx: x, cy: y, r, ...attrs});
  if (shape === "square") return el("rect", {x: x - r * .88, y: y - r * .88, width: r * 1.76, height: r * 1.76, rx: 1.5, ...attrs});
  if (shape === "diamond") return el("path", {d: `M${x},${y - r * 1.2}L${x + r * 1.2},${y}L${x},${y + r * 1.2}L${x - r * 1.2},${y}Z`, ...attrs});
  if (shape === "triangle") return el("path", {d: `M${x},${y - r * 1.15}L${x + r * 1.1},${y + r * .8}L${x - r * 1.1},${y + r * .8}Z`, ...attrs});
  return el("circle", {cx: x, cy: y, r: r * 1.35, ...attrs});
}
function legendShape(k) {
  const svg = el("svg", {width: 18, height: 18, viewBox: "-9 -9 18 18"});
  const ours = k === "flood-gp";
  svg.appendChild(marker(SHAPE[k], 0, 0, 5, {fill: ours ? "var(--mould)" : "#8a96a3", stroke: ours ? "#ffe2a3" : "none", "stroke-width": ours ? 1.5 : 0}));
  return svg.outerHTML;
}
function dotPlot(c, role) {
  const r = c.results[role], planners = [...OPP, "flood-gp"];
  const vals = planners.flatMap(k => r.rates[k]);
  const lo = Math.floor(Math.min(...vals) - 0.6), hi = 100;
  const W = 560, L = 92, R = 18, rowH = 62, top = 8, H = top + rowH * r.caps.length + 26;
  const x = v => L + (v - lo) / (hi - lo) * (W - L - R);
  const svg = el("svg", {viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Delivery rates in ${NAME[c.id]}`});
  const step = hi - lo > 8 ? 2 : 1;
  for (let v = Math.ceil(lo); v <= hi; v += step) {
    el("line", {x1: x(v), x2: x(v), y1: top, y2: H - 22, stroke: "#26303b", "stroke-width": 1}, svg);
    const t = el("text", {x: x(v), y: H - 6, fill: "#7d8894", "font-size": 11, "text-anchor": "middle"}, svg); t.textContent = v + "%";
  }
  r.caps.forEach((cap, i) => {
    const cy = top + rowH * i + rowH / 2;
    if (i) el("line", {x1: 0, x2: W - R, y1: top + rowH * i, y2: top + rowH * i, stroke: "#1e2731"}, svg);
    const t = el("text", {x: 0, y: cy - 4, fill: "#e9eef3", "font-size": 13, "font-weight": 600}, svg); t.textContent = fmt(cap) + " m";
    const t2 = el("text", {x: 0, y: cy + 12, fill: "#7d8894", "font-size": 11}, svg); t2.textContent = ["1.25×", "1.5×", "1.75×"][i] + " base";
    planners.forEach((k, j) => {
      const ours = k === "flood-gp";
      const y = cy + (ours ? 0 : (j - 1.5) * 9 - 0) ;
      const yy = ours ? cy : cy + [-18, -9, 9, 18][j];
      void y;
      const g = el("g", {}, svg);
      el("line", {x1: x(lo), x2: x(r.rates[k][i]), y1: yy, y2: yy, stroke: ours ? "rgba(210,142,5,.35)" : "#2a3440", "stroke-width": ours ? 2 : 1}, g);
      g.appendChild(marker(SHAPE[k], x(r.rates[k][i]), yy, ours ? 6 : 4.5,
        {fill: ours ? "var(--mould)" : "#8a96a3", stroke: ours ? "#ffe2a3" : "#10151c", "stroke-width": ours ? 1.5 : 1}));
      const hit = el("rect", {x: x(r.rates[k][i]) - 10, y: yy - 6, width: 20, height: 12, fill: "transparent"}, g);
      hit.addEventListener("pointermove", e => showTip(e, `<b>${P[k].name}</b><br>${pct(r.rates[k][i], 2)} of possible deliveries<br>${NAME[c.id]}, budget ${fmt(cap)} m`));
      hit.addEventListener("pointerleave", hideTip);
      if (ours) {
        const lab = el("text", {x: x(r.rates[k][i]) + 11, y: yy + 4, fill: "#f2b53a", "font-size": 12.5, "font-weight": 700}, g);
        lab.textContent = pct(r.rates[k][i]);
        if (x(r.rates[k][i]) + 52 > W) { lab.setAttribute("x", x(r.rates[k][i]) - 11); lab.setAttribute("text-anchor", "end"); lab.setAttribute("y", yy - 9); }
      }
    });
  });
  return svg;
}
function renderResults() {
  const role = state.role;
  seg($("roleSwitch"), [["fresh-test", "Unseen fresh-test floods"], ["final", "Locked final floods"]], role, v => { state.role = v; renderResults(); });
  $("roleHint").textContent = role === "fresh-test"
    ? "288 brand-new floods per city, created after every planner was frozen."
    : "The 288 held-out floods per city used for the earlier comparison.";
  $("resultsLegend").innerHTML = ["flood-gp", ...OPP].map(k => `<span>${legendShape(k)}${P[k].name}</span>`).join("");
  const host = $("resultsCities"); host.innerHTML = "";
  const caveats = [];
  for (const k of CITY_ORDER) {
    const c = D.cities[k], r = c.results[role];
    const card = document.createElement("div"); card.className = "citycard";
    card.innerHTML = `<h3>${c.label}</h3><p class="sub">${r.floods} floods · about ${fmt(r.attainable)} possible deliveries per 96-flood set · higher is better</p><h4>Delivery rate by road budget</h4>`;
    card.appendChild(dotPlot(c, role));
    const h = document.createElement("div");
    h.innerHTML = `<h4>Ours head-to-head (45 paired runs each)</h4>`;
    const rows = document.createElement("div"); rows.className = "h2h";
    for (const opp of OPP) {
      const t = totals(c, role, opp), n = t.win + t.tie + t.loss;
      const segm = (cls, v, lab) => v ? `<div class="${cls}" style="flex:${v}" title="${v} ${lab}">${v / n > 0.07 ? v : ""}</div>` : "";
      rows.insertAdjacentHTML("beforeend", `<div class="row"><div class="nm">vs ${P[opp].name}<small>${P[opp].role}</small></div>
        <div class="bar" role="img" aria-label="${t.win} wins, ${t.tie} ties, ${t.loss} losses">${segm("w", t.win, "wins")}${segm("t", t.tie, "ties")}${segm("l", t.loss, "losses")}</div>
        <div class="d">${t.delta >= 0 ? "+" : ""}${t.delta.toFixed(1)}<small>deliveries / run</small></div></div>`);
      r.caps.forEach((cap, i) => { if (r.rates[opp][i] > r.rates["flood-gp"][i] + 1e-9)
        caveats.push(`${NAME[k]} ${fmt(cap)} m: ${P[opp].name} ${pct(r.rates[opp][i])} vs ours ${pct(r.rates["flood-gp"][i])}`); });
    }
    h.appendChild(rows);
    h.insertAdjacentHTML("beforeend", `<div class="legend" style="margin:10px 0 0">${legendItem("dot", "var(--win)", "Ours delivered more")}${legendItem("dot", "var(--tie)", "Tie")}${legendItem("dot", "var(--loss)", "Ours delivered fewer")}</div>`);
    card.appendChild(h);
    const tbl = `<details class="table"><summary>Show as a table</summary><table><thead><tr><th>Planner</th>${r.caps.map(cap => `<th>${fmt(cap)} m</th>`).join("")}</tr></thead><tbody>
      ${["flood-gp", ...OPP].map(p => `<tr><td${p === "flood-gp" ? ' class="ours"' : ""}>${P[p].name}</td>${r.rates[p].map(v => `<td${p === "flood-gp" ? ' class="ours"' : ""}>${pct(v, 2)}</td>`).join("")}</tr>`).join("")}
      ${OPP.map(o => `<tr><td>Ours vs ${P[o].short} (W/T/L, Δ/run)</td>${r.headToHead[o].map(x => `<td>${x.win}/${x.tie}/${x.loss}, ${x.delta >= 0 ? "+" : ""}${x.delta.toFixed(1)}</td>`).join("")}</tr>`).join("")}
      </tbody></table></details>`;
    card.insertAdjacentHTML("beforeend", tbl);
    host.appendChild(card);
  }
  $("honest").innerHTML = caveats.length
    ? `<b>Where ours is not on top:</b> ${caveats.join("; ")}. Each earlier planner wins an individual budget here and there (at Jayanagar's largest budget nearly every delivery already succeeds), but over the paired runs ours has more wins than losses against every one of them in both cities.`
    : `Ours is at or above every earlier planner in every row.`;
}

/* ---------- section nav highlight ---------- */
function bindNav() {
  const links = [...document.querySelectorAll(".sections a")];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), {rootMargin: "-40% 0px -55% 0px"});
  for (const id of ["grow", "prune", "test", "results"]) io.observe($(id));
}

/* ---------- boot ---------- */
function renderAll() {
  renderCitySwitch(); renderHero();
  setGrowPlaying(false); setupGrow();
  state.pruneStep = Math.min(state.pruneStep, PRUNE_STEPS.length - 1);
  renderPruneControls(); renderPrune();
  state.floodPos = 0; state.shelter = null; renderTest();
  renderResults();
}
growMap = new MapView($("growMap"));
pruneMap = new MapView($("pruneMap"));
leftMap = new MapView($("leftMap"));
rightMap = new MapView($("rightMap"));
bindGrow(); bindPrune(); bindTest(); bindNav();
renderAll();
