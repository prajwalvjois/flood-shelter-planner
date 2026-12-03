"use strict";
const fs = require("node:fs");
const path = require("node:path");
const local = process.argv.includes("--velachery");
const read = name => fs.readFileSync(path.join(__dirname,name),"utf8");
const data = JSON.parse(read(local ? "../district/experiment.json" : "benchmark.json"));
if (local) {
  const {shortestRoutes} = require("./routing.js");
  const examples = {};
  // Choose illustrative cases only after scoring, keeping the first paired seed fixed.
  for (const b of [2,1,0]) {
    const pair = data.budgets[b].runs[0];
    for (const [event, mask] of data.test.entries()) {
      const dry = shortestRoutes(data, pair.dry.roads, mask);
      const wet = shortestRoutes(data, pair.flood.roads, mask);
      for (let s = 0; s < dry.length; s++) {
        const kind = wet[s] && !dry[s] ? "wet" : dry[s] && !wet[s] ? "dry" :
          dry[s] && wet[s]?.distance === dry[s].distance ? "tie" : null;
        if (kind && !examples[kind]) examples[kind] = [b,event,s];
      }
    }
  }
  data.locality.examples = examples;
}
let page = read("layout.html")
  .replace("/* BADGE */", () => "data:image/png;base64," + fs.readFileSync(path.join(__dirname,"../.deck-build/rv-logo.png")).toString("base64"))
  .replace("/* STYLES */", () => read("style.css"))
  .replace("/* PILOT */", () => "const study = " + JSON.stringify(data).replace(/</g,"\\u003c") + ";")
  .replace("/* ROUTING */", () => read("routing.js"))
  .replace("/* MAP */", () => read("map.js"))
  .replace("/* VIEWER */", () => read("viewer.js"));
if (local) {
  page = page.replace("<body>",'<body class="local-study">')
    .replace("Sioux Falls &nbsp;/&nbsp; Road network study","Velachery, Chennai &nbsp;/&nbsp; Road network study")
    .replace("Sioux Falls benchmark","Velachery · OpenStreetMap street study")
    .replace("Hypothetical shelters, two-way roads and synthetic closures. Distances use illustrative road-length units. The map is schematic.",
      "Hypothetical facilities on the largest connected set of eligible two-way streets. Distances are in metres. Shaded circles are simulated floods. Road data © OpenStreetMap contributors, ODbL 1.0.")
    .replace("https://github.com/bstabler/TransportationNetworks/tree/master/SiouxFalls","https://www.openstreetmap.org/copyright")
    .replace(">Network source<",">Map licence and attribution<")
    .replace("<title>Keeping Flood Shelters Supplied", "<title>Velachery · Keeping Flood Shelters Supplied");
}
fs.writeFileSync(path.join(__dirname,local ? "../district/Velachery Flood Study.html" : "Flood Relief Planner.html"),page);
