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
  (kind === "cross" ? 's-cross">×' : 'swatch s-' + kind + '">') + '</i>' + label + '</span>';
function closureLegend(closed, footprint) {
  if (!closed.length) return "";
  return swatch("closed","Closed road") + (footprint ? swatch("water","Simulated flood area") +
    swatch("cross","Closure on normal route") : "");
}
function choices(id, labels) {
  labels.forEach((label, i) => el(id).add(new Option(label, i)));
}
choices("budget", study.budgets.map(b => b.cap + " " + units));
choices("seed", study.seeds);
const shelterName = i => "Shelter " + String.fromCharCode(65 + i);
choices("destination-list", study.shelters.map((s,i) => shelterName(i) + " · node " + (s+1)));


const map = makeMap(study);
const normalRoutes = shortestRoutes(study, study.base, []);
let planningMap, comparisonMaps;
let fullNetwork = false;

function renderMap(host, options, width, height) {
  if (!options || width < 100 || height < 100) return;
  host.innerHTML = map.draw({
    ...options, width, height, sink:sink(), shelter:shelterName(state.sink),
    normal:normalRoutes[state.sink], focus:fullNetwork ? null : options.focus
  });
}

function paintMaps() {
  if (state.testing) {
    const left = el("left-map"), right = el("right-map");
    const width = Math.min(left.clientWidth,right.clientWidth);
    const height = Math.min(left.clientHeight,right.clientHeight);
    if (comparisonMaps) {
      renderMap(left,comparisonMaps.left,width,height);
      renderMap(right,comparisonMaps.right,width,height);
    }
  } else {
    const host = el("plan-map");
    renderMap(host,planningMap,host.clientWidth,host.clientHeight);
  }
}

function showPlanningMap(options) {
  const normal = normalRoutes[state.sink];
  planningMap = {...options, focus:map.caseBounds(sink(),[normal],options.closed ?? [],options.footprint)};
  paintMaps();
}

function updateSettings() {
  for (const [id, value] of [["budget", state.budget], ["seed", state.run]]) {
    el(id).value = value;
  }
  el("conditions").textContent = budget().cap + ' ' + units + ' · Seed ' + seed();
  el("case-label").textContent = shelterName(state.sink) + ' · Test flood ' + (state.event+1);
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function planning() {
  const samples = frames(), frame = samples[state.frame];
  const normal = normalRoutes[state.sink];
  el("play").textContent = timer ? "Pause" : frame ? "Resume planning" : "Replay planning";
  el("destination").textContent = shelterName(state.sink);
  el("display-label").hidden = el("timeline").hidden = !frame;
  if (!frame) {
    el("plan-explanation").textContent = "Supplies leave depot " + (study.depot+1) + " for " +
      shelterName(state.sink) + ". Start with its shortest dry route, then watch the planner try other roads during practice floods.";
    el("measure-label").textContent = "Normal trip";
    el("measure").textContent = normal.distance + " " + units;
    el("observation").textContent = pathName(normal);
    el("map-title").textContent = "The normal supply route";
    showPlanningMap({route:normal, label:"Normal dry delivery route"});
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
  showPlanningMap({frame, mode, closed, footprint:local?.footprints.practice[frame.practice],
    label:"Practice round " + frame.round + ", thickness shows " + mode});
  el("plan-legend").innerHTML = swatch(mode, mode === "flow" ? "Thicker = more flow this round" : "Thicker = stronger after this round") +
    closureLegend(closed,local?.footprints.practice[frame.practice]) + (closed.length ? '<span>' + (local ? closed.length + ' roads under the simulated footprint' : 'Closed roads ' + closed.map(roadName).join(", ")) + '</span>' : '');
  el("frame-count").textContent = "Sample " + (state.frame+1) + " of " + samples.length;
  el("ticks").innerHTML = samples.map((f, i) => '<button data-frame="' + i + '" aria-label="Round ' + f.round + '"' +
    (i === state.frame ? ' aria-current="step"' : '') + '>' + f.round + '</button>').join("");
}

function renderPane(side, p, routes, possible) {
  const trip = routes[state.sink];
  const missed = !trip && possible;
  const witness = missed && state.reveal[side] ? possible : null;
  const options = Object.entries(names).map(([key, label]) => '<option value="' + key + '"' +
    (key === state[side] ? ' selected' : '') + '>' + label + '</option>').join("");
  const headline = trip ? "Shelter reachable" : missed ? "Plan missed a detour" : "Shelter isolated";
  const normal = normalRoutes[state.sink].distance;
  const extra = trip && trip.distance - normal;
  const desc = trip ? 'Shortest delivery · ' + trip.distance + ' ' + units + (extra ? ' (+' + extra + ' vs. dry)' : '') :
    missed ? 'An open road on the full map could complete the delivery.' :
    'The same closures block every route from the depot on the full eligible map.';
  el(side).querySelector(".pane-head").innerHTML = '<label>' + (side === "left" ? "Left" : "Right") +
    ' plan<select id="' + side + '-planner">' + options + '</select></label><span>' + p.used + ' ' + units + ' prepared</span>';
  el(side).querySelector(".outcome").innerHTML = '<h3>' + headline + '</h3><p>' + desc + '</p>' +
    (trip ? '<p class="nodes">' + pathName(trip) + '</p>' : '') +
    '<p>' + routes.filter(Boolean).length + ' of ' + study.shelters.length + ' shelters reachable in this event</p>' +
    (missed ? '<button id="' + side + '-reveal" aria-pressed="' + Boolean(witness) + '">' +
      (witness ? 'Hide missed route' : 'Show missed route') + '</button>' : '') +
    (witness ? '<p class="witness">Full-map route · ' + witness.distance + ' ' + units + '<br>' + pathName(witness) + '</p>' : '');
  return {selected:p.roads, route:trip, witness, label:names[state[side]] + " prepared roads. " + headline};
}
function testing() {
  const closed = state.applied ? study.test[state.event] : [];
  const possible = shortestRoutes(study, allRoads, closed)[state.sink];
  const footprint = state.applied ? local?.footprints.test[state.event] : undefined;
  const routes = Object.fromEntries(planners.map(key => [key, shortestRoutes(study,plan(key).roads,closed)]));
  // Include the full-map alternative before revealing it so the comparison keeps its scale.
  const focus = map.caseBounds(sink(),[normalRoutes[state.sink],possible,
    ...planners.map(key => routes[key][state.sink])],closed,footprint);
  el("test-context").textContent = 'Depot ' + (study.depot+1) + ' · ' + fmt(budget().cap) + ' ' + units + ' budget · Seed ' + seed();
  el("test-case-label").textContent = shelterName(state.sink) + ' · Test flood ' + (state.event+1);
  const floodStatus = state.applied ? "Flood applied to both maps" : "Both maps dry";
  if (el("flood-status").textContent !== floodStatus) el("flood-status").textContent = floodStatus;
  el("apply").textContent = state.applied ? "Clear test flood" : "Apply test flood";
  comparisonMaps = Object.fromEntries(["left","right"].map(side => {
    const key = state[side];
    return [side,{...renderPane(side,plan(key),routes[key],possible),closed,footprint,focus}];
  }));
  paintMaps();
  el("test-legend").innerHTML = swatch("other","Other eligible road") + swatch("prepared","Selected road") +
    swatch("route","Delivery route") + closureLegend(closed,footprint) +
    (Object.values(state.reveal).some(Boolean) ? swatch("missed","Open route on full map") : '');
  el("closures").textContent = closed.length
    ? "Test flood " + (state.event+1) + " closes " + (local ? closed.length + " roads under the simulated footprint" : "roads " + closed.map(roadName).join(", ")) + " on both maps."
    : "Each planner kept the normal routes and added whole detours within the budget. Dark lines now mark selected roads. Apply the held-out flood to both plans.";
}
function clearWitnesses() {
  state.reveal = {left:false,right:false};
}
function stage(test, applied = false) {
  stop();
  state.testing = test;
  state.applied = applied;
  clearWitnesses();
  el("testing").hidden = !test;
  el("planning").hidden = test;
  el("planning-casebar").hidden = test;
  for (const [id, active] of [["nav-test",test], ["nav-plan",!test]]) {
    if (active) el(id).setAttribute("aria-current","step");
    else el(id).removeAttribute("aria-current");
  }
  if (test) {
    testing();
    focusTest();
  } else {
    planning();
  }
}
function focusTest() {
  el("testing").scrollIntoView({block:"start",behavior:"instant"});
  el("apply").focus({preventScroll:true});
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
el("freeze").onclick = () => stage(true);
el("nav-test").onclick = () => state.testing ? focusTest() : stage(true);
el("nav-plan").onclick = () => { state.frame = -1; stage(false); };
el("apply").onclick = () => { state.applied = !state.applied; clearWitnesses(); testing(); };
for (const [id, field] of [["budget","budget"],["seed","run"]]) {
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
const planners = ["greedy","dry","flood"];
const fmt = n => n.toLocaleString("en-US");
function overallResults() {
  const total = study.test.length * study.shelters.length;
  el("sample-size").textContent = study.test.length + " test floods × " + study.shelters.length + " shelters";
  el("denominator").textContent = "An open route existed for " + fmt(study.attainable) + " of " + fmt(total) +
    " deliveries. The table measures how often each plan could make those deliveries.";
  const paired = [];
  const findings = [];
  for (const b of study.budgets) {
    const misses = planners.map(k => b.runs.reduce((t,r) => t + (k === "greedy" ? b.greedy : r[k]).cutoffs, 0));
    const best = Math.min(...misses);
    const winners = planners.filter((_,i) => misses[i] === best);
    const cells = misses.map(n => {
      const percent = (100*(1 - n/(b.runs.length * study.attainable))).toFixed(1) + "%";
      return n === best ? '<td class="leader"><strong>' + percent + '</strong><span class="sr"> highest rate</span></td>' : '<td>' + percent + '</td>';
    });
    el("summary").insertAdjacentHTML("beforeend",'<tr><th scope="row">' + fmt(b.cap) + ' ' + units + '</th>' + cells.join("") + '</tr>');
    findings.push(winners.length === 3 ? "All three tied at " + fmt(b.cap) :
      winners.map(k=>names[k]).join(" and ") + (winners.length>1 ? " tied for first at " : " led at ") + fmt(b.cap));
    const diffs = b.runs.map(r => r.flood.cutoffs-r.dry.cutoffs);
    paired.push(fmt(b.cap) + ' ' + units + ' (' + [diffs.filter(d=>d<0).length,diffs.filter(d=>d===0).length,diffs.filter(d=>d>0).length].join(' / ') + ')');
    b.runs.forEach((r,i) => planners.forEach(k => {
      const p = k === "greedy" ? b.greedy : r[k];
      const cols = [fmt(b.cap),study.seeds[i],names[k],fmt(study.attainable-p.cutoffs),p.cutoffs,fmt(p.used)+" "+units];
      el("details").insertAdjacentHTML("beforeend","<tr>"+cols.map(v=>"<td>"+v+"</td>").join("")+"</tr>");
    }));
  }
  el("finding").textContent = findings.map(f=>f+" "+units+".").join(" ");
  el("paired").textContent = "Flood-aware wins / ties / losses against dry by budget: " + paired.join(" · ");
}

const draft = {sink:0,event:0,browse:false,page:0};
function showShelter() {
  const route = normalRoutes[draft.sink];
  el("overview").innerHTML = map.preview({index:draft.sink,route});
  el("destination-list").value = draft.sink;
  el("dry-trip").textContent = "Normal trip · "+fmt(route.distance)+" "+units;
}
let previews, previewKey;
function getPreviews() {
  const key = state.budget+"/"+state.run;
  if (key !== previewKey) {
    previews = study.test.map(mask => planners.map(k => shortestRoutes(study,plan(k).roads,mask).map(Boolean)));
    previewKey = key;
  }
  return previews.map((perPlan,event) => {
    const reached = planners.filter((_,i)=>perPlan[i][draft.sink]);
    const kind = reached.length === 3 ? "reach" : reached.length ? "mixed" : "miss";
    const description = kind==="reach" ? "All three planners reach" : kind==="miss" ? "None of the three reach" :
      "Only "+reached.map(k=>names[k]).join(" and ")+" "+(reached.length===1?"reaches":"reach");
    return {event,kind,description};
  });
}
function showFloods() {
  const all = getPreviews();
  let rows;
  if (draft.browse) {
    rows = all.filter(r=>el("filter").value==="all" || r.kind===el("filter").value);
  } else {
    // Preserve the current case, then prefer outcomes different from those already shown.
    rows = [all[draft.event]];
    for (const r of [...all.filter(r=>r.kind==="mixed"),...all]) {
      if (!rows.some(s=>s.description===r.description)) rows.push(r);
      if (rows.length===3) break;
    }
  }
  const size=5, pages=Math.max(1,Math.ceil(rows.length/size));
  draft.page=Math.min(draft.page,pages-1);
  const visible=rows.slice(size*draft.page,size*(draft.page+1));
  el("flood-list").innerHTML=visible.map(r=>'<button data-event="'+r.event+'" aria-pressed="'+(r.event===draft.event)+'">'+map.preview({index:draft.sink,event:r.event})+
    '<span><strong>Test flood '+(r.event+1)+'</strong><small>'+study.test[r.event].length+' closed roads</small><span>'+r.description+'</span></span></button>').join("") ||
    '<p>No floods match this filter for this shelter and run.</p>';
  el("filter-label").hidden=!draft.browse;
  el("browse").textContent=draft.browse?"Show examples":"Browse all floods";
  el("pages").hidden=!draft.browse || pages===1;
  el("prev-page").disabled=draft.page===0;
  el("next-page").disabled=draft.page+1>=pages;
  el("page-count").textContent=(draft.page+1)+" of "+pages;
  el("draft-label").textContent=shelterName(draft.sink)+" · "+fmt(budget().cap)+" "+units+" · Seed "+seed();
  el("chosen").textContent="Selected · Test flood "+(draft.event+1);
  el("use-case").disabled=!visible.some(r=>r.event===draft.event);
}
function pickerStep(floods) {
  el("shelter-step").hidden=floods;
  el("flood-step").hidden=!floods;
  el("picker-title").textContent=floods?"Choose a test flood":"Choose a shelter";
  if (floods) showFloods(); else showShelter();
}
el("change-case").onclick = el("change-test-case").onclick = () => {
  stop();
  if (!state.testing) planning();
  Object.assign(draft,{sink:state.sink,event:state.event,browse:false,page:0});
  el("filter").value="all";
  pickerStep(false);
  el("picker").showModal();
  el("destination-list").focus();
};
el("cancel-case").onclick=()=>el("picker").close();
el("destination-list").onchange=e=>{draft.sink=Number(e.target.value);showShelter();};
el("overview").onclick=e=>{
  const marker=e.target.closest("[data-shelter]");
  if (marker) {draft.sink=Number(marker.dataset.shelter);showShelter();}
};
el("next-step").onclick=()=>{pickerStep(true);el("browse").focus();};
el("back-step").onclick=()=>{draft.page=0;pickerStep(false);el("destination-list").focus();};
el("browse").onclick=()=>{draft.browse=!draft.browse;draft.page=0;showFloods();};
el("filter").onchange=()=>{draft.page=0;showFloods();};
el("prev-page").onclick=()=>{draft.page--;showFloods();};
el("next-page").onclick=()=>{draft.page++;showFloods();};
el("flood-list").onclick=e=>{
  const button=e.target.closest("[data-event]");
  if (!button) return;
  draft.event=Number(button.dataset.event);
  // Keep the example order stable while selecting.
  for (const row of el("flood-list").querySelectorAll("button")) row.setAttribute("aria-pressed",row===button);
  el("chosen").textContent="Selected · Test flood "+(draft.event+1);
  el("use-case").disabled=false;
};
el("use-case").onclick=()=>{
  state.sink=draft.sink;state.event=draft.event;state.frame=-1;
  el("picker").close();
  updateSettings();
  stage(true,true);
};
for (const id of ["planning-extent","testing-extent"]) {
  el(id).onchange = () => {
    fullNetwork = el(id).value === "network";
    for (const other of ["planning-extent","testing-extent"]) el(other).value = el(id).value;
    paintMaps();
  };
}
el("expand-maps").onclick = () => {
  const expanded = el("testing").classList.toggle("maps-expanded");
  el("expand-maps").textContent = expanded ? "Reduce maps" : "Expand maps";
  el("expand-maps").setAttribute("aria-expanded",expanded);
};
const mapResize = new ResizeObserver(paintMaps);
for (const id of ["plan-map","left-map","right-map"]) mapResize.observe(el(id));

overallResults();
updateSettings();
stage(false);
