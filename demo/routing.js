"use strict";

// Strict relaxation and ascending node order also fix how equal-length paths are displayed.
function shortestRoutes(network, selected, closed) {
  const n = network.coordinates.length;
  const edges = new Set(selected);
  const blocked = new Set(closed);
  const neighbours = Array.from({length:n}, () => []);
  network.roads.forEach(({u, v, length}, id) => {
    if (edges.has(id) && !blocked.has(id)) {
      neighbours[u].push({v, id, length});
      neighbours[v].push({v:u, id, length});
    }
  });
  const distances = Array(n).fill(Infinity);
  const previous = Array(n);
  const done = new Set();
  distances[network.depot] = 0;
  while (true) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!done.has(i) && distances[i] < best) {
        best = distances[i];
        u = i;
      }
    }
    if (u < 0) break;
    done.add(u);
    for (const {v, id, length} of neighbours[u]) {
      if (best + length < distances[v]) {
        distances[v] = best + length;
        previous[v] = {node:u, edge:id};
      }
    }
  }
  return network.shelters.map(sink => {
    if (!Number.isFinite(distances[sink])) return null;
    const nodes = [sink], roads = [];
    let v = sink;
    while (v !== network.depot) {
      roads.push(previous[v].edge);
      v = previous[v].node;
      nodes.push(v);
    }
    return {distance:distances[sink], nodes:nodes.reverse(), roads:roads.reverse()};
  });
}
if (typeof module !== "undefined") module.exports = {shortestRoutes};
