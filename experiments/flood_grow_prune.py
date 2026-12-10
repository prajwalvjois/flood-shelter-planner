"""Evaluate combined 75%-wet slime-mould growth and grow-and-prune selection on Jayanagar."""

import argparse
import hashlib
import math
from collections import Counter
from concurrent.futures import ProcessPoolExecutor, as_completed
from statistics import mean, median
from time import perf_counter

import numpy as np

from study_inputs import (
    CITIES,
    CORE,
    DEG,
    DISTRICT,
    OUT,
    RADII,
    ROOT,
    SPLITS,
    Footprints,
    fingerprint,
    lines,
    load_map,
    masks,
    panel,
    projection,
    read,
    save,
    sha,
    shuffle,
)
from audit import intersects
from benchmark import OpenNetwork, ROUNDS, Random, SEEDS
from study_plans import PracticeGains, load_plans, practice_events, strength_score, weights
from study_results import core_roads, evaluate, event_statistics, make_scorer, summarize

WET_PROB = 0.75
OVERGROW_M = 1800
NEW_PLANNERS = ("flood-gp", "flood-wet75", "flood-v1-gp")
ALL_PLANNERS = ("dry", "dry-revised", "flood", "flood-revised", "conventional", *NEW_PLANNERS)
COMPARE_PAIRS = (
    ("flood-gp", "dry"),
    ("flood-gp", "flood"),
    ("flood-gp", "flood-revised"),
    ("flood-gp", "conventional"),
    ("flood-wet75", "dry"),
    ("flood-v1-gp", "dry"),
)


def out_dir(city):
    return ROOT / "experiments" / f"{city}-grow-prune-v1"


def growth_path(city, split, seed):
    return out_dir(city) / "growth" / f"{split}-wet75-{seed}.json"


def plans_path(city, split):
    return out_dir(city) / "plans" / f"{split}-plans.json"


def fresh_split_path(city, split):
    return out_dir(city) / "splits" / f"{split}-fresh-test.json"


def growth_key(city, split, seed):
    summary = read(OUT / "maps" / f"{city}.json")
    return dict(
        mapSHA256=summary["hashes"]["network.json"],
        planner="wet75",
        seed=seed,
        rounds=ROUNDS,
        wetProb=WET_PROB,
        engineSHA256=sha(ROOT / "engine" / "benchmark.py"),
        practiceSHA256=fingerprint(practice_events(city, split)),
    )


def grow_wet75(city, split, seed, *, repeat=False):
    """Run 10,000 slime-mould growth rounds with 75% practice-flood exposure."""
    path = growth_path(city, split, seed)
    key = growth_key(city, split, seed)
    if path.exists():
        saved = read(path)
        assert saved["input"] == key, f"Stale growth cache {path}"
        if not repeat:
            return
    net = load_map(city)
    practice = masks(practice_events(city, split))
    topologies = [OpenNetwork(net, mask) for mask in (*practice, ())]
    for topology in topologies:
        topology.closed_ids = tuple(set(net.all) - set(topology.edges))

    demand, weather = Random(seed), Random(seed + 900)
    strength = np.ones(len(net.u))
    sequence = hashlib.sha256()
    timing = dict(sparseSolves=0.0)
    stats = dict(wetRequested=0, wetSkipped=0, updates=0)
    started = perf_counter()

    for _ in range(ROUNDS):
        sink = net.shelters[int(demand.draw() * len(net.shelters))]
        mask = int(weather.draw() * len(practice)) if weather.draw() < WET_PROB else -1
        sequence.update(f"{sink},{mask}\n".encode())
        result = topologies[mask].signal(strength, sink, timing)
        stats["wetRequested"] += mask >= 0
        stats["wetSkipped"] += mask >= 0 and result is None
        if result is not None:
            stats["updates"] += 1
            if mask >= 0 and np.any(result[0][list(topologies[mask].closed_ids)]):
                raise ArithmeticError("A closed road carried virtual flow")
            _, signal = result
            powered = signal**1.4
            strength = np.maximum(0.001, strength + 0.01 * (2 * powered / (1 + powered) - strength))

    payload = dict(
        input=key,
        strength=strength.tolist(),
        sequence=sequence.hexdigest(),
        statistics=stats,
    )
    if repeat:
        assert payload == saved, path
    else:
        save(path, payload)
        save(
            out_dir(city) / "timings" / f"growth-{split}-{seed}.json",
            dict(sparseSolves=timing["sparseSolves"], engineTotal=perf_counter() - started),
        )
    print("Repeated" if repeat else "Grew", city, split, "wet75", seed, flush=True)


def wet75_weights(city, split, seed):
    path = growth_path(city, split, seed)
    payload = read(path)
    assert payload["input"] == growth_key(city, split, seed)
    return np.array(payload["strength"]), sha(path)


def _connected_ok(net, roads_list):
    road_set = set(roads_list)
    reached = set(net.reached(road_set))
    used_nodes = {net.depot} | {int(u) for e in road_set for u in (net.u[e], net.v[e])}
    return used_nodes <= reached


def _prune_zero(net, base, kept, strength, practice):
    kept = list(kept)
    while True:
        full_roads = list(base) + [edge for bypass in kept for edge in bypass]
        cur_srv = net.served(set(full_roads), practice)
        order = sorted(
            range(len(kept)),
            key=lambda i: (strength_score(net, strength, kept[i], net.used(kept[i])), net.used(kept[i]), i),
        )
        for i in order:
            cand = kept[:i] + kept[i + 1 :]
            cand_roads = list(base) + [edge for bypass in cand for edge in bypass]
            if _connected_ok(net, cand_roads) and net.served(set(cand_roads), practice) == cur_srv:
                kept = cand
                break
        else:
            return kept


def grow_and_prune_design(net, base, cap, strength, scoring):
    """Overgrow past the cap, prune zero-value loops and stranded bridges, then refill."""
    horizon = cap + OVERGROW_M
    over = []
    cur = list(base)
    while True:
        spare = min(500, horizon - net.used(cur))
        if spare <= 0:
            break
        opts = list(net.bypasses(set(cur), spare))
        if not opts:
            break
        best = max(opts, key=lambda o: (strength_score(net, strength, o[0], o[1]), -o[1]))
        over.append(best[0])
        cur.extend(best[0])

    kept = _prune_zero(net, base, over, strength, scoring.practice)
    while net.used(list(base) + [edge for bypass in kept for edge in bypass]) > cap:
        full_roads = list(base) + [edge for bypass in kept for edge in bypass]
        cur_srv = net.served(set(full_roads), scoring.practice)
        candidates = []
        for i in range(len(kept)):
            cand = kept[:i] + kept[i + 1 :]
            cand_roads = list(base) + [edge for bypass in cand for edge in bypass]
            if _connected_ok(net, cand_roads):
                loss = cur_srv - net.served(set(cand_roads), scoring.practice)
                length = net.used(kept[i])
                candidates.append((loss / length, strength_score(net, strength, kept[i], length), -length, i))
        kept.pop(min(candidates)[3])
        kept = _prune_zero(net, base, kept, strength, scoring.practice)

    selected = list(base) + [edge for bypass in kept for edge in bypass]
    while True:
        roads = frozenset(selected)
        spare = min(500, cap - net.used(roads))
        if spare <= 0:
            break
        opts = scoring.options(roads, spare)
        if not opts:
            break
        best = max(opts, key=lambda o: (o[2] > 0, strength_score(net, strength, o[0], o[1]), -o[1]))
        selected.extend(best[0])

    assert selected[: len(base)] == base
    assert len(set(selected)) == len(selected)
    assert net.used(selected) <= cap
    assert net.served(set(selected), [()]) == len(net.shelters)
    assert set(selected) <= net.all
    return selected


def fit_split(city, split, *, repeat=False):
    started = perf_counter()
    net = load_map(city)
    caps = read(OUT / "maps" / f"{city}.json")["caps"]
    base = net.base()
    events = practice_events(city, split)
    practice = masks(events)
    scoring = PracticeGains(net, practice)
    scoring.audit(frozenset(base), min(500, caps[0] - net.used(base)))

    plans = []
    for seed in SEEDS:
        wet75_s, wet75_hash = wet75_weights(city, split, seed)
        v1_s, v1_hash = weights(city, split, "flood", seed)
        for cap in caps:
            specs = (
                ("flood-gp", grow_and_prune_design(net, base, cap, wet75_s, scoring), wet75_hash),
                ("flood-wet75", net.design(base, cap, wet75_s, practice), wet75_hash),
                ("flood-v1-gp", grow_and_prune_design(net, base, cap, v1_s, scoring), v1_hash),
            )
            for planner, selected, growth_hash in specs:
                used = net.used(selected)
                assert selected[: len(base)] == base
                assert len(set(selected)) == len(selected) and used <= cap
                assert net.served(set(selected), [()]) == len(net.shelters)
                assert set(selected) <= net.all
                plans.append(
                    dict(
                        planner=planner,
                        seed=seed,
                        cap=cap,
                        used=used,
                        roads=selected,
                        growthSHA256=growth_hash,
                    )
                )

    payload = dict(city=city, split=split, practiceSHA256=fingerprint(events), plans=plans)
    path = plans_path(city, split)
    if repeat:
        assert read(path) == payload, path
    else:
        save(path, payload)
        save(out_dir(city) / "timings" / f"design-{split}.json", dict(design=perf_counter() - started))
    print("Repeated" if repeat else "Fitted", city, split, len(plans), flush=True)


def freeze_fresh_test(city, *, repeat=False):
    """Generate 3x96 fresh unseen flood masks disjoint from all existing masks for the city."""
    summary = read(OUT / "maps" / f"{city}.json")
    center = summary["center"]
    project = projection(center)
    mx = DEG * math.cos(math.radians(center[1]))
    geometry = lines(city)
    footprints = Footprints(geometry, project)
    projected = [[project(point) for point in line] for line in geometry]

    seen = set()
    if city == "velachery":
        archived = read(DISTRICT / "design.json")
        for role in ("practice", "test"):
            for event in archived[role]:
                seen.add(tuple(event["closed"]))
        roles = ("practice", "comparison", "validation", "final")
        expected_existing = 1152
    else:
        roles = ("practice", "comparison", "final")
        expected_existing = 864
    for s in SPLITS:
        for role in roles:
            for event in panel(city, s, role):
                seen.add(tuple(event["closed"]))
    assert len(seen) == expected_existing, (city, len(seen))

    streams = [Random(20261213 + s) for s in SPLITS]
    accepted = [[] for _ in SPLITS]
    counters = [dict(attempted=0, empty=0, duplicate=0) for _ in SPLITS]
    while any(len(group) < 96 for group in accepted):
        for rng, group, count in zip(streams, accepted, counters, strict=True):
            if len(group) == 96:
                continue
            count["attempted"] += 1
            x, y = (2 * rng.draw() - 1) * CORE, (2 * rng.draw() - 1) * CORE
            radius = RADII[int(rng.draw() * len(RADII))]
            mask = footprints.mask(x, y, radius)
            if not mask:
                count["empty"] += 1
            elif mask in seen:
                count["duplicate"] += 1
            else:
                seen.add(mask)
                group.append(
                    dict(
                        proposalIndex=count["attempted"],
                        center=[center[0] + x / mx, center[1] + y / DEG],
                        radiusM=radius,
                        closed=mask,
                    )
                )

    entries = {}
    for s, group in zip(SPLITS, accepted, strict=True):
        shuffle(group, 20261223 + s)
        for i, event in enumerate(group, start=1):
            event.update(
                id=f"{city}-{s}-fresh-test-{i:03d}",
                split=s,
                role="fresh-test",
                mapSHA256=summary["hashes"]["network.json"],
            )
            rebuilt = tuple(
                j for j, line in enumerate(projected) if intersects(line, project(event["center"]), event["radiusM"])
            )
            assert rebuilt == event["closed"], event["id"]
        path = fresh_split_path(city, s)
        if repeat:
            expected = [dict(e, closed=list(e["closed"])) for e in group]
            assert read(path) == expected, path
        else:
            save(path, group)
        entries[path.name] = dict(count=len(group), sha256=sha(path))

    assert len(seen) == expected_existing + 288
    manifest = dict(
        mapHashes=summary["hashes"],
        existingDisjointCount=expected_existing,
        freshCount=288,
        roles=entries,
        counters=counters,
        proposalSeeds=[20261213 + i for i in SPLITS],
        shuffleSeeds=[20261223 + i for i in SPLITS],
    )
    manifest_path = out_dir(city) / "splits" / "manifest.json"
    if repeat:
        assert read(manifest_path) == manifest, manifest_path
    else:
        save(manifest_path, manifest)
    print("Fresh test masks verified:", len(seen), counters, flush=True)


def _load_all_plans(city, split):
    existing = [p for p in load_plans(city, split, ("controls", "variants")) if p["planner"] in ALL_PLANNERS]
    saved_new = read(plans_path(city, split))
    assert (saved_new["city"], saved_new["split"], saved_new["practiceSHA256"]) == (
        city,
        split,
        fingerprint(practice_events(city, split)),
    )
    return existing + saved_new["plans"]


def _paired(cases):
    plans = {(p["cap"], p["planner"], p["seed"]): p for p in cases["plans"]}
    caps = sorted({p["cap"] for p in cases["plans"]})
    output = []
    for cap in caps:
        for left, right in COMPARE_PAIRS:
            for seed in SEEDS:
                a = plans[cap, left, None if left == "conventional" else seed]
                b = plans[cap, right, None if right == "conventional" else seed]
                both = only_left = only_right = neither = attainable = 0
                distances = []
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
                output.append(
                    dict(
                        cap=cap,
                        left=left,
                        right=right,
                        seed=seed,
                        deliveredDifference=delta,
                        percentagePointDifference=100 * delta / attainable if attainable else None,
                        outcome="win" if delta > 0 else "loss" if delta < 0 else "tie",
                        both=both,
                        onlyLeft=only_left,
                        onlyRight=only_right,
                        neither=neither,
                        meanTripDifferenceM=mean(distances) if distances else None,
                        medianTripDifferenceM=median(distances) if distances else None,
                        leftShorter=sum(d < 0 for d in distances),
                        rightShorter=sum(d > 0 for d in distances),
                    )
                )
    return output


def score_role(city, role, *, splits=SPLITS, repeat=False):
    net = load_map(city)
    center = read(OUT / "maps" / f"{city}.json")["center"]
    core = core_roads(city, center)
    scorer = make_scorer(net, audit=True)
    summaries = []
    for split in splits:
        events = read(fresh_split_path(city, split)) if role == "fresh-test" else panel(city, split, role)
        plans = _load_all_plans(city, split)
        cases = evaluate(net, plans, events, core, scorer)
        metadata = dict(
            city=city,
            practiceSplit=split,
            panel=split,
            role=role,
            eventsSHA256=fingerprint(events),
        )
        cases = dict(**metadata, **cases)
        base_out = out_dir(city) / "results" / role / f"{city}-{split}"
        cases_path = base_out.with_suffix(".cases.json")
        if repeat:
            assert read(cases_path) == cases, cases_path
        else:
            save(cases_path, cases)
        stats = event_statistics(net, events, practice_events(city, split), center)
        stats["radii"] = {str(k): v for k, v in stats["radii"].items()}
        summary = dict(
            **metadata,
            **summarize(cases),
            eventStatistics=stats,
            pairs=_paired(cases),
        )
        sum_path = base_out.with_suffix(".summary.json")
        if repeat:
            assert read(sum_path) == summary, sum_path
        else:
            save(sum_path, summary)
        summaries.append(summary)
    print("Repeated scoring" if repeat else "Scored", city, role, flush=True)
    return summaries


def build_report(city, all_summaries):
    label = city.capitalize()
    lines_out = [
        f"# {label} Grow-and-Prune Flood-Aware Study",
        "",
        "Compares **`flood-gp`** (75% practice-flood slime-mould growth + biomimetic overgrow-and-prune selection) "
        "and its two ablations (**`flood-wet75`**, **`flood-v1-gp`**) against **`dry`** (original dry slime-mould planner), "
        "**`dry-revised`**, **`flood`** (original 40%-wet flood-aware), **`flood-revised`**, and **`conventional`** "
        f"on {label}.",
        "",
    ]

    for role, title in (
        ("practice", "1. Practice floods (diagnostic sanity check)"),
        ("final", f"2. Existing locked {label} final floods (direct comparison with REPORT.md)"),
        ("fresh-test", f"3. Fresh unseen {label} test floods (288 new disjoint masks)"),
    ):
        summaries = all_summaries[role]
        lines_out.append(f"## {title}")
        lines_out.append("")
        lines_out.append("### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)")
        lines_out.append("")
        lines_out.append(
            "| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |"
        )
        lines_out.append("|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
        att_mean = mean(s["attainable"] for s in summaries)
        caps = sorted({r["cap"] for s in summaries for r in s["runs"]})
        for cap in caps:
            vals = {}
            for pl in ALL_PLANNERS:
                split_means = [
                    mean(r["delivered"] for r in s["runs"] if r["cap"] == cap and r["planner"] == pl)
                    for s in summaries
                ]
                vals[pl] = mean(split_means)
            lines_out.append(
                f"| {cap:,} | {att_mean:.1f} | {vals['dry']:.1f} | {vals['flood']:.1f} | "
                f"{vals['flood-revised']:.1f} | {vals['conventional']:.1f} | **{vals['flood-gp']:.1f}** | "
                f"{vals['flood-wet75']:.1f} | {vals['flood-v1-gp']:.1f} |"
            )
        lines_out.append("")
        lines_out.append("### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)")
        lines_out.append("")
        lines_out.append(
            "| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |"
        )
        lines_out.append("|---|---:|---:|---:|---:|---:|---:|---:|")
        for left, right in COMPARE_PAIRS:
            tot_w = tot_t = tot_l = 0
            all_deltas, all_pps = [], []
            for cap in caps:
                split_deltas = []
                w = t = l = 0
                cap_pps = []
                for s in summaries:
                    pairs = [p for p in s["pairs"] if p["cap"] == cap and (p["left"], p["right"]) == (left, right)]
                    split_deltas.append(mean(p["deliveredDifference"] for p in pairs))
                    cap_pps.extend(p["percentagePointDifference"] for p in pairs)
                    for p in pairs:
                        w += p["outcome"] == "win"
                        t += p["outcome"] == "tie"
                        l += p["outcome"] == "loss"
                tot_w += w
                tot_t += t
                tot_l += l
                all_deltas.extend(split_deltas)
                all_pps.extend(cap_pps)
                lines_out.append(
                    f"| `{left}` vs `{right}` | {cap:,} | {split_deltas[0]:+.1f} | {split_deltas[1]:+.1f} | "
                    f"{split_deltas[2]:+.1f} | {mean(split_deltas):+.1f} | {mean(cap_pps):+.2f} | {w} / {t} / {l} |"
                )
            lines_out.append(
                f"| **`{left}` vs `{right}` (All caps)** | **All** | — | — | — | **{mean(all_deltas):+.1f}** | "
                f"**{mean(all_pps):+.2f}** | **{tot_w} / {tot_t} / {tot_l}** |"
            )
        lines_out.append("")

        # Common-case trip lengths for flood-gp vs dry
        lines_out.append("### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)")
        lines_out.append("")
        for cap in caps:
            gp_used = [r["used"] for s in summaries for r in s["runs"] if r["cap"] == cap and r["planner"] == "flood-gp"]
            dr_used = [r["used"] for s in summaries for r in s["runs"] if r["cap"] == cap and r["planner"] == "dry"]
            gp_pairs = [p for s in summaries for p in s["pairs"] if p["cap"] == cap and (p["left"], p["right"]) == ("flood-gp", "dry")]
            gained = sum(p["onlyLeft"] for p in gp_pairs)
            lost = sum(p["onlyRight"] for p in gp_pairs)
            mean_dt = mean(p["meanTripDifferenceM"] for p in gp_pairs if p["meanTripDifferenceM"] is not None)
            shorter = sum(p["leftShorter"] for p in gp_pairs)
            longer = sum(p["rightShorter"] for p in gp_pairs)
            lines_out.append(
                f"- **Cap {cap:,} m:** `flood-gp` used {min(gp_used):,}–{max(gp_used):,} m vs `dry` "
                f"{min(dr_used):,}–{max(dr_used):,} m; gained **{gained}** deliveries and lost **{lost}**; "
                f"common-case trip delta averaged **{mean_dt:+.1f} m** (`flood-gp` shorter {shorter}×, longer {longer}×)."
            )
        lines_out.append("")

    report_path = out_dir(city) / "REPORT.md"
    report_path.write_text("\n".join(lines_out) + "\n", encoding="utf-8")
    print(f"Wrote {report_path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--city", choices=CITIES, default="jayanagar")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--check-repeat", action="store_true", help="Verify Split 1 determinism without overwriting")
    args = parser.parse_args()
    city = args.city

    if args.check_repeat:
        with ProcessPoolExecutor(max_workers=args.workers) as pool:
            futures = [pool.submit(grow_wet75, city, 1, seed, repeat=True) for seed in SEEDS]
            for f in as_completed(futures):
                f.result()
        fit_split(city, 1, repeat=True)
        freeze_fresh_test(city, repeat=True)
        for role in ("practice", "final", "fresh-test"):
            score_role(city, role, splits=(1,), repeat=True)
        print("Repeat check passed identically for Split 1 and fresh-test masks.")
        return

    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(grow_wet75, city, split, seed) for split in SPLITS for seed in SEEDS]
        for f in as_completed(futures):
            f.result()

    with ProcessPoolExecutor(max_workers=min(args.workers, len(SPLITS))) as pool:
        futures = [pool.submit(fit_split, city, split) for split in SPLITS]
        for f in as_completed(futures):
            f.result()

    freeze_fresh_test(city)
    all_summaries = {role: score_role(city, role) for role in ("practice", "final", "fresh-test")}
    build_report(city, all_summaries)


if __name__ == "__main__":
    main()
