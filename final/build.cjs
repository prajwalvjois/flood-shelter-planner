"use strict";
// Build the single-file offline demo: node final/build.cjs
const fs = require("node:fs");
const path = require("node:path");
const here = (...p) => path.join(__dirname, ...p);
const read = p => fs.readFileSync(p, "utf8");
const data = read(here("data.json"));
JSON.parse(data);
const page = read(here("src", "layout.html"))
  .replace("/* BADGE */", () => "data:image/png;base64," + fs.readFileSync(here("..", ".deck-build", "rv-logo.png")).toString("base64"))
  .replace("/* STYLES */", () => read(here("src", "style.css")))
  .replace("/* DATA */", () => "const DEMO_DATA = " + data.replace(/</g, "\u003c") + ";")
  .replace("/* APP */", () => read(here("src", "app.js")));
const out = here("Flood Shelters Final Demo.html");
fs.writeFileSync(out, page);
console.log("Wrote", out, (page.length / 1e6).toFixed(2), "MB");
