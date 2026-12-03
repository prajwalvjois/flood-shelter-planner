// Independent reference for the Python parity check. No files are written.
"use strict";
const {createHash} = require("node:crypto");
const {events, runPilot} = require("../feasibility.cjs");
const sequences = new Map();
const pilot = runPilot(true, false, (seed, wet, sink, mask) => {
  const key = seed + (wet ? "/flood" : "/dry");
  if (!sequences.has(key)) sequences.set(key, createHash("sha256"));
  sequences.get(key).update(sink + "," + mask + "\n");
});
const practice = events().train.map(mask => [...mask]);
const hashes = Object.fromEntries([...sequences].map(([key, hash]) => [key, hash.digest("hex")]));
process.stdout.write(JSON.stringify({pilot, practice, hashes}));
