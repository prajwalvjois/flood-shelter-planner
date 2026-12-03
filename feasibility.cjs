// Feasibility pilot. Run with: node feasibility.cjs
// Add --junction for the fixed-street adaptation of Houbraken et al. (2013), §3.2.
// Source: https://github.com/bstabler/TransportationNetworks/tree/master/SiouxFalls
// The benchmark is stylized. Its length units and our simulated floods are illustrative.
"use strict";
const assert = require("node:assert/strict");
const rawRoads = [[1,2,6],[1,3,4],[2,6,5],[3,4,4],[3,12,4],[4,5,2],[4,11,6],[5,6,4],[5,9,5],[6,8,2],[7,8,3],[7,18,2],[8,9,10],[8,16,5],[9,10,3],[10,11,5],[10,15,6],[10,16,4],[10,17,8],[11,12,6],[11,14,4],[12,13,3],[13,24,4],[14,15,5],[14,23,4],[15,19,3],[15,22,3],[16,17,2],[16,18,3],[17,19,2],[18,20,4],[19,20,4],[20,21,6],[20,22,5],[21,22,2],[21,24,3],[22,23,4],[23,24,2]];
const coordinates = [[-96.77041974,43.61282792],[-96.71125063,43.60581298],[-96.77430341,43.5729616],[-96.74716843,43.56365362],[-96.73156909,43.56403357],[-96.71164389,43.58758553],[-96.69342281,43.5638436],[-96.71138171,43.56232379],[-96.73124137,43.54859634],[-96.73143801,43.54527088],[-96.74684071,43.54413068],[-96.78013678,43.54394065],[-96.79337655,43.49070718],[-96.75103549,43.52930613],[-96.73150355,43.52940117],[-96.71138171,43.54674361],[-96.71138171,43.54128009],[-96.69407825,43.54674361],[-96.71131617,43.52959125],[-96.71118508,43.5153335],[-96.7309792,43.51048509],[-96.73124137,43.51485818],[-96.75090441,43.51485818],[-96.74920028,43.50316422]];
const roads = rawRoads.map(([u, v, length]) => ({u:u-1, v:v-1, length}));
const depot = 9; // Node 10 in the published 1-based data.
const shelters = [1, 4, 7, 12, 15, 18, 21, 24].map(i => i-1);
const n = coordinates.length;
const all = new Set(roads.keys());
const dry = new Set();
const adjacency = Array.from({length:n}, () => []);
roads.forEach(({u,v}, i) => {
  adjacency[u].push([v,i]);
  adjacency[v].push([u,i]);
});
function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function getReach(selected, closed) {
  const queue = [depot], reached = new Set(queue);
  for (let k = 0; k < queue.length; k++) {
    for (const [next,i] of adjacency[queue[k]]) {
      if (!reached.has(next) && selected.has(i) && !closed.has(i)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  return reached;
}
function sumLength(ids) {
  return [...ids].reduce((sum,i) => sum + roads[i].length, 0);
}
function backbone() {
  const dist = Array(n).fill(Infinity), prev = Array(n), seen = new Set();
  dist[depot] = 0;
  while (seen.size < n) {
    let u = -1;
    for (let j = 0; j < n; j++) if (!seen.has(j) && (u < 0 || dist[j] < dist[u])) u = j;
    seen.add(u);
    for (const [v,i] of adjacency[u]) {
      const alt = dist[u] + roads[i].length;
      if (alt < dist[v]) { dist[v] = alt; prev[v] = [u,i]; }
    }
  }
  const selected = new Set();
  for (let s of shelters) {
    while (s !== depot) {
      const [parent,i] = prev[s];
      selected.add(i);
      s = parent;
    }
  }
  return selected;
}
// Each synthetic local event closes the 2, 3, or 4 closest road midpoints to a point.
// Split by distinct road sets so no test closure is replayed from training.
function events() {
  const rng = random(20261202), unique = new Map();
  const xs = coordinates.map(p=>p[0]), ys = coordinates.map(p=>p[1]);
  const mid = roads.map(({u,v})=>[(xs[u]+xs[v])/2, (ys[u]+ys[v])/2]);
  for (let trial = 0; trial < 6000; trial++) {
    const x = Math.min(...xs) + rng() * (Math.max(...xs) - Math.min(...xs));
    const y = Math.min(...ys) + rng() * (Math.max(...ys) - Math.min(...ys));
    const k = 2 + Math.floor(rng()*3);
    const ids = [...all].sort((a,b) => {
      const d = i => ((mid[i][0]-x)*Math.cos(y*Math.PI/180))**2 + (mid[i][1]-y)**2;
      return d(a)-d(b);
    }).slice(0,k).sort((a,b)=>a-b);
    unique.set(ids.join(","),new Set(ids));
  }
  const masks = [...unique.values()];
  for (let i=masks.length-1; i>0; i--) {
    const j = Math.floor(rng()*(i+1));
    [masks[i],masks[j]] = [masks[j],masks[i]];
  }
  return {train:masks.slice(0,Math.floor(masks.length/2)), test:masks.slice(Math.floor(masks.length/2))};
}
function solve(matrix, rhs) {
  // The depot is the reference pressure. The reduced connected Laplacian is positive definite.
  const m = rhs.length;
  for (let p=0;p<m;p++) {
    const pivot = matrix[p][p];
    assert(pivot > 1e-12);
    for (let r=p+1;r<m;r++) {
      const factor = matrix[r][p]/pivot;
      if (!factor) continue;
      for (let c=p+1;c<m;c++) matrix[r][c] -= factor*matrix[p][c];
      rhs[r] -= factor*rhs[p];
    }
  }
  for (let p=m-1;p>=0;p--) {
    for (let c=p+1;c<m;c++) rhs[p] -= matrix[p][c]*rhs[c];
    rhs[p] /= matrix[p][p];
  }
  return rhs;
}
function flows(D, closed, sink, via) {
  const component = getReach(all, closed);
  if (!component.has(sink)) return null;
  const nodes = [...component].filter(i=>i!==depot);
  const index = new Map(nodes.map((v,i)=>[v,i]));
  const matrix = nodes.map(()=>new Float64Array(nodes.length));
  const rhs = new Float64Array(nodes.length);
  if (via) {
    // Eq. 10 estimates the flow through the chosen junction by making both
    // endpoints supply it. The depot remains the reference pressure.
    rhs[index.get(sink)] = via.amount;
    rhs[index.get(via.junction)] = -2 * via.amount;
  } else {
    rhs[index.get(sink)] = -1;
  }
  for (const [i,{u,v,length}] of roads.entries()) {
    if (closed.has(i) || !component.has(u)) continue;
    const g = D[i]/length, a=index.get(u), b=index.get(v);
    if (a!==undefined) matrix[a][a] += g;
    if (b!==undefined) matrix[b][b] += g;
    if (a!==undefined && b!==undefined) { matrix[a][b] -= g; matrix[b][a] -= g; }
  }
  const pressure = solve(matrix,rhs), balance = new Float64Array(n);
  function value(u) { return u===depot ? 0 : pressure[index.get(u)]; }
  const q = roads.map(({u,v,length},i)=>{
    if (closed.has(i) || !component.has(u)) return 0;
    const f = D[i]*(value(u)-value(v))/length;
    balance[u]+=f; balance[v]-=f;
    return Math.abs(f);
  });
  const expected = new Float64Array(n);
  expected[depot] = via?.amount ?? 1;
  expected[sink] = via?.amount ?? -1;
  if (via) expected[via.junction] = -2 * via.amount;
  for (let u = 0; u < n; u++) {
    assert(Math.abs(balance[u] - expected[u]) < 1e-7);
  }
  return q;
}

const junctionSettings = {
  threshold: 0.5,
  bypassBonus: 2,
  exponent: 1.4,
  step: 0.01,
  rounds: 10_000
};

function junctionReinforcement(D, closed, sink, q) {
  const throughNode = new Float64Array(n);
  roads.forEach(({u, v}, i) => {
    throughNode[u] += 0.5 * q[i];
    throughNode[v] += 0.5 * q[i];
  });
  let junction = -1;
  let through = junctionSettings.threshold;
  for (let node = 0; node < n; node++) {
    if (node !== depot && node !== sink && throughNode[node] > through) {
      junction = node;
      through = throughNode[node];
    }
  }
  const bypass = 1 - through;
  // There is no flow to rescale if all available flow must use this junction.
  if (junction < 0 || bypass <= 1e-8) return null;

  const estimate = flows(D, closed, sink, {junction, amount: through});
  const mainScale = junctionSettings.threshold / through;
  const bypassScale = junctionSettings.bypassBonus * (1 - junctionSettings.threshold) / bypass;
  return q.map((actual, i) => {
    // Treat Eq. 10's result as an estimate of a share of each road's flow.
    // Bound that share by observed flow so the remaining share is nonnegative.
    const viaJunction = Math.min(actual, estimate[i]);
    return mainScale * viaJunction + bypassScale * (actual - viaJunction);
  });
}

function trainTubes(closures, seed, useJunctionRule, observe) {
  const D = roads.map(()=>1);
  const demand = random(seed), weather = random(seed+900);
  let stimulated = 0;
  let disconnected = 0;
  let flooded = 0;
  const rounds = useJunctionRule ? junctionSettings.rounds : 800;
  for (let t=0; t<rounds; t++) {
    const s = shelters[Math.floor(demand()*shelters.length)];
    const mask = closures.length && weather()<0.4 ? Math.floor(weather()*closures.length) : -1;
    const closed = mask < 0 ? dry : closures[mask];
    if (observe) observe(seed, Boolean(closures.length), s, mask);
    if (closed.size) flooded++;
    const q = flows(D,closed,s);
    if (!q) {
      disconnected++;
      continue;
    }
    const reinforced = useJunctionRule ? junctionReinforcement(D, closed, s, q) : null;
    if (reinforced) stimulated++;
    const signalFlow = reinforced ?? q;
    for (let i=0;i<D.length;i++) {
      const signal = Math.pow(signalFlow[i], useJunctionRule ? junctionSettings.exponent : 1.2);
      const target = (useJunctionRule ? 2 : 1) * signal / (1 + signal);
      const step = useJunctionRule ? junctionSettings.step : 0.025;
      D[i] = Math.max(0.001, D[i] + step * (target - D[i]));
    }
  }
  return {D, stimulated, disconnected, flooded};
}
// Both tube variants start with identical dry shortest routes. Conductivities rank complete
// bypass paths between backbone nodes. This extraction keeps every shelter connected in dry runs.
function bypasses(selected,budget) {
  const inPlan = getReach(selected,dry), paths=[];
  function walk(start,u,visited,path,length) {
    if (path.length && inPlan.has(u)) {
      if (u>start) paths.push({path:[...path],length});
      return;
    }
    for (const [v,i] of adjacency[u]) {
      const len=length+roads[i].length;
      if (selected.has(i)||visited.has(v)||len>budget) continue;
      visited.add(v); path.push(i);
      walk(start,v,visited,path,len);
      visited.delete(v); path.pop();
    }
  }
  for (const u of inPlan) walk(u,u,new Set([u]),[],0);
  return paths;
}
function served(plan,scenarios) {
  let total=0;
  for (const closed of scenarios) {
    const reached=getReach(plan,closed);
    total+=shelters.filter(s=>reached.has(s)).length;
  }
  return total;
}
function design(base,cap,D,training) {
  const selected=new Set(base);
  for (;;) {
    const options=bypasses(selected,cap-sumLength(selected));
    if (!options.length) break;
    const before=D?0:served(selected,training);
    for (const opt of options) {
      if (D) {
        opt.score=opt.path.reduce((sum,i)=>sum+D[i]*roads[i].length,0)/opt.length;
      } else {
        const after=served(new Set([...selected,...opt.path]),training);
        opt.score=(after-before)/opt.length;
      }
    }
    options.sort((a,b)=>b.score-a.score||a.length-b.length);
    for (const i of options[0].path) selected.add(i);
  }
  assert(sumLength(selected)<=cap);
  assert.equal(served(selected,[dry]),shelters.length);
  return selected;
}
function runPilot(useJunctionRule, report = false, observe) {
  const {train,test}=events(), base=backbone();
  const attainable=served(all,test);
  const predictions=Array.from({length:5},(_,i)=>({
    dry:trainTubes([],51+i,useJunctionRule,observe), flood:trainTubes(train,51+i,useJunctionRule,observe)
  }));
  if (report) console.log({junctions:n,roads:roads.length,shelters:shelters.length,train:train.length,test:test.length,
    attainable,totalCases:test.length*shelters.length,baseLength:sumLength(base),
    avoidableWithOnlyShortestRoutes:attainable-served(base,test),totalRoadLength:sumLength(all)});
  if (useJunctionRule) {
  const counts = key => Object.fromEntries(["stimulated", "disconnected", "flooded"].map(
    field => [field, predictions.reduce((total, pair) => total + pair[key][field], 0)]
  ));
  for (const pair of predictions) {
    assert(pair.dry.stimulated > 0 && pair.flood.stimulated > 0);
    assert(pair.flood.flooded > 0 && pair.dry.flooded === 0);
  }
    if (report) console.log({roundsPerRun:junctionSettings.rounds, dry:counts("dry"), flood:counts("flood")});
  }
  function summarize(plan) {
    return {used:sumLength(plan),avoidable:attainable-served(plan,test)};
  }
  const budgets=[12,24,36].map(spare=>{
    const cap=sumLength(base)+spare;
    const greedy=design(base,cap,null,train);
    const runs=predictions.map(({dry,flood})=>({
      dry:[...design(base,cap,dry.D,train)], flood:[...design(base,cap,flood.D,train)]
    }));
    if (report) {
      const results=runs.map(({dry,flood})=>({dry:summarize(new Set(dry)),flood:summarize(new Set(flood))}));
      console.log(JSON.stringify({cap,greedy:summarize(greedy),results}));
    }
    return {cap,greedy:[...greedy],runs};
  });
  return {coordinates,roads,depot,shelters,base:[...base],test:test.map(s=>[...s]),budgets};
}
module.exports = {runPilot, events, network:{coordinates,roads,depot,shelters}};
if (require.main === module) runPilot(process.argv.includes("--junction"), true);
