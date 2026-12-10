"""Score frozen plans, audit outcomes independently, and enforce final release."""

from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from itertools import product
from statistics import mean, median
import math

import networkx as nx
import numpy as np

from study_inputs import CITIES, CORE, DISTRICT, OUT, ROOT, SEEDS, SPLITS
from study_inputs import fingerprint, frozen_rules, lines, load_map, panel, projection, read, save, sha
from study_plans import fit_all, growth_file, load_plans, plan_file, practice_events, train_all

CONTROL_PAIRS = (("flood", "conventional"), ("flood", "dry"), ("dry", "conventional"))
VARIANT_PAIRS = (("flood-revised", "flood"), ("flood-revised", "dry"),
                 ("flood-revised", "conventional"), ("flood-revised", "dry-revised"),
                 ("dry-revised", "dry"), ("dry-revised", "conventional"))
RESULTS = OUT / "results"
LOCK = OUT / "diagnostics" / "final-release.json"


def make_scorer(net, *, audit=False):
    @lru_cache(maxsize=50000)
    def score(roads, closed):
        distances, _ = net.routes(roads, closed)
        result = [distances[s] if math.isfinite(distances[s]) else None for s in net.shelters]
        if audit:
            graph = nx.MultiGraph()
            graph.add_node(net.depot)
            graph.add_weighted_edges_from((int(net.u[e]), int(net.v[e]), net.length[e].item())
                                          for e in roads.difference(closed))
            independent = nx.single_source_dijkstra_path_length(graph, net.depot)
            assert result == [independent.get(i) for i in net.shelters]
        return result

    return score


def evaluate(net, plans, events, core, scorer):
    closed = [frozenset(event["closed"]) for event in events]

    def distances(roads):
        road_set = frozenset(roads)
        return [distance for mask in closed for distance in scorer(road_set, mask)]

    full = distances(net.all)
    base = distances(net.base())
    core_distances = distances(core)
    records = []
    for plan in plans:
        actual = distances(plan["roads"])
        assert all(a is None or (b is not None and b <= a) for a, b in zip(actual, full, strict=True))
        records.append(dict(planner=plan["planner"], cap=plan["cap"], used=plan["used"],
                            seed=plan["seed"], metres=actual))
    return dict(floodIds=[event["id"] for event in events], shelters=net.shelters, fullM=full, baseM=base,
                coreM=core_distances, plans=records)


def event_statistics(net, events, practice, center):
    project = projection(center)
    training = [(set(e["closed"]), project(e["center"]), e["radiusM"]) for e in practice]
    nearest, footprint_overlap, mean_shared = [], [], []
    for event in events:
        roads = set(event["closed"])
        point = project(event["center"])
        nearest.append(max(len(roads & other) / len(roads | other) for other, _, _ in training))
        mean_shared.append(mean(len(roads & other) / len(roads) for other, _, _ in training))
        footprint_overlap.append(sum(math.dist(point, c) <= event["radiusM"] + radius
                                     for _, c, radius in training) / len(training))

    def distribution(values):
        return dict(min=min(values), median=median(values), p90=float(np.percentile(values, 90)), max=max(values))

    return dict(radii=dict(sorted(Counter(e["radiusM"] for e in events).items())),
                closedRoads=distribution([len(e["closed"]) for e in events]),
                closedM=distribution([net.used(e["closed"]) for e in events]),
                maxPracticeJaccard=distribution(nearest), fractionRoadsShared=distribution(mean_shared),
                fractionPracticeCirclesOverlapping=distribution(footprint_overlap))


def core_roads(city, center):
    project = projection(center)
    return frozenset(i for i, line in enumerate(lines(city))
                     if all(max(map(abs, project(p))) <= CORE for p in line))


def summarize(cases):
    attempts = len(cases["fullM"])
    attainable = sum(value is not None for value in cases["fullM"])
    impossible = attempts - attainable
    base_delivered = sum(value is not None for value in cases["baseM"])
    boundary = dict(addedAccess=0, shorterTrips=0)
    for full, core in zip(cases["fullM"], cases["coreM"], strict=True):
        assert core is None or (full is not None and full <= core)
        boundary["addedAccess"] += full is not None and core is None
        boundary["shorterTrips"] += core is not None and full < core
    runs = []
    for plan in cases["plans"]:
        delivered = sum(value is not None for value in plan["metres"])
        row = {name: plan[name] for name in ("planner", "seed", "cap", "used")}
        runs.append(dict(**row, attempts=attempts, attainable=attainable, delivered=delivered,
                         missed=attainable - delivered, unsuccessful=attempts - delivered,
                         attainableRate=delivered / attainable if attainable else None,
                         spare=plan["cap"] - plan["used"]))
    return dict(attempts=attempts, attainable=attainable, impossible=impossible,
                baseDelivered=base_delivered, baseMissed=attainable - base_delivered,
                boundary=boundary, runs=runs)


def paired(cases, include_variants):
    plans = {(p["cap"], p["planner"], p["seed"]): p for p in cases["plans"]}
    caps = sorted({p["cap"] for p in cases["plans"]})
    pairs = [*CONTROL_PAIRS, *VARIANT_PAIRS] if include_variants else CONTROL_PAIRS
    output = []
    for cap, (left, right), seed in product(caps, pairs, SEEDS):
        a = plans[cap, left, None if left == "conventional" else seed]
        b = plans[cap, right, None if right == "conventional" else seed]
        both = only_left = only_right = neither = 0
        distances = []
        attainable = 0
        for full, x, y in zip(cases["fullM"], a["metres"], b["metres"], strict=True):
            if full is None:
                assert x is None and y is None
                continue
            attainable += 1
            if x is not None and y is not None:
                both += 1
                distances.append(x - y)
            elif x is not None:
                only_left += 1
            elif y is not None:
                only_right += 1
            else:
                neither += 1
        delta = only_left - only_right
        assert delta == sum(x is not None for x in a["metres"]) - sum(y is not None for y in b["metres"])
        output.append(dict(cap=cap, left=left, right=right, seed=seed, deliveredDifference=delta,
                           percentagePointDifference=100 * delta / attainable if attainable else None,
                           outcome="win" if delta > 0 else "loss" if delta < 0 else "tie",
                           both=both, onlyLeft=only_left, onlyRight=only_right, neither=neither,
                           meanTripDifferenceM=mean(distances) if distances else None,
                           medianTripDifferenceM=median(distances) if distances else None,
                           leftShorter=sum(d < 0 for d in distances), rightShorter=sum(d > 0 for d in distances)))
    return output


def record_score(city, split, role, panel_number, net, events, core, scorer, *, repeat=False):
    groups = ("controls", "variants") if role in ("validation", "final") else ("controls",)
    plans = load_plans(city, split, groups)
    cases = evaluate(net, plans, events, core, scorer)
    metadata = dict(city=city, practiceSplit=split, panel=panel_number, role=role,
                    eventsSHA256=fingerprint(events))
    cases = dict(**metadata, **cases)
    path = RESULTS / role / f"{city}-{split}-{panel_number}"
    cases_path = path.with_suffix(".cases.json")
    if repeat:
        assert read(cases_path) == cases
    else:
        save(cases_path, cases)
    assert read(cases_path) == cases
    # All aggregate values come from the retained distances.
    cases = read(cases_path)
    center = read(OUT / "maps" / f"{city}.json")["center"]
    summary = dict(**metadata, **summarize(cases),
                   eventStatistics=event_statistics(net, events, practice_events(city, split), center),
                   pairs=paired(cases, len(groups) == 2))
    if repeat:
        assert read(path.with_suffix(".summary.json")) == summary
    else:
        save(path.with_suffix(".summary.json"), summary)
    return summary


def score_city(city, role, *, repeat=False):
    net = load_map(city)
    center = read(OUT / "maps" / f"{city}.json")["center"]
    core = core_roads(city, center)
    scorer = make_scorer(net, audit=role == "final")
    if role == "comparison":
        panels = ((1, 1),) if repeat else product(SPLITS, SPLITS)
    else:
        panels = ((i, "shared" if role == "validation" else i) for i in ((1,) if repeat else SPLITS))
    scores = []
    for split, number in panels:
        events = ([e for part in SPLITS for e in panel(city, part, role)] if number == "shared"
                  else panel(city, number, role))
        scores.append(record_score(city, split, role, number, net, events, core, scorer, repeat=repeat))
    if role == "comparison" and not repeat:
        for number in SPLITS:
            dry = [[row for row in s["runs"] if row["planner"] == "dry"]
                   for s in scores if s["panel"] == number]
            assert dry[0] == dry[1] == dry[2], (city, number)
    print("Repeated scoring" if repeat else "Scored", city, role, flush=True)
    return scores


def historical():
    city = "velachery"
    data = read(DISTRICT / "experiment.json")
    net = load_map(city)
    events = [dict(e, id=f"archive-{i + 1:03d}") for i, e in
              enumerate(read(DISTRICT / "design.json")["test"])]
    core = core_roads(city, read(OUT / "maps" / f"{city}.json")["center"])
    summary = record_score(city, 0, "historical", 0, net, events, core, make_scorer(net, audit=True))
    assert (summary["attainable"], summary["baseMissed"]) == (686, 124)
    assert summary["boundary"] == dict(addedAccess=45, shorterTrips=74)
    plans = load_plans(city, 0, ("controls",))
    rows = {(r["cap"], r["planner"], r["seed"]): r for r in summary["runs"]}
    for plan in plans:
        cap, planner, seed = plan["cap"], plan["planner"], plan["seed"]
        budget = next(b for b in data["budgets"] if b["cap"] == cap)
        key = None if planner == "conventional" else f"{seed}/{planner}"
        original = budget["greedy"] if key is None else budget["runs"][seed - 51][planner]
        if key is not None:
            cache = growth_file(city, 0, planner, seed)
            assert read(cache)["sequence"] == data["sequences"][key]
        assert (plan["roads"], plan["used"], rows[cap, planner, seed]["missed"]) == (
            original["roads"], original["used"], original["cutoffs"])
    save(OUT / "diagnostics" / "historical-parity.json",
         dict(orderedPlans=len(plans), identicalGrowthSequences=len(data["sequences"]),
              savedExperimentSHA256=sha(DISTRICT / "experiment.json")))


def contrast_summary(summaries):
    rows = [dict(city=s["city"], split=s["practiceSplit"], panel=s["panel"], **pair)
            for s in summaries for pair in s["pairs"]]
    groups = {}
    for row in rows:
        key = tuple(row[name] for name in ("city", "cap", "left", "right", "split", "panel"))
        groups.setdefault(key, []).append(row)
    output = []
    for (city, cap, left, right, split, number), pairs in groups.items():
        counts = Counter(p["outcome"] for p in pairs)
        rates = [p["percentagePointDifference"] for p in pairs if p["percentagePointDifference"] is not None]
        output.append(dict(city=city, cap=cap, left=left, right=right, split=split, panel=number,
                           win=counts["win"], tie=counts["tie"], loss=counts["loss"],
                           meanDifference=mean(p["deliveredDifference"] for p in pairs),
                           meanPercentagePoints=mean(rates) if rates else None))
    return output


def release_fingerprints():
    files = [OUT / "frozen-rules.json", OUT / "diagnostics" / "practice.json",
             RESULTS / "comparison" / "contrasts.json", RESULTS / "validation" / "contrasts.json"]
    files.extend(ROOT / name for name in ("experiments/study_inputs.py", "experiments/study_plans.py",
                                         "experiments/study_results.py", "experiments/study_diagnostics.py",
                                         "engine/benchmark.py",
                                         "district/study.py", "district/prepare.py"))
    for city in CITIES:
        files.extend((OUT / "splits" / city / "manifest.json", OUT / "maps" / f"{city}.json"))
        for split, group in product(SPLITS, ("controls", "variants")):
            files.append(plan_file(city, split, group))
    return {p.relative_to(ROOT).as_posix(): sha(p) for p in files}


def validate():
    assert fingerprint(read(OUT / "frozen-rules.json")) == fingerprint(frozen_rules())
    rows = contrast_summary(score_city("velachery", "validation"))
    save(RESULTS / "validation" / "contrasts.json", rows)
    primary = [r for r in rows if (r["left"], r["right"]) == ("flood-revised", "flood")]
    decision = dict(ranking=frozen_rules()["ranking"], rankSHA256=frozen_rules()["rankSHA256"],
                    validationOutcomes={word: sum(r[word] for r in primary) for word in ("win", "tie", "loss")},
                    decision="Evaluate the prespecified ranking on final floods with no parameter changes.",
                    inputs=release_fingerprints())
    if LOCK.exists():
        assert read(LOCK) == decision, "The release lock is immutable"
    save(LOCK, decision)
    print("Locked ranking, plans, validation results and evaluation code before final scoring.", flush=True)


def verify_lock():
    assert read(LOCK)["inputs"] == release_fingerprints(), "Inputs changed after validation"


def parallel_score(role, workers):
    with ProcessPoolExecutor(max_workers=min(workers, len(CITIES))) as pool:
        futures = [pool.submit(score_city, city, role) for city in CITIES]
        rows = [item for task in futures for item in task.result()]
    save(RESULTS / role / "contrasts.json", contrast_summary(rows))


def run_stage(stage, workers):
    if stage == "compare":
        historical()
        parallel_score("comparison", workers)
    elif stage == "diagnose":
        assert (RESULTS / "comparison" / "contrasts.json").exists()
        from study_diagnostics import diagnose
        diagnose()
    elif stage == "fit-variant":
        assert (OUT / "diagnostics" / "practice.json").exists()
        fit_all("variants", workers)
    elif stage == "validate":
        validate()
    elif stage == "final":
        verify_lock()
        parallel_score("final", workers)
    elif stage == "repeat":
        verify_lock()
        from study_diagnostics import repeat
        repeat(workers)
    else:
        from study_report import report
        report()
