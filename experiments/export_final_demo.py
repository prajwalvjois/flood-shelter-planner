"""Export the data bundle for the final offline demo (final/Flood Shelters Final Demo.html).

Read-only with respect to all locked and saved experiment outputs. For the showcased run
(split 1, seed 51) it:
  * replays the saved 75%-wet slime-mould growth while recording strength snapshots, and
    asserts the replay ends on exactly the saved strengths;
  * replays `grow_and_prune_design` step by step (overgrow, prune, trim, refill) and asserts
    each result equals the saved `flood-gp` plan;
  * copies plans, unseen fresh-test floods and per-case outcomes from the saved results;
  * aggregates all 5 seeds x 3 splits into the headline result tables.

Output: final/data.json
"""

import hashlib
import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path
from statistics import mean

import numpy as np

from study_inputs import CITIES, OUT, ROOT, SPLITS, load_map, lines, masks, read
from study_plans import PracticeGains, load_plans, practice_events, strength_score
from flood_grow_prune import (OVERGROW_M, WET_PROB, _connected_ok, _prune_zero, fresh_split_path,
                              growth_path, out_dir, plans_path, wet75_weights)
from prepare import projection
from benchmark import OpenNetwork, ROUNDS, Random

SPLIT, SEED = 1, 51
FRAME_EVERY = 200
SHOWN = ("dry", "flood", "flood-revised", "conventional", "flood-gp")
OPPONENTS = ("dry", "flood", "flood-revised", "conventional")
DEMO = ROOT / "final"
LABELS = dict(velachery="Velachery, Chennai", jayanagar="Jayanagar 4th Block, Bengaluru")
OSM = dict(velachery=ROOT / "district" / "velachery.osm",
           jayanagar=OUT / "maps" / "jayanagar" / "roads-snapshot.osm")
BG_SKIP = {"proposed", "bus_stop", "construction", "platform", "elevator"}


def flat(points, project):
    out = []
    for p in points:
        x, y = project(p)
        out += [round(x), round(y)]
    return out


def inside(points, project, limit=1500):
    return any(max(map(abs, project(p))) <= limit for p in points)


def background(city, project):
    """Faint context from the saved OSM snapshot: all mapped streets/paths, plus water."""
    root = ET.parse(OSM[city]).getroot()
    nodes = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node")}
    streets, major, water = [], [], []
    for way in root.findall("way"):
        tags = {t.get("k"): t.get("v") for t in way.findall("tag")}
        pts = [nodes[r.get("ref")] for r in way.findall("nd") if r.get("ref") in nodes]
        if len(pts) < 2 or not inside(pts, project):
            continue
        hw = tags.get("highway")
        if hw and hw not in BG_SKIP:
            target = major if hw.split("_")[0] in ("primary", "secondary", "trunk") else streets
            target.append(flat(pts, project))
        elif (tags.get("natural") == "water" or "water" in tags) and pts[0] == pts[-1]:
            water.append(flat(pts, project))
    return dict(streets=streets, major=major, water=water)


def record_growth(city, net, project):
    """Replay the saved wet75 growth for (SPLIT, SEED), keeping snapshots."""
    events = practice_events(city, SPLIT)
    practice = masks(events)
    topologies = [OpenNetwork(net, mask) for mask in (*practice, ())]
    demand, weather = Random(SEED), Random(SEED + 900)
    strength = np.ones(len(net.u))
    sequence = hashlib.sha256()
    timing = dict(sparseSolves=0.0)
    frames = [dict(round=0, flood=-1, shelter=-1, s=[1000] * len(net.u))]
    for r in range(1, ROUNDS + 1):
        sink = net.shelters[int(demand.draw() * len(net.shelters))]
        mask = int(weather.draw() * len(practice)) if weather.draw() < WET_PROB else -1
        sequence.update(f"{sink},{mask}\n".encode())
        result = topologies[mask].signal(strength, sink, timing)
        if result is not None:
            _, signal = result
            powered = signal**1.4
            strength = np.maximum(0.001, strength + 0.01 * (2 * powered / (1 + powered) - strength))
        if r % FRAME_EVERY == 0:
            frames.append(dict(round=r, flood=mask, shelter=net.shelters.index(sink),
                               s=[int(round(1000 * v)) for v in strength]))
    saved = read(growth_path(city, SPLIT, SEED))
    assert sequence.hexdigest() == saved["sequence"], "growth sequence drifted"
    assert strength.tolist() == saved["strength"], "growth replay drifted"
    floods = [dict(c=[round(v) for v in project(e["center"])], r=e["radiusM"]) for e in events]
    return dict(frames=frames, practiceFloods=floods, rounds=ROUNDS, wetShare=WET_PROB)


def record_prune(net, base, cap, strength, scoring, saved_roads):
    """Same logic as flood_grow_prune.grow_and_prune_design, logging each stage."""
    horizon = cap + OVERGROW_M
    over, cur = [], list(base)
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
    overgrown_m = net.used(cur)

    kept = _prune_zero(net, base, over, strength, scoring.practice)
    pruned = [b for b in over if b not in kept]
    trimmed, repruned = [], []
    while net.used(list(base) + [e for b in kept for e in b]) > cap:
        full = list(base) + [e for b in kept for e in b]
        cur_srv = net.served(set(full), scoring.practice)
        cands = []
        for i in range(len(kept)):
            cand = kept[:i] + kept[i + 1:]
            roads = list(base) + [e for b in cand for e in b]
            if _connected_ok(net, roads):
                loss = cur_srv - net.served(set(roads), scoring.practice)
                length = net.used(kept[i])
                cands.append((loss / length, strength_score(net, strength, kept[i], length), -length, i))
        trimmed.append(kept.pop(min(cands)[3]))
        before = list(kept)
        kept = _prune_zero(net, base, kept, strength, scoring.practice)
        repruned += [b for b in before if b not in kept]

    selected = list(base) + [e for b in kept for e in b]
    refill = []
    while True:
        roads = frozenset(selected)
        spare = min(500, cap - net.used(roads))
        if spare <= 0:
            break
        opts = scoring.options(roads, spare)
        if not opts:
            break
        best = max(opts, key=lambda o: (o[2] > 0, strength_score(net, strength, o[0], o[1]), -o[1]))
        refill.append(best[0])
        selected.extend(best[0])
    assert selected == saved_roads, "prune replay drifted from saved flood-gp plan"
    return dict(cap=cap, overgrown=over, overgrownM=overgrown_m, pruned=pruned, trimmed=trimmed, repruned=repruned,
                refill=refill, finalM=net.used(selected))


def outcome_codes(cases, plan_records):
    """Per plan: one char per (flood, shelter): d delivered, m missed (avoidable), x impossible."""
    full = cases["fullM"]
    codes = {}
    for p in plan_records:
        codes[p["key"]] = "".join("x" if f is None else ("d" if m is not None else "m")
                                  for f, m in zip(full, p["metres"], strict=True))
    return codes


def aggregates(city):
    out = {}
    for role in ("final", "fresh-test"):
        sums = [read(out_dir(city) / "results" / role / f"{city}-{s}.summary.json") for s in SPLITS]
        caps = sorted({r["cap"] for r in sums[0]["runs"]})
        rates = {p: [100 * mean(r["delivered"] / s["attainable"] for s in sums for r in s["runs"]
                                if r["cap"] == cap and r["planner"] == p) for cap in caps] for p in SHOWN}
        h2h = {}
        for opp in OPPONENTS:
            per_cap = []
            for cap in caps:
                rows = [p for s in sums for p in s["pairs"]
                        if p["cap"] == cap and (p["left"], p["right"]) == ("flood-gp", opp)]
                assert len(rows) == 15
                per_cap.append(dict(win=sum(p["outcome"] == "win" for p in rows),
                                    tie=sum(p["outcome"] == "tie" for p in rows),
                                    loss=sum(p["outcome"] == "loss" for p in rows),
                                    delta=mean(p["deliveredDifference"] for p in rows)))
            h2h[opp] = per_cap
        out[role] = dict(caps=caps, rates=rates, headToHead=h2h,
                         attainable=mean(s["attainable"] for s in sums), floods=96 * len(sums))
    return out


def export_city(city):
    net = load_map(city)
    summary = read(OUT / "maps" / f"{city}.json")
    center, caps = summary["center"], summary["caps"]
    project = projection(center)
    base = net.base()
    geometry = lines(city)
    print(city, "growth replay...", flush=True)
    growth = record_growth(city, net, project)

    stage5 = read(plans_path(city, SPLIT))["plans"]
    older = load_plans(city, SPLIT, ("controls", "variants"))
    strength, _ = wet75_weights(city, SPLIT, SEED)
    scoring = PracticeGains(net, masks(practice_events(city, SPLIT)))

    plans, prune = {}, []
    for cap in caps:
        for planner in SHOWN:
            pool = stage5 if planner == "flood-gp" else older
            want_seed = None if planner == "conventional" else SEED
            (p,) = [x for x in pool if x["planner"] == planner and x["cap"] == cap and x["seed"] == want_seed]
            assert p["roads"][: len(base)] == base, (planner, cap)
            plans[f"{planner}@{cap}"] = dict(planner=planner, cap=cap, used=p["used"],
                                            extra=p["roads"][len(base):])
            if planner == "flood-gp":
                prune.append(record_prune(net, base, cap, strength, scoring, p["roads"]))

    cases = read(out_dir(city) / "results" / "fresh-test" / f"{city}-{SPLIT}.cases.json")
    records = []
    for key, p in plans.items():
        (rec,) = [r for r in cases["plans"] if r["planner"] == p["planner"] and r["cap"] == p["cap"]
                  and r["seed"] == (None if p["planner"] == "conventional" else SEED)]
        assert rec["used"] == p["used"]
        records.append(dict(key=key, metres=rec["metres"]))
    events = read(fresh_split_path(city, SPLIT))
    assert [e["id"] for e in events] == cases["floodIds"]

    return dict(
        id=city, label=LABELS[city], center=center, caps=caps, baseM=net.used(base),
        depot=net.depot, shelters=net.shelters,
        nodes=[[round(v) for v in project(c)] for c in net.map["coordinates"]],
        roads=[[int(net.u[i]), int(net.v[i]), int(net.length[i]), flat(geometry[i], project)]
               for i in range(len(net.u))],
        base=base, background=background(city, project), growth=growth, prune=prune, plans=plans,
        test=dict(floods=[dict(id=e["id"], c=[round(v) for v in project(e["center"])], r=e["radiusM"],
                               closed=e["closed"]) for e in events],
                  fullM=cases["fullM"], outcomes=outcome_codes(cases, records),
                  metres={r["key"]: r["metres"] for r in records}),
        results=aggregates(city),
    )


def main():
    data = dict(split=SPLIT, seed=SEED, overgrowM=OVERGROW_M, frameEvery=FRAME_EVERY,
                cities={c: export_city(c) for c in CITIES})
    DEMO.mkdir(exist_ok=True)
    path = DEMO / "data.json"
    path.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print("Wrote", path, f"{path.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
