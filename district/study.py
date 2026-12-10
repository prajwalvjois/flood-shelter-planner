"""Freeze the locality study inputs, then run the three planners on that design."""
import argparse
import hashlib
import heapq
import json
import math
import sys
from time import perf_counter

import numpy as np

from prepare import CENTER, CORE, DEG, HERE, MX, write, xy

sys.path.insert(0, str(HERE.parent / "engine"))
from benchmark import Network, Random, build

N_MASKS = 96
MAX_BYPASS_M = 500


class LocalNetwork(Network):
    def bypasses(self, plan, spare):
        """One shortest unused-road bypass per endpoint pair, capped at 500 m.

        Reaching an existing plan node terminates that branch. The candidate rule is
        identical for all planners. Positive lengths give simple predecessor paths.
        """
        inside = set(self.reached(plan))
        limit = min(MAX_BYPASS_M, spare)
        for start in sorted(inside):
            distance, prev, queue = {start:0}, {}, [(0,start)]
            while queue:
                cost, u = heapq.heappop(queue)
                if cost != distance[u]:
                    continue
                if u != start and u in inside:
                    if u > start:
                        path = []
                        while u != start:
                            u, edge = prev[u]
                            path.append(edge)
                        yield path[::-1], cost
                    continue
                for v, edge in self.adj[u]:
                    alt = cost + self.length[edge].item()
                    if edge not in plan and alt <= limit and alt < distance.get(v, math.inf):
                        distance[v], prev[v] = alt, (u, edge)
                        heapq.heappush(queue, (alt,v))


def digest(name):
    return hashlib.sha256((HERE/name).read_bytes()).hexdigest()


def geometry():
    return [f["geometry"]["coordinates"] for f in json.loads((HERE/"roads.geojson").read_text())["features"]]


class Footprints:
    # Distance from the circle centre to each mapped polyline segment, in local metres.
    def __init__(self, lines, project=xy):
        starts, ends, roads = [], [], []
        for i, line in enumerate(lines):
            for a, b in zip(line, line[1:]):
                starts.append(project(a))
                ends.append(project(b))
                roads.append(i)
        self.starts = np.array(starts)
        self.delta = np.array(ends) - self.starts
        self.length2 = (self.delta**2).sum(axis=1)
        self.roads = np.array(roads)

    def mask(self, x, y, radius):
        offset = np.array((x,y)) - self.starts
        t = np.clip((offset*self.delta).sum(axis=1)/self.length2, 0, 1)
        inside = ((offset-t[:,None]*self.delta)**2).sum(axis=1) <= radius**2
        return tuple(np.unique(self.roads[inside]).tolist())


def scenarios(lines):
    footprints = Footprints(lines)
    rng = Random(20261202)
    records = {}
    for _ in range(20000):
        x, y = (2*rng.draw()-1)*CORE, (2*rng.draw()-1)*CORE
        radius = (90,150,210)[int(3*rng.draw())]
        mask = footprints.mask(x, y, radius)
        if mask and mask not in records:
            records[mask] = dict(closed=mask, center=[CENTER[0]+x/MX,CENTER[1]+y/DEG], radiusM=radius)
        if len(records) == 2*N_MASKS:
            break
    if len(records) != 2*N_MASKS:
        raise ValueError("Insufficient distinct flood masks")
    shuffled = list(records.values())
    for i in range(len(shuffled)-1, 0, -1):
        j = int(rng.draw()*(i+1))
        shuffled[i], shuffled[j] = shuffled[j], shuffled[i]
    return shuffled[:N_MASKS], shuffled[N_MASKS:]


def freeze(net):
    practice, test = scenarios(geometry())
    base = net.used(net.base())
    config = dict(networkSHA256=digest("network.json"), geometrySHA256=digest("roads.geojson"),
                  baseM=base, capsM=[10*round(base*f/10) for f in (1.25,1.5,1.75)],
                  maxBypassM=MAX_BYPASS_M, seeds=list(range(51,56)), rounds=10000,
                  eventSeed=20261202, practice=practice, test=test)
    write("design.json", config)
    print("Frozen", base, config["capsM"], len(practice), len(test), digest("design.json"))


def run(net, check_repeat=False):
    cfg = json.loads((HERE/"design.json").read_text())
    assert cfg["networkSHA256"] == digest("network.json") and cfg["geometrySHA256"] == digest("roads.geojson")
    assert cfg["maxBypassM"] == MAX_BYPASS_M
    split = [[tuple(e["closed"]) for e in cfg[key]] for key in ("practice","test")]
    timing = dict(sparseSolves=0., detourSelection=0.)
    start = perf_counter()
    bundle = build(net, timing, split=split, caps=cfg["capsM"])
    timing["engineTotal"] = perf_counter()-start
    assert bundle["seeds"] == cfg["seeds"] and bundle["rounds"] == cfg["rounds"]
    assert bundle["baseLength"] == cfg["baseM"] and bundle["eventSeed"] == cfg["eventSeed"]
    bundle["locality"] = dict(name="Velachery", unit="m", geometry=geometry(),
        footprints={k:[{p:record[p] for p in ("center","radiusM")} for record in cfg[k]]
                    for k in ("practice","test")}, designSHA256=digest("design.json"))
    if check_repeat:
        repeated = json.dumps(bundle, separators=(",", ":"), allow_nan=False).encode("utf-8")
        if hashlib.sha256(repeated).hexdigest() != digest("experiment.json"):
            raise ValueError("Repeat differs from the frozen experiment")
        print("Repeat matched the complete frozen experiment byte for byte.")
    else:
        write("experiment.json", bundle)
        write("timings.json", timing)
    for b in bundle["budgets"]:
        print(b["cap"], "conventional", b["greedy"]["cutoffs"], "dry/flood",
              [(r["dry"]["cutoffs"],r["flood"]["cutoffs"]) for r in b["runs"]])
    print(timing)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--freeze", action="store_true", help="Generate the design before scoring")
    parser.add_argument("--check-repeat", action="store_true", help="Retrain and compare without replacing the export")
    args = parser.parse_args()
    net = LocalNetwork.load(HERE/"network.json")
    if args.freeze:
        freeze(net)
    else:
        run(net, args.check_repeat)
