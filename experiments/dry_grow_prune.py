"""Ablation: overgrow-and-prune applied to the ORIGINAL DRY slime-mould strengths (`dry-gp`).

Question answered: does the flood-aware planner's win come from practising with floods while
growing, or from the overgrow-and-prune selection alone?

`dry-gp` = the 2012-style dry growth (no floods during growth, existing saved strengths)
           + exactly the same `grow_and_prune_design` used by `flood-gp`.
Pruning still uses each split's practice floods, as in `flood-gp`.

Reads locked Stage 4 files and saved Stage 5 plans without modifying them. All outputs go to
experiments/dry-gp-ablation-v1/.
"""

import argparse
from concurrent.futures import ProcessPoolExecutor
from statistics import mean

from study_inputs import CITIES, OUT, ROOT, SEEDS, SPLITS, fingerprint, load_map, masks, panel, read, save
from study_plans import PracticeGains, load_plans, practice_events, weights
from study_results import core_roads, evaluate, make_scorer, summarize
from flood_grow_prune import fresh_split_path, grow_and_prune_design, plans_path

ABLATION = ROOT / "experiments" / "dry-gp-ablation-v1"
ROLES = ("practice", "final", "fresh-test")
PLANNERS = ("dry", "flood", "flood-gp", "flood-v1-gp", "dry-gp")
PAIRS = (("flood-gp", "dry-gp"), ("dry-gp", "dry"), ("flood-gp", "dry"), ("flood-v1-gp", "dry-gp"))


def fit(city, split):
    """Design dry-gp plans for one city/split (5 seeds x 3 caps)."""
    net = load_map(city)
    caps = read(OUT / "maps" / f"{city}.json")["caps"]
    base = net.base()
    events = practice_events(city, split)
    scoring = PracticeGains(net, masks(events))
    plans = []
    for seed in SEEDS:
        strength, growth_hash = weights(city, split, "dry", seed)
        for cap in caps:
            roads = grow_and_prune_design(net, base, cap, strength, scoring)
            plans.append(dict(planner="dry-gp", seed=seed, cap=cap, used=net.used(roads),
                              roads=roads, growthSHA256=growth_hash))
    payload = dict(city=city, split=split, practiceSHA256=fingerprint(events), plans=plans)
    save(ABLATION / city / "plans" / f"{split}-dry-gp.json", payload)
    return payload


def existing_plans(city, split):
    old = [p for p in load_plans(city, split, ("controls",)) if p["planner"] in ("dry", "flood")]
    stage5 = read(plans_path(city, split))
    assert stage5["practiceSHA256"] == fingerprint(practice_events(city, split))
    return old + [p for p in stage5["plans"] if p["planner"] in ("flood-gp", "flood-v1-gp")]


def paired(cases):
    plans = {(p["cap"], p["planner"], p["seed"]): p for p in cases["plans"]}
    out = []
    for cap in sorted({p["cap"] for p in cases["plans"]}):
        for left, right in PAIRS:
            for seed in SEEDS:
                a, b = plans[cap, left, seed], plans[cap, right, seed]
                only_l = only_r = 0
                for full, x, y in zip(cases["fullM"], a["metres"], b["metres"], strict=True):
                    if full is None:
                        continue
                    only_l += x is not None and y is None
                    only_r += y is not None and x is None
                d = only_l - only_r
                out.append(dict(cap=cap, left=left, right=right, seed=seed, delta=d,
                                outcome="win" if d > 0 else "loss" if d < 0 else "tie"))
    return out


def run(city, split):
    new = fit(city, split)
    net = load_map(city)
    center = read(OUT / "maps" / f"{city}.json")["center"]
    core = core_roads(city, center)
    scorer = make_scorer(net, audit=True)
    plans = existing_plans(city, split) + new["plans"]
    result = {}
    for role in ROLES:
        events = read(fresh_split_path(city, split)) if role == "fresh-test" else panel(city, split, role)
        cases = evaluate(net, plans, events, core, scorer)
        summary = dict(city=city, split=split, role=role, **summarize(cases), pairs=paired(cases))
        save(ABLATION / city / "results" / role / f"{split}.summary.json", summary)
        result[role] = summary
    print("Done", city, split, flush=True)
    return city, split, result


def report(all_results):
    out = [
        "# Ablation: overgrow-and-prune on the original dry mould (`dry-gp`)",
        "",
        "`dry-gp` = 2012-style dry slime-mould growth (no floods while growing) + the same overgrow-and-prune "
        "selection as `flood-gp`. Pruning still tests roads against each split's practice floods.",
        "",
        "Run after the main results were locked (tag `v2.0-results-locked`); it does not change any earlier result.",
        "",
    ]
    for city in CITIES:
        out += [f"## {city.capitalize()}", ""]
        for role in ROLES:
            summaries = [all_results[city, s][role] for s in SPLITS]
            caps = sorted({r["cap"] for r in summaries[0]["runs"]})
            att = mean(s["attainable"] for s in summaries)
            out += [f"### {role} floods: attainable-delivery rate (mean of 5 seeds x 3 splits)", "",
                    "| Cap (m) | " + " | ".join(f"`{p}`" for p in PLANNERS) + " |",
                    "|---:|" + "---:|" * len(PLANNERS)]
            for cap in caps:
                cells = []
                for p in PLANNERS:
                    rates = [r["delivered"] / s["attainable"] for s in summaries for r in s["runs"]
                             if r["cap"] == cap and r["planner"] == p]
                    cells.append(f"{100 * mean(rates):.1f}%")
                out.append(f"| {cap:,} | " + " | ".join(cells) + " |")
            out += ["", f"Mean attainable deliveries per panel: {att:.1f}", "",
                    "| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |", "|---|---:|---:|"]
            for left, right in PAIRS:
                rows = [p for s in summaries for p in s["pairs"] if (p["left"], p["right"]) == (left, right)]
                w = sum(p["outcome"] == "win" for p in rows)
                t = sum(p["outcome"] == "tie" for p in rows)
                l = sum(p["outcome"] == "loss" for p in rows)
                out.append(f"| `{left}` vs `{right}` | {mean(p['delta'] for p in rows):+.1f} | {w} / {t} / {l} |")
            out.append("")
    (ABLATION / "REPORT.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("Wrote", ABLATION / "REPORT.md")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    jobs = [(c, s) for c in CITIES for s in SPLITS]
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        results = {(c, s): r for c, s, r in pool.map(run, *zip(*jobs))}
    report(results)


if __name__ == "__main__":
    main()
