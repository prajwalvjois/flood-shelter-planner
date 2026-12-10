"""Rebuild the fixed-street benchmark and its sampled planning replay."""
import argparse
import hashlib
import heapq
import json
import math
import subprocess
from pathlib import Path
from tempfile import NamedTemporaryFile
from time import perf_counter

import numpy as np
from scipy.sparse import csc_matrix
from scipy.sparse.linalg import splu

ROOT = Path(__file__).resolve().parents[1]
SEEDS = range(51, 56)
ROUNDS = 10_000
# For each destination, record the first matching round after each threshold.
# Alternating dry and wet frames exposes the changing conditions on a single map.
SAMPLES = (1, 2, 15, 40, 90, 200, 500, 1500, 4000, 8000, 9900)


class Random:
    def __init__(self, seed):
        self.state = seed

    def draw(self):
        self.state = (1664525 * self.state + 1013904223) % 2**32
        return self.state / 2**32


class Network:
    def __init__(self, data):
        self.map = data
        self.depot = data["depot"]
        self.shelters = data["shelters"]
        self.n = len(data["coordinates"])
        self.u, self.v, self.length = np.array(
            [(r["u"], r["v"], r["length"]) for r in data["roads"]]
        ).T
        self.u = self.u.astype(int)
        self.v = self.v.astype(int)
        self.all = set(range(len(self.u)))
        self.adj = [[] for _ in range(self.n)]
        for i, (u, v) in enumerate(zip(self.u.tolist(), self.v.tolist())):
            self.adj[u].append((v, i))
            self.adj[v].append((u, i))

    @classmethod
    def load(cls, path):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        points, roads = data["coordinates"], data["roads"]
        def number(x):
            return type(x) in (int, float) and math.isfinite(x)

        def node(x):
            return type(x) is int and 0 <= x < len(points)

        if not points or any(len(p) != 2 or not all(map(number, p))
                             or abs(p[0]) > 180 or abs(p[1]) > 90 for p in points):
            raise ValueError("Coordinates must be finite [longitude, latitude] pairs")
        if not node(data["depot"]) or not data["shelters"] or any(
            not node(s) or s == data["depot"] for s in data["shelters"]
        ) or len(set(data["shelters"])) != len(data["shelters"]):
            raise ValueError("Use a valid depot and distinct shelter node indices")
        for r in roads:
            if (not node(r["u"]) or not node(r["v"]) or r["u"] == r["v"]
                    or not number(r["length"]) or r["length"] <= 0):
                raise ValueError("Each two-way road needs two distinct nodes and positive length")
        if not roads:
            raise ValueError("Supply a connected road network")
        net = cls({k:data[k] for k in ("coordinates", "roads", "depot", "shelters")})
        if len(net.reached(net.all)) != net.n:
            raise ValueError("The dry eligible network must be connected")
        return net

    def reached(self, plan, closed=()):
        queue = [self.depot]
        seen = {self.depot}
        for u in queue:
            for v, edge in self.adj[u]:
                if v not in seen and edge in plan and edge not in closed:
                    seen.add(v)
                    queue.append(v)
        return queue

    def routes(self, plan, closed=()):
        dist = [math.inf] * self.n
        prev = [None] * self.n
        dist[self.depot] = 0
        queue = [(0, self.depot)]
        while queue:
            cost, u = heapq.heappop(queue)
            if cost != dist[u]:
                continue
            for v, edge in self.adj[u]:
                alt = cost + self.length[edge].item()
                if edge in plan and edge not in closed and alt < dist[v]:
                    dist[v], prev[v] = alt, (u, edge)
                    heapq.heappush(queue, (alt, v))
        return dist, prev

    def base(self):
        _, prev = self.routes(self.all)
        edges = {}
        for u in self.shelters:
            while u != self.depot:
                u, edge = prev[u]
                edges[edge] = None
        return list(edges)

    def served(self, plan, masks):
        return sum(len(set(self.reached(plan, mask)).intersection(self.shelters)) for mask in masks)

    def used(self, plan):
        return self.length[list(plan)].sum().item()

    def bypasses(self, plan, spare):
        starts = self.reached(plan)
        inside = set(starts)

        def walk(start, u, seen, path, cost):
            if path and u in inside:
                if u > start:
                    yield path, cost
                return
            for v, edge in self.adj[u]:
                new_cost = cost + self.length[edge].item()
                if edge not in plan and v not in seen and new_cost <= spare:
                    yield from walk(start, v, seen | {v}, path + [edge], new_cost)

        for start in starts:
            yield from walk(start, start, {start}, [], 0)

    def design(self, base, cap, strength, practice):
        selected = list(base)
        while True:
            plan = set(selected)
            options = self.bypasses(plan, cap - self.used(plan))
            before = self.served(plan, practice) if strength is None else 0

            def rank(option):
                path, cost = option
                if strength is None:
                    signal = self.served(plan.union(path), practice) - before
                else:
                    signal = sum(strength[i] * self.length[i] for i in path)
                return signal / cost, -cost

            best = max(options, key=rank, default=None)
            if best is None:
                return selected
            selected.extend(best[0])


def events(net):
    rng = Random(20261202)
    points = np.array(net.map["coordinates"])
    low = points.min(axis=0)
    width = points.max(axis=0) - low
    mid = (points[net.u] + points[net.v]) / 2
    masks = {}
    for _ in range(6000):
        x, y = low + width * [rng.draw(), rng.draw()]
        k = 2 + int(rng.draw() * 3)
        distance = ((mid[:, 0] - x) * math.cos(math.radians(y)))**2 + (mid[:, 1] - y)**2
        ids = np.argsort(distance, kind="stable")[:k].tolist()
        masks[tuple(sorted(ids))] = None
    masks = list(masks)
    for i in range(len(masks) - 1, 0, -1):
        j = int(rng.draw() * (i + 1))
        masks[i], masks[j] = masks[j], masks[i]
    half = len(masks) // 2
    if not half:
        raise ValueError("The map yields too few distinct closures for a practice/test split")
    return masks[:half], masks[half:]


class OpenNetwork:
    """Cache the reduced Laplacian structure for one practice closure."""
    def __init__(self, net, closed):
        self.net = net
        self.nodes = net.reached(net.all, closed)[1:]
        self.index = {u: i for i, u in enumerate(self.nodes)}
        self.edges = np.array([i for i in sorted(net.all) if i not in closed
                               and (net.u[i] == net.depot or net.u[i] in self.index)], dtype=int)
        row, col, road, sign = [], [], [], []
        for edge in self.edges:
            u, v = net.u[edge], net.v[edge]
            for a, b, s in ((u, u, 1), (v, v, 1), (u, v, -1), (v, u, -1)):
                if a != net.depot and b != net.depot:
                    row.append(self.index[a])
                    col.append(self.index[b])
                    road.append(edge)
                    sign.append(s)
        size = len(self.nodes)
        cells, self.slot = np.unique(np.array(col, dtype=int) * size + row, return_inverse=True)
        self.road = np.array(road, dtype=int)
        self.sign = np.array(sign)
        if size:
            self.rows = cells % size
            counts = np.bincount(cells // size, minlength=size)
            self.ptr = np.r_[0, counts.cumsum()]

    def signal(self, strength, sink, timing):
        net = self.net
        if sink not in self.index:
            return None
        conductance = strength / net.length
        values = np.bincount(self.slot, weights=conductance[self.road] * self.sign)
        size = len(self.nodes)
        matrix = csc_matrix((values, self.rows, self.ptr), shape=(size, size))
        start = perf_counter()
        lu = splu(matrix)
        timing["sparseSolves"] += perf_counter() - start

        def flow(amount, junction=None):
            rhs = np.zeros(size)
            rhs[self.index[sink]] = -1 if junction is None else amount
            if junction is not None:
                rhs[self.index[junction]] = -2 * amount
            pressure = np.zeros(net.n)
            start = perf_counter()
            solution = lu.solve(rhs)
            timing["sparseSolves"] += perf_counter() - start
            pressure[self.nodes] = solution
            signed = np.zeros(len(net.u))
            e = self.edges
            signed[e] = conductance[e] * (pressure[net.u[e]] - pressure[net.v[e]])
            balance = (np.bincount(net.u, signed, minlength=net.n)
                       - np.bincount(net.v, signed, minlength=net.n))
            expected = np.zeros(net.n)
            expected[self.nodes] = rhs
            expected[net.depot] = amount
            if np.max(np.abs(balance - expected)) >= 1e-7:
                raise ArithmeticError("Junction flow failed conservation")
            return np.abs(signed)

        q = flow(1)
        through = (np.bincount(net.u, q, minlength=net.n)
                   + np.bincount(net.v, q, minlength=net.n)) / 2
        through[[net.depot, sink]] = 0
        junction = int(through.argmax())
        share = through[junction]
        if share <= 0.5 or 1 - share <= 1e-8:
            return q, q
        via = np.minimum(q, flow(share, junction))
        return q, 0.5 / share * via + (q - via) / (1 - share)


def grow(net, seed, wet, topologies, timing, *, record_replay=True, observe=None):
    demand, weather = Random(seed), Random(seed + 900)
    strength = np.ones(len(net.u))
    frames = {s: [] for s in net.shelters}
    sequence = hashlib.sha256()
    for t in range(1, ROUNDS + 1):
        sink = net.shelters[int(demand.draw() * len(net.shelters))]
        mask = -1
        if wet and weather.draw() < 0.4:
            mask = int(weather.draw() * (len(topologies) - 1))
        sequence.update(f"{sink},{mask}\n".encode())
        result = topologies[mask].signal(strength, sink, timing)
        if observe is not None:
            observe(mask, result)
        bucket = frames[sink]
        i = len(bucket)
        record = (record_replay and wet and i < len(SAMPLES) and t >= SAMPLES[i]
                  and bool(i % 2) == (mask >= 0))
        if record:
            before = strength.round(8).tolist()
        if result is not None:
            flow, signal = result
            powered = signal**1.4
            strength = np.maximum(0.001, strength + 0.01 * (2 * powered / (1 + powered) - strength))
        if record:
            bucket.append(dict(round=t, shelter=sink, practice=mask, before=before,
                               flow=None if result is None else flow.round(8).tolist(),
                               after=strength.round(8).tolist()))
    return strength, frames, sequence.hexdigest()


def build(net, timing, *, split=None, caps=None):
    practice, test = events(net) if split is None else split
    assert set(practice).isdisjoint(test)
    topologies = [OpenNetwork(net, mask) for mask in [*practice, ()]]
    predictions, replays, hashes = [], {}, {}
    for seed in SEEDS:
        pair = {}
        for key in ("dry", "flood"):
            pair[key], frames, hashes[f"{seed}/{key}"] = grow(net, seed, key == "flood", topologies, timing)
            if key == "flood":
                replays[str(seed)] = frames
        predictions.append(pair)
    base = net.base()
    attainable = net.served(net.all, test)
    base_length = net.used(base)
    budgets = []
    if caps is None:
        caps = [base_length + spare for spare in (12, 24, 36)]
    for cap in caps:

        def design(strength):
            start = perf_counter()
            ids = net.design(base, cap, strength, practice)
            timing["detourSelection"] += perf_counter() - start
            used = net.used(ids)
            assert len(set(ids)) == len(ids) and used <= cap and set(base).issubset(ids)
            assert net.served(set(ids), [()]) == len(net.shelters)
            return dict(roads=ids, used=used, cutoffs=attainable - net.served(set(ids), test))

        runs = [{k: design(s) for k, s in pair.items()} for pair in predictions]
        budgets.append(dict(cap=cap, greedy=design(None), runs=runs))
    return dict(**net.map, eventSeed=20261202, rounds=ROUNDS, seeds=list(SEEDS),
                base=base, baseLength=base_length, attainable=attainable,
                baseCutoffs=attainable - net.served(set(base), test), practice=practice,
                test=test, budgets=budgets, replay=replays, sequences=hashes)


def verify(net, bundle):
    ref = json.loads(subprocess.check_output(["node", str(ROOT / "engine/reference.cjs")]))
    pilot = ref["pilot"]
    for key in ("roads", "coordinates", "depot", "shelters", "base"):
        assert bundle[key] == pilot[key], key
    assert list(map(list, bundle["practice"])) == ref["practice"]
    assert list(map(list, bundle["test"])) == pilot["test"]
    assert bundle["sequences"] == ref["hashes"]
    assert (bundle["baseLength"], bundle["attainable"], bundle["baseCutoffs"]) == (52, 1316, 248)
    for b, other, used, conventional, flood in zip(
        bundle["budgets"], pilot["budgets"], (63, 72, 88), (85, 32, 20),
        ([85]*5, [32]*5, [14, 14, 20, 14, 14]), strict=True
    ):
        assert b["cap"] == other["cap"] and b["greedy"]["roads"] == other["greedy"]
        assert (b["greedy"]["used"], b["greedy"]["cutoffs"]) == (used, conventional)
        for i, run in enumerate(b["runs"]):
            for key in ("dry", "flood"):
                assert run[key]["roads"] == other["runs"][i][key], (b["cap"], i, key)
                assert run[key]["used"] == used
            assert (run["dry"]["cutoffs"], run["flood"]["cutoffs"]) == (conventional, flood[i])
    case = bundle["budgets"][-1]
    mask = bundle["test"][1]
    assert mask == (11, 28)
    for plan in (case["greedy"], case["runs"][0]["dry"]):
        assert math.isinf(net.routes(plan["roads"], mask)[0][17])
    dist, prev = net.routes(case["runs"][0]["flood"]["roads"], mask)
    route = [17]
    while route[-1] != net.depot:
        route.append(prev[route[-1]][0])
    assert route[::-1] == [9, 14, 21, 20, 19, 17] and dist[17] == 21
    for frames in bundle["replay"].values():
        for sink, samples in frames.items():
            assert len(samples) == len(SAMPLES)
            assert all(frame["shelter"] == sink for frame in samples)
            for frame in samples:
                if frame["flow"] is None:
                    assert frame["before"] == frame["after"]
                elif frame["practice"] >= 0:
                    assert all(frame["flow"][e] == 0 for e in bundle["practice"][frame["practice"]])
    print("Parity passed: map, ordered split, 100,000 growth inputs, 33 frozen plans, "
          "budgets, cutoff table, node 18 route and sampled practice frames.")


def main():
    default_map = ROOT / "engine/sioux-falls.json"
    presentation_data = ROOT / "demo/benchmark.json"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--network", type=Path, default=default_map, help="Two-way road network JSON")
    parser.add_argument("--output", type=Path, help="Destination experiment bundle")
    parser.add_argument("--verify-pilot", action="store_true", help="Require exact benchmark parity")
    args = parser.parse_args()
    standard = args.network.resolve() == default_map.resolve()
    if not standard and not args.output:
        parser.error("Specify --output for an imported network")
    target = args.output or presentation_data
    if target.resolve() == args.network.resolve():
        parser.error("Choose separate network and output paths")
    network = Network.load(args.network)
    timing = dict(sparseSolves=0.0, detourSelection=0.0)
    start = perf_counter()
    data = build(network, timing)
    total = perf_counter() - start
    if standard or args.verify_pilot or target.resolve() == presentation_data.resolve():
        verify(network, data)
    # Verification precedes the atomic swap, including when rebuilding the shipped bundle.
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=target.parent, delete=False) as f:
        temp = Path(f.name)
        try:
            json.dump(data, f, separators=(",", ":"), allow_nan=False)
            f.close()
            temp.replace(target)
        finally:
            temp.unlink(missing_ok=True)
    print(f"Wrote {target.name} ({target.stat().st_size:,} bytes).")
    print(f"Engine {total:.3f} s | sparse factorization + solves {timing['sparseSolves']:.3f} s | "
          f"complete detour selection {timing['detourSelection']:.3f} s")


if __name__ == "__main__":
    main()
