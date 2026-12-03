"use strict";
const el = id => document.getElementById(id);
const names = {dry:"Dry junction rule", flood:"Flood-aware", greedy:"Conventional"};
const allRoads = study.roads.map((_, i) => i);
const local = study.locality;
const units = local ? "m" : "units";
const state = {budget:2, run:0, event:1, sink:5, testing:false, applied:false,
  frame:-1, left:"dry", right:"flood", reveal:{left:false,right:false}};
if (local) [state.budget,state.event,state.sink] = local.examples.dry ?? local.examples.tie ?? [0,0,0];
let timer = null;
const budget = () => study.budgets[state.budget];
const seed = () => study.seeds[state.run];
const sink = () => study.shelters[state.sink];
const frames = () => study.replay[seed()][sink()];
const plan = key => key === "greedy" ? budget().greedy : budget().runs[state.run][key];
const roadName = id => {
  const {u, v} = study.roads[id];
  return (u + 1) + "–" + (v + 1);
};
const pathName = route => local ? route.roads.length + " mapped road segments from depot to shelter"
  : route.nodes.map(id => id + 1).join(" → ");
const swatch = (kind, label) => '<span><i aria-hidden="true" class="' +
  (kind === "closed" ? 's-closed">×' : 'swatch s-' + kind + '">') + '</i>' + label + '</span>';
function choices(id, labels) {
  labels.forEach((label, i) => el(id).add(new Option(label, i)));
}
choices("budget", study.budgets.map(b => b.cap + " " + units));
choices("seed", study.seeds);
choices("shelter", study.shelters.map(s => "Shelter " + (s + 1)));
choices("event", study.test.map((_, i) => "Test flood " + (i + 1)));

const xs = study.coordinates.map(p => p[0]), ys = study.coordinates.map(p => p[1]);
function fraction(value, values) {
  return (value - Math.min(...values)) / (Math.max(...values) - Math.min(...values));
}
const midX = (Math.max(...xs) + Math.min(...xs))/2, midY = (Math.max(...ys) + Math.min(...ys))/2;
const degM = Math.PI * 6371008.8 / 180, lonM = degM * Math.cos(midY*Math.PI/180);
const scale = Math.min(490 / ((Math.max(...xs)-Math.min(...xs))*lonM),
  266 / ((Math.max(...ys)-Math.min(...ys))*degM));
const project = ([x,y]) => local ? [300+(x-midX)*lonM*scale,160-(y-midY)*degM*scale]
  : [64 + 472 * fraction(x, xs), 290 - 257 * fraction(y, ys)];
const points = study.coordinates.map(project);
const lines = local?.geometry.map(line => line.map(project));
const linePoints = lines?.map(line => line.map(([x,y]) => x.toFixed(2)+","+y.toFixed(2)).join(" "));

function mapSvg({selected=[], closed=[], route, witness, frame, mode, label, footprint}) {
  const draw = (i, color, width, extra="") => {
    if (local) return '<polyline data-road="' + i + '" points="' + linePoints[i] +
      '" fill="none" stroke="' + color + '" stroke-width="' + (width*0.48) + '" ' + extra + '/>';
    const {u,v} = study.roads[i], [x,y] = points[u], [a,b] = points[v];
    return '<line data-road="' + i + '" x1="' + x + '" y1="' + y + '" x2="' + a +
      '" y2="' + b + '" stroke="' + color + '" stroke-width="' + width + '" ' + extra + '/>';
  };
  let art = "";
  if (footprint) {
    const [x,y] = project(footprint.center);
    art += '<circle cx="' + x + '" cy="' + y + '" r="' + footprint.radiusM*scale +
      '" fill="#c6e3fa" stroke="#6e9fc0" stroke-dasharray="4 3"/>';
  }
  art += allRoads.map(i => draw(i, "#b3c1c4", 2)).join("");
  if (frame) {
    const flowMode = mode === "flow";
    const values = flowMode ? frame.flow : frame.after;
    if (values) art += values.map((value, i) => {
      if (value <= 0 || closed.includes(i)) return "";
      return draw(i, flowMode ? "#3e6fa1" : "#377e77", 0.7 + 7 * Math.sqrt(value));
    }).join("");
  }
  art += selected.map(i => draw(i, "#4b6270", 4)).join("");
  if (route) art += route.roads.map(i => draw(i, "#00766b", 6, 'data-layer="delivery"')).join("");
  if (witness) art += witness.roads.map(i => draw(i, "#9a5914", 5,
    'stroke-dasharray="7 5" data-layer="witness"')).join("");
  const crosses = [];
  closed.forEach(i => {
    const {u,v} = study.roads[i];
    const line = local ? lines[i] : [points[u], points[v]];
    const m = (line.length-1)/2, a = line[Math.floor(m)], b = line[Math.ceil(m)];
    const x = (a[0]+b[0])/2, y = (a[1]+b[1])/2;
    art += draw(i, "#e5f1f7", 10) + draw(i, "#a84338", 2, 'stroke-dasharray="4 5"');
    crosses.push('<g data-closure="' + i + '" transform="translate(' + x + ' ' + y +
      ') scale(' + (local ? 0.48 : 1) + ')"><circle r="7" fill="white"/><path d="M-4 -4L4 4 M4 -4L-4 4" stroke="#ad352a" stroke-width="2.7"/></g>');
  });
  if (!local) art += points.map(([x,y]) => '<circle cx="' + x + '" cy="' + y +
    '" r="2.4" fill="white" stroke="#71838a" stroke-width="1.3"/>').join("");
  art += crosses.join("");
  for (const [node, isDepot] of [[study.depot,true], [sink(),false]]) {
    const [x,y] = points[node];
    const text = (isDepot ? "Depot " : "Shelter ") + (node + 1);
    const left = isDepot || x > 485;
    const offset = isDepot ? -11 : (x > 485 ? 17 : -12);
    const tx = left ? -12 : 12;
    art += '<g transform="translate(' + x + ' ' + y + ')">' + (isDepot
      ? '<rect x="-6" y="-6" width="12" height="12" rx="2" fill="#203b48" stroke="white" stroke-width="2"/>'
      : '<circle r="6.5" fill="#00766b" stroke="white" stroke-width="2"/>') +
      '<text x="' + tx + '" y="' + offset + '" text-anchor="' + (left ? "end" : "start") +
      '" font-family="Segoe UI,Arial,sans-serif" font-size="13" font-weight="700" fill="#183740" stroke="#f6faf9" stroke-width="4" paint-order="stroke">' +
      text + '</text></g>';
  }
  return '<svg class="map-svg" viewBox="0 0 600 320" role="img" aria-label="' + label +
    '" stroke-linecap="round" stroke-linejoin="round">' + art + '</svg>';
}

function updateSettings() {
  for (const [id, value] of [["budget", state.budget], ["seed", state.run], ["shelter", state.sink], ["event", state.event]]) {
    el(id).value = value;
  }
  el("conditions").textContent = budget().cap + ' ' + units + ' · Seed ' + seed() + ' · Shelter ' + (sink()+1) + ' · Test flood ' + (state.event+1);
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function planning() {
  const samples = frames(), frame = samples[state.frame];
  const normal = shortestRoutes(study, study.base, [])[state.sink];
  el("play").textContent = timer ? "Pause" : frame ? "Resume planning" : "Replay planning";
  el("destination").textContent = "Shelter " + (sink()+1);
  el("display-label").hidden = el("timeline").hidden = !frame;
  if (!frame) {
    el("plan-explanation").textContent = "Supplies leave depot " + (study.depot+1) + " for shelter " +
      (sink()+1) + ". Start with its shortest dry route, then watch the planner try other roads during practice floods.";
    el("measure-label").textContent = "Normal trip";
    el("measure").textContent = normal.distance + " " + units;
    el("observation").textContent = pathName(normal);
    el("map-title").textContent = "The normal supply route";
    el("plan-map").innerHTML = mapSvg({route:normal, label:"Normal dry delivery route"});
    el("plan-legend").innerHTML = swatch("other","Eligible road") + swatch("route","Normal route");
    return;
  }
  const closed = frame.practice < 0 ? [] : study.practice[frame.practice];
  el("plan-explanation").textContent = "The flood-aware planner sends virtual flow along the roads. Like a slime mould’s tubes, busy roads grow stronger. The junction rule also gives bypasses extra reinforcement.";
  el("map-title").textContent = closed.length ? "Practice flood " + (frame.practice+1) : "Dry practice round";
  el("measure-label").textContent = "Growth round";
  el("measure").textContent = frame.round.toLocaleString() + " / " + study.rounds.toLocaleString();
  // Inspect an approach to this shelter for the entire replay.
  const approach = study.roads.findLastIndex(r => r.u === sink() || r.v === sink());
  el("observation").textContent = frame.flow ? "Road " + roadName(approach) + " carried " +
    frame.flow[approach].toFixed(3) + " units of flow. Its strength changed from " +
    frame.before[approach].toFixed(4) + " to " + frame.after[approach].toFixed(4) + "." :
    "This practice flood cut off the shelter on the full network. The planner skipped this update.";
  const mode = el("display").value;
  el("plan-map").innerHTML = mapSvg({frame, mode, closed, footprint:local?.footprints.practice[frame.practice],
    label:"Practice round " + frame.round + ", thickness shows " + mode});
  el("plan-legend").innerHTML = swatch(mode, mode === "flow" ? "Thicker = more flow this round" : "Thicker = stronger after this round") +
    swatch("closed","Practice closure") + (closed.length ? '<span>' + (local ? closed.length + ' roads under the simulated footprint' : 'Closed roads ' + closed.map(roadName).join(", ")) + '</span>' : '');
  el("frame-count").textContent = "Sample " + (state.frame+1) + " of " + samples.length;
  el("ticks").innerHTML = samples.map((f, i) => '<button data-frame="' + i + '" aria-label="Round ' + f.round + '"' +
    (i === state.frame ? ' aria-current="step"' : '') + '>' + f.round + '</button>').join("");
}

function renderPane(side, closed, full) {
  const p = plan(state[side]), routes = shortestRoutes(study, p.roads, closed);
  const trip = routes[state.sink], possible = full[state.sink];
  const missed = !trip && possible;
  const witness = missed && state.reveal[side] ? possible : null;
  const options = Object.entries(names).map(([key, label]) => '<option value="' + key + '"' +
    (key === state[side] ? ' selected' : '') + '>' + label + '</option>').join("");
  const headline = trip ? "Shelter reachable" : missed ? "Plan missed a detour" : "Shelter isolated";
  const normal = shortestRoutes(study, study.base, [])[state.sink].distance;
  const extra = trip && trip.distance - normal;
  const desc = trip ? 'Shortest delivery · ' + trip.distance + ' ' + units + (extra ? ' (+' + extra + ' vs. dry)' : '') :
    missed ? 'An open road on the full map could complete the delivery.' :
    'The same closures block every route from the depot on the full eligible map.';
  el(side).innerHTML = '<div class="pane-head"><label>' + (side === "left" ? "Left" : "Right") +
    ' plan<select id="' + side + '-planner">' + options + '</select></label><span>' + p.used + ' ' + units + ' prepared</span></div>' +
    mapSvg({selected:p.roads, closed, route:trip, witness, footprint:state.applied && local?.footprints.test[state.event],
      label:names[state[side]] + ' prepared roads. ' + headline}) +
    '<div class="outcome"><h3>' + headline + '</h3><p>' + desc + '</p>' +
    (trip ? '<p class="nodes">' + pathName(trip) + '</p>' : '') +
    '<p>' + routes.filter(Boolean).length + ' of ' + study.shelters.length + ' shelters reachable in this event</p>' +
    (missed ? '<button id="' + side + '-reveal" aria-pressed="' + Boolean(witness) + '">' +
      (witness ? 'Hide missed route' : 'Show missed route') + '</button>' : '') +
    (witness ? '<p class="witness">Full-map route · ' + witness.distance + ' ' + units + '<br>' + pathName(witness) + '</p>' : '') + '</div>';
}
function testing() {
  const closed = state.applied ? study.test[state.event] : [];
  const full = shortestRoutes(study, allRoads, closed);
  el("test-context").textContent = 'Depot ' + (study.depot+1) + ' to shelter ' + (sink()+1) + ' · ' +
    budget().cap + ' ' + units + ' budget · Seed ' + seed() + ' · ' +
    (state.applied ? 'Test flood ' + (state.event+1) + ' on both maps' : 'Both maps dry');
  el("apply").textContent = state.applied ? "Clear test flood" : "Apply test flood";
  for (const side of ["left","right"]) renderPane(side, closed, full);
  el("test-legend").innerHTML = swatch("other","Other eligible road") + swatch("prepared","Selected road") +
    swatch("route","Delivery route") + swatch("closed","Closed road") +
    (Object.values(state.reveal).some(Boolean) ? swatch("missed","Open route on full map") : '');
  el("closures").textContent = closed.length
    ? "Test flood " + (state.event+1) + " closes " + (local ? closed.length + " roads under the simulated footprint" : "roads " + closed.map(roadName).join(", ")) + " on both maps."
    : "Each planner kept the normal routes and added whole detours within the budget. Dark lines now mark selected roads. Apply the held-out flood to both plans.";
}
function clearWitnesses() {
  state.reveal = {left:false,right:false};
}
function stage(test) {
  stop();
  state.testing = test;
  state.applied = false;
  clearWitnesses();
  el("testing").hidden = !test;
  el("planning").hidden = test;
  for (const [id, active] of [["nav-test",test], ["nav-plan",!test]]) {
    if (active) el(id).setAttribute("aria-current","step");
    else el(id).removeAttribute("aria-current");
  }
  if (test) testing(); else planning();
}
function advance() {
  if (state.frame + 1 >= frames().length) {
    stage(true);
    return;
  }
  state.frame++;
  planning();
}
el("play").onclick = () => {
  if (timer) { stop(); planning(); return; }
  timer = setInterval(advance, 1900);
  advance();
};
el("step").onclick = () => { stop(); advance(); };
el("ticks").onclick = e => {
  if (!e.target.matches("[data-frame]")) return;
  stop(); state.frame = Number(e.target.dataset.frame); planning();
};
el("display").onchange = planning;
el("freeze").onclick = el("nav-test").onclick = () => stage(true);
el("nav-plan").onclick = () => { state.frame = -1; stage(false); };
el("apply").onclick = () => { state.applied = !state.applied; clearWitnesses(); testing(); };
for (const [id, field] of [["budget","budget"],["seed","run"],["shelter","sink"],["event","event"]]) {
  el(id).onchange = () => {
    state[field] = Number(el(id).value);
    if (field !== "event") state.frame = -1;
    stop(); clearWitnesses(); updateSettings();
    if (state.testing) testing(); else planning();
  };
}
for (const side of ["left","right"]) {
  el(side).onchange = e => {
    if (e.target.id !== side + "-planner") return;
    state[side] = e.target.value;
    state.reveal[side] = false;
    testing();
    el(side + "-planner").focus();
  };
  el(side).onclick = e => {
    if (e.target.id !== side + "-reveal") return;
    state.reveal[side] = !state.reveal[side];
    testing(); el(side + "-reveal").focus();
  };
}
function loadCase(b, event, shelter) {
  Object.assign(state, {budget:b, run:0, event, sink:shelter, frame:-1, left:"dry", right:"flood", applied:true});
  clearWitnesses(); updateSettings(); testing();
}
el("help-case").onclick = () => loadCase(2, 1, 5);
el("tie-case").onclick = () => loadCase(1, 0, 5);
el("isolated-case").onclick = () => loadCase(2, 2, 7);
if (local) {
  for (const [id, key, label] of [["help-case","wet","Flood-aware reaches"], ["tie-case","tie","Matching deliveries"], ["isolated-case","dry","Dry plan reaches"]]) {
    const example = local.examples[key];
    el(id).hidden = !example;
    el(id).textContent = label;
    if (example) el(id).onclick = () => loadCase(...example);
  }
}
el("sample-size").textContent = study.test.length + " test floods × " + study.shelters.length + " shelters";
for (const b of study.budgets) {
  const delta = b.runs.map(r => r.flood.cutoffs - r.dry.cutoffs);
  const counts = [delta.filter(n => n < 0).length, delta.filter(n => n === 0).length, delta.filter(n => n > 0).length];
  const row = cells => "<tr>" + cells.map(c => "<td>" + c + "</td>").join("") + "</tr>";
  el("summary").insertAdjacentHTML("beforeend",row([b.cap + " " + units, ...counts]));
  b.runs.forEach((r, i) => el("details").insertAdjacentHTML("beforeend",row([b.cap,study.seeds[i],
    ...[b.greedy,r.dry,r.flood].map(p => p.used + " / " + p.cutoffs)])));
}
updateSettings();
stage(false);
