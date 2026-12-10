"""Fit the three original planners and the single prespecified ranking change."""

from concurrent.futures import ProcessPoolExecutor, as_completed
from functools import lru_cache
from time import perf_counter

import numpy as np

from study_inputs import CITIES, DISTRICT, OUT, ROOT, ROUNDS, SEEDS, SPLITS
from study_inputs import fingerprint, load_map, masks, panel, read, save, sha
from benchmark import OpenNetwork, grow

CONTROLS = ("conventional", "dry", "flood")
VARIANTS = ("dry-revised", "flood-revised")


def practice_events(city, split):
    if split == 0:
        return read(DISTRICT / "design.json")["practice"]
    return panel(city, split, "practice")


def plan_file(city, split, group):
    return OUT / "plans" / city / f"{split}-{group}.json"


def growth_file(city, split, planner, seed):
    return OUT / "plans" / city / "growth" / f"{split}-{planner}-{seed}.json"


@lru_cache(maxsize=3)
def growth_inputs(city, split, planner):
    net = load_map(city)
    practice = masks(practice_events(city, split)) if planner == "flood" else ()
    topologies = [OpenNetwork(net, mask) for mask in (*practice, ())]
    return net, topologies


def growth_key(city, split, planner, seed):
    summary_path = OUT / "maps" / f"{city}.json"
    network_hash = (read(summary_path)["hashes"]["network.json"] if summary_path.exists()
                    else read(DISTRICT / "design.json")["networkSHA256"])
    return dict(mapSHA256=network_hash, planner=planner, seed=seed, rounds=ROUNDS,
                engineSHA256=sha(ROOT / "engine" / "benchmark.py"),
                practiceSHA256=fingerprint(practice_events(city, split)) if planner == "flood" else None)


def train(city, split, planner, seed, repeat=False):
    path = growth_file(city, split, planner, seed)
    key = growth_key(city, split, planner, seed)
    if path.exists():
        saved = read(path)
        assert saved["input"] == key, f"Stale growth cache {path}"
        if not repeat:
            return
    net, topologies = growth_inputs(city, split, planner)
    timing = dict(sparseSolves=0.0)
    stats = dict(wetRequested=0, wetSkipped=0, updates=0)

    def observe(mask, result):
        stats["wetRequested"] += mask >= 0
        stats["wetSkipped"] += mask >= 0 and result is None
        if result is not None:
            stats["updates"] += 1
            if mask >= 0 and np.any(result[0][list(topologies[mask].closed_ids)]):
                raise ArithmeticError("A closed road carried virtual flow")

    for topology in topologies:
        topology.closed_ids = tuple(set(net.all) - set(topology.edges))
    # The complement also contains edges outside the depot component, whose flow is zero.
    tick = perf_counter()
    weights, _, sequence = grow(net, seed, planner == "flood", topologies, timing,
                                record_replay=False, observe=observe)
    payload = dict(input=key, strength=weights.tolist(), sequence=sequence, statistics=stats)
    if repeat:
        assert payload == saved, path
    else:
        save(path, payload)
        save(OUT / "timings" / city / path.name,
             dict(**timing, engineTotal=perf_counter() - tick))
    print("Repeated" if repeat else "Grew", city, split, planner, seed, flush=True)


def train_all(workers, *, historical_only=False, repeat=False):
    jobs = [("velachery", 0, planner, seed) for planner in CONTROLS[1:] for seed in SEEDS]
    if repeat:
        jobs = [(city, 0 if planner == "dry" else 1, planner, seed)
                for city in CITIES for planner in CONTROLS[1:] for seed in SEEDS]
    elif not historical_only:
        jobs.extend((city, split, "flood", seed) for city in CITIES for split in SPLITS for seed in SEEDS)
        jobs.extend(("jayanagar", 0, "dry", seed) for seed in SEEDS)
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(train, *job, repeat) for job in jobs]
        for future in as_completed(futures):
            future.result()


def weights(city, split, planner, seed):
    path = growth_file(city, split if planner == "flood" else 0, planner, seed)
    payload = read(path)
    assert payload["input"] == growth_key(city, split if planner == "flood" else 0, planner, seed)
    return np.array(payload["strength"]), sha(path)


def endpoints(net, path):
    ends = set()
    for edge in path:
        ends.symmetric_difference_update((int(net.u[edge]), int(net.v[edge])))
    a, b = sorted(ends)
    return a, b


class PracticeGains:
    """Evaluate complete bypasses using the open components of each partial plan."""

    def __init__(self, net, practice):
        self.net = net
        self.practice = practice
        self.closed = np.zeros((len(net.all), len(practice)), dtype=bool)
        for col, mask in enumerate(practice):
            self.closed[list(mask), col] = True
        self.options = lru_cache(maxsize=256)(self.options)
        self.components = lru_cache(maxsize=64)(self.components)

    def components(self, roads):
        net = self.net
        adj = [[] for _ in range(net.n)]
        nodes = {net.depot}
        for i in roads:
            a, b = int(net.u[i]), int(net.v[i])
            adj[a].append((b, i))
            adj[b].append((a, i))
            nodes.update((a, b))
        depot_connected = np.zeros((net.n, len(self.practice)), dtype=bool)
        shelter_count = np.zeros_like(depot_connected, dtype=np.int16)
        shelter_set = set(net.shelters)
        for column, mask in enumerate(self.practice):
            remaining = set(nodes)
            while remaining:
                first = remaining.pop()
                component = [first]
                for node in component:
                    for neighbour, edge in adj[node]:
                        if neighbour in remaining and edge not in mask:
                            remaining.remove(neighbour)
                            component.append(neighbour)
                depot_connected[component, column] = net.depot in component
                shelter_count[component, column] = sum(node in shelter_set for node in component)
        return depot_connected, shelter_count

    def options(self, roads, spare):
        depot_connected, shelter_count = self.components(roads)
        options = []
        for path, length in self.net.bypasses(roads, spare):
            a, b = endpoints(self.net, path)
            open_mask = ~self.closed[path].any(axis=0)
            joins = open_mask & (depot_connected[a] != depot_connected[b])
            restored = np.where(depot_connected[a], shelter_count[b], shelter_count[a])
            options.append((path, length, int(restored[joins].sum())))
        return options

    def audit(self, roads, spare):
        before = self.net.served(roads, self.practice)
        for path, _, gain in self.options(roads, spare):
            direct = self.net.served(roads.union(path), self.practice) - before
            assert gain == direct, (path, gain, direct)


def strength_score(net, strength, path, length):
    return float(sum(strength[i] * net.length[i] for i in path) / length)


def revised_design(net, base, cap, strength, scoring):
    selected = list(base)
    checked_divergence = False
    while True:
        roads = frozenset(selected)
        spare = min(500, cap - net.used(roads))
        options = scoring.options(roads, spare)
        if not options:
            return selected
        ranked = [(path, length, gain, strength_score(net, strength, path, length))
                  for path, length, gain in options]
        best = max(ranked, key=lambda row: (row[2] > 0, row[3], -row[1]))
        previous = max(ranked, key=lambda row: (row[3], -row[1]))
        if previous != best and not checked_divergence:
            assert previous[2] == 0 and best[2] > 0
            before = net.served(roads, scoring.practice)
            for path, _, gain, _ in (previous, best):
                assert net.served(roads.union(path), scoring.practice) - before == gain
            checked_divergence = True
        selected.extend(best[0])


def fit(city, split, group, *, repeat=False):
    started = perf_counter()
    net = load_map(city)
    settings = (read(DISTRICT / "design.json") if split == 0
                else read(OUT / "maps" / f"{city}.json"))
    caps = settings["capsM"] if split == 0 else settings["caps"]
    base = net.base()
    events = practice_events(city, split)
    practice = masks(events)
    scoring = PracticeGains(net, practice) if group == "variants" else None
    if scoring is not None:
        scoring.audit(frozenset(base), min(500, caps[0] - net.used(base)))
    plans = []
    for planner in CONTROLS if scoring is None else VARIANTS:
        seeds = (None,) if planner == "conventional" else SEEDS
        for seed in seeds:
            strength, growth_hash = (weights(city, split, planner.removesuffix("-revised"), seed)
                                     if seed is not None else (None, None))
            for cap in caps:
                if scoring is None:
                    selected = net.design(base, cap, strength, practice)
                else:
                    selected = revised_design(net, base, cap, strength, scoring)
                used = net.used(selected)
                assert selected[:len(base)] == base
                assert len(set(selected)) == len(selected) and used <= cap
                assert net.served(set(selected), [()]) == len(net.shelters)
                plans.append(dict(planner=planner, seed=seed, cap=cap, used=used, roads=selected,
                                  growthSHA256=growth_hash))
    result = dict(city=city, split=split, practiceSHA256=fingerprint(events), plans=plans)
    path = plan_file(city, split, group)
    if repeat:
        assert read(path) == result, path
    else:
        save(path, result)
        save(OUT / "timings" / city / f"{split}-{group}.json", dict(design=perf_counter() - started))
    print("Repeated" if repeat else "Fitted", city, split, group, len(plans), flush=True)


def fit_all(group, workers, *, historical_only=False, repeat=False):
    if historical_only:
        jobs = [("velachery", 0)]
    elif repeat:
        jobs = [(city, 1) for city in CITIES]
    else:
        jobs = [(city, split) for city in CITIES for split in SPLITS]
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(fit, city, split, group, repeat=repeat) for city, split in jobs]
        for future in as_completed(futures):
            future.result()


def load_plans(city, split, groups):
    plans = []
    expected = fingerprint(practice_events(city, split))
    for group in groups:
        saved = read(plan_file(city, split, group))
        assert (saved["city"], saved["split"], saved["practiceSHA256"]) == (city, split, expected)
        plans.extend(saved["plans"])
    return plans
