"use strict";
// Independent check: the page's routing code must reproduce every saved test outcome.
// node final/verify.cjs
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "Flood Shelters Final Demo.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const ctx = {console};
vm.createContext(ctx);
vm.runInContext(scripts[0] + ";this.DEMO_DATA = DEMO_DATA;", ctx);
// Pull only the pure routing helpers out of the app script (everything before the SVG section).
const app = scripts[1];
const helpers = app.slice(app.indexOf("function pathD"), app.indexOf("/* ---------- road chains"));
vm.runInContext(helpers + ";this.H = {prep, shortest, trace, allowedMask, planRoads, lengthOf};", ctx);
const {H, DEMO_DATA: D} = ctx;
let checked = 0, routes = 0, codes = 0;
for (const [name, c] of Object.entries(D.cities)) {
  const S = c.shelters.length, all = c.roads.map((_, i) => i);
  c.test.floods.forEach((fl, f) => {
    const full = H.shortest(c, H.allowedMask(c, all, fl.closed));
    for (let s = 0; s < S; s++) {
      const want = c.test.fullM[f * S + s], got = full.dist[c.shelters[s]];
      if ((want ?? Infinity) !== got) throw new Error(`${name} full-map flood ${f} shelter ${s}: ${want} vs ${got}`);
    }
    for (const key of Object.keys(c.plans)) {
      const roads = H.planRoads(c, key), set = new Set(roads), closed = new Set(fl.closed);
      const res = H.shortest(c, H.allowedMask(c, roads, fl.closed));
      for (let s = 0; s < S; s++) {
        const node = c.shelters[s], want = c.test.metres[key][f * S + s], got = res.dist[node];
        if ((want ?? Infinity) !== got) throw new Error(`${name} ${key} flood ${f} shelter ${s}: ${want} vs ${got}`);
        const code = c.test.fullM[f * S + s] === null ? "x" : want === null ? "m" : "d";
        if (c.test.outcomes[key][f * S + s] !== code) throw new Error(`outcome code ${name} ${key} ${f} ${s}`);
        codes++;
        if (want !== null) {
          // route must be continuous, start at depot, end at shelter, use only open prepared roads
          const path = H.trace(c, res, node);
          let at = c.depot, len = 0;
          for (const e of path) {
            if (!set.has(e) || closed.has(e)) throw new Error("route uses a forbidden road");
            const r = c.roads[e];
            if (r[0] !== at && r[1] !== at) throw new Error("route is not continuous");
            at = r[0] === at ? r[1] : r[0]; len += r[2];
          }
          if (at !== node || len !== want) throw new Error("route endpoint/length mismatch");
          routes++;
        }
        checked++;
      }
    }
  });
  // plan sanity: within budget, base kept
  for (const [key, p] of Object.entries(c.plans)) {
    const used = H.lengthOf(c, H.planRoads(c, key));
    if (used !== p.used || used > p.cap) throw new Error(`plan length ${key}`);
  }
}
console.log(`verify OK: ${checked} plan outcomes, ${routes} drawn routes audited, ${codes} outcome codes`);
