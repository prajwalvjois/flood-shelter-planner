// Audit the shipped viewer's route finder against independent edge relaxation.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const local = process.argv.includes("--velachery");
const page = fs.readFileSync(path.join(__dirname, local ? "../district/Velachery Flood Study.html" : "Flood Relief Planner.html"), "utf8");
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const data = require(local ? "../district/experiment.json" : "./benchmark.json");
assert.equal(scripts.length, 4);
const packed = JSON.parse(scripts[0].replace(/^const study = /, "").replace(/;$/, ""));
const examples = packed.locality?.examples;
if (local) delete packed.locality.examples;
assert.deepEqual(packed, data);
assert.equal(scripts[1], fs.readFileSync(path.join(__dirname, "routing.js"), "utf8"));
assert.equal(scripts[2], fs.readFileSync(path.join(__dirname, "map.js"), "utf8"));
assert.equal(scripts[3], fs.readFileSync(path.join(__dirname, "viewer.js"), "utf8"));
for (const script of scripts) new vm.Script(script);
assert.doesNotMatch(page, /<(?:script|link|img)\b[^>]*(?:src|href)="(?:https?:|\/\/)/i);
const {shortestRoutes} = require("./routing.js");
const all = data.roads.map((_, i) => i);
let checked = 0, reachable = 0;
function audit(selected, mask) {
  const open = selected.filter(id => !mask.includes(id));
  const dist = Array(data.coordinates.length).fill(Infinity);
  dist[data.depot] = 0;
  for (let iteration = 1; iteration < dist.length; iteration++) {
    let changed = false;
    for (const id of open) {
      const {u, v, length} = data.roads[id];
      if (dist[u] + length < dist[v]) { dist[v] = dist[u] + length; changed = true; }
      if (dist[v] + length < dist[u]) { dist[u] = dist[v] + length; changed = true; }
    }
    if (!changed) break;
  }
  const routes = shortestRoutes(data, selected, mask);
  routes.forEach((r, i) => {
    checked++;
    const sink = data.shelters[i];
    assert.equal(r?.distance ?? Infinity, dist[sink]);
    if (!r) return;
    reachable++;
    assert.equal(r.nodes[0], data.depot);
    assert.equal(r.nodes.at(-1), sink);
    assert.equal(new Set(r.nodes).size, r.nodes.length);
    assert.equal(r.nodes.length, r.roads.length + 1);
    let length = 0;
    r.roads.forEach((id, step) => {
      assert(open.includes(id));
      const {u, v, length:cost} = data.roads[id];
      const [from, to] = r.nodes.slice(step, step+2);
      assert((u === from && v === to) || (v === from && u === to));
      length += cost;
    });
    assert.equal(r.distance, length);
  });
  return routes.filter(Boolean).length;
}
const fullCounts = data.test.map(mask => audit(all, mask));
assert.equal(fullCounts.reduce((a,b) => a+b, 0), data.attainable);
audit(all, []);
audit(data.base, []);
if (local) {
  for (const [kind, [b, event, sink]] of Object.entries(examples)) {
    const pair = data.budgets[b].runs[0];
    const dry = shortestRoutes(data, pair.dry.roads, data.test[event])[sink];
    const wet = shortestRoutes(data, pair.flood.roads, data.test[event])[sink];
    assert(kind === "wet" ? wet && !dry : kind === "dry" ? dry && !wet :
      dry && wet && dry.distance === wet.distance);
  }
}
for (const budget of data.budgets) {
  for (const p of [budget.greedy, ...budget.runs.flatMap(r => [r.dry,r.flood])]) {
    assert.equal(audit(p.roads, []), data.shelters.length);
    const cutoffs = data.test.reduce((n, mask, i) => n + fullCounts[i] - audit(p.roads, mask), 0);
    assert.equal(cutoffs, p.cutoffs);
  }
}
console.log(checked + " route outcomes passed, including " + reachable +
  " continuous shortest routes. All cutoff totals agree with Python. Packaged scripts and data match.");
