"""Rebuild the report from retained case distances and paired outcomes."""

from statistics import mean
import platform

import networkx as nx
import numpy as np
import scipy

from study_inputs import CITIES, OUT, ROOT, SPLITS, frozen_rules, map_dir, read, save, save_bytes, sha
from study_plans import growth_file
from study_results import CONTROL_PAIRS, LOCK, RESULTS, VARIANT_PAIRS, contrast_summary, paired, summarize

NAMES = dict(velachery="Velachery", jayanagar="Jayanagar", conventional="Conventional",
             dry="Dry", flood="Flood-aware", **{"dry-revised": "Revised dry", "flood-revised": "Revised flood-aware"})


def wtl(rows):
    return "/".join(str(sum(row[k] for row in rows)) for k in ("win", "tie", "loss"))


def by_pair(rows, city, left, right):
    return [r for r in rows if (r["city"], r["left"], r["right"]) == (city, left, right)]


def checked_scores(role):
    summaries = []
    for path in sorted((RESULTS / role).glob("*.summary.json")):
        row = read(path)
        cases = read(path.with_name(path.name.replace(".summary.json", ".cases.json")))
        assert all(row[key] == value for key, value in summarize(cases).items())
        assert row["pairs"] == paired(cases, role in ("validation", "final"))
        summaries.append(row)

    def key(row):
        return tuple(row[k] for k in ("city", "cap", "left", "right", "split", "panel"))

    assert sorted(contrast_summary(summaries), key=key) == sorted(
        read(RESULTS / role / "contrasts.json"), key=key)
    return summaries


def contrasts_table(lines, rows, city, caps, pairs):
    lines.extend(["| Comparison | Cap (m) | Split 1 | Split 2 | Split 3 | Mean deliveries | W/T/L |",
                  "|---|---:|---:|---:|---:|---:|---:|"])
    for left, right in pairs:
        for cap in caps:
            series = [r for r in by_pair(rows, city, left, right) if r["cap"] == cap]
            assert [r["split"] for r in series] == list(SPLITS)
            changes = [r["meanDifference"] for r in series]
            cells = " | ".join(f"{value:+.1f}" for value in changes)
            lines.append(f"| {NAMES[left]} vs {NAMES[right]} | {cap:,} | {cells} |"
                         f" {mean(changes):+.1f} | {wtl(series)} |")
    lines.append("")


def panel_table(lines, summaries):
    lines.extend(["| City and split | Attainable / attempts | Impossible | Base delivered | Base missed |"
                  " Access added by buffer | Shorter trips with buffer |",
                  "|---|---:|---:|---:|---:|---:|---:|"])
    for s in summaries:
        b = s["boundary"]
        lines.append(f"| {NAMES[s['city']]} {s['practiceSplit']} | {s['attainable']} / {s['attempts']} |"
                     f" {s['impossible']} | {s['baseDelivered']} | {s['baseMissed']} |"
                     f" {b['addedAccess']} | {b['shorterTrips']} |")
    lines.append("")


def run_table(lines, summaries, city, caps, planners):
    lines.extend(["| Split | Cap (m) | Planner | Deliveries | Attainable misses | Prepared metres |",
                  "|---:|---:|---|---:|---:|---:|"])
    for s in summaries:
        if s["city"] != city:
            continue
        for cap in caps:
            for name in planners:
                runs = [r for r in s["runs"] if (r["cap"], r["planner"]) == (cap, name)]
                lengths = sorted(r["used"] for r in runs)
                used = f"{lengths[0]:,}" if lengths[0] == lengths[-1] else f"{lengths[0]:,}–{lengths[-1]:,}"
                lines.append(f"| {s['practiceSplit']} | {cap:,} | {NAMES[name]} |"
                             f" {mean(r['delivered'] for r in runs):g} |"
                             f" {mean(r['missed'] for r in runs):g} | {used} |")
    lines.append("")


def add_cross_scoring(lines, comparison, maps):
    lines.extend(["## Sensitivity to practice and test floods", "",
                  "Across a row, the plan stays fixed while the test panel changes. Down a column, "
                  "the test panel stays fixed while practice changes. Cells show mean deliveries "
                  "gained or lost, with attainable-delivery percentage points in parentheses.", "",
                  "| City | Cap (m) | Flood-aware compared with | Practice split | Panel 1 | Panel 2 | Panel 3 |",
                  "|---|---:|---|---:|---:|---:|---:|"])
    cross = contrast_summary(comparison)
    variation = []
    for city in CITIES:
        for cap in maps[city]["caps"]:
            for other in ("conventional", "dry"):
                array = [r for r in by_pair(cross, city, "flood", other) if r["cap"] == cap]
                diagonal = [r["meanDifference"] for r in array if r["split"] == r["panel"]]
                sign = "crossed zero" if min(diagonal) < 0 < max(diagonal) else "kept the same direction or tied"
                variation.append(f"- {NAMES[city]} at {cap:,} m versus {NAMES[other].lower()} ranged from "
                                 f"{min(diagonal):+.1f} to {max(diagonal):+.1f} on the three matched splits "
                                 f"and {sign}.")
                for split in SPLITS:
                    cells = " | ".join(f"{r['meanDifference']:+.1f} ({r['meanPercentagePoints']:+.2f})"
                                       for r in array if r["split"] == split)
                    lines.append(f"| {NAMES[city]} | {cap:,} | {NAMES[other]} | {split} | {cells} |")
    lines.extend(["", *variation, ""])


def add_diagnosis(lines):
    practice = [r for r in read(OUT / "diagnostics" / "practice.json") if r["planner"] == "flood"]
    archived = [r for r in practice if r["split"] == 0]
    fresh = [r for r in practice if r["split"]]
    plan = next(r for r in fresh if r["zeroDespitePositive"])
    step = next(s for s in plan["steps"] if s["chosen"]["gain"] == 0 and s["positive"])
    chosen, alternative = step["chosen"], step["bestGain"]
    lines.extend(["## Why the original ranking missed deliveries", "",
                  f"In Velachery, {sum(bool(r['zeroDespitePositive']) for r in archived)} of 15 archived "
                  f"plans and {sum(bool(r['zeroDespitePositive']) for r in fresh)} of 45 fresh plans chose "
                  "a bypass that restored zero immediate deliveries while a positive-gain alternative fit. "
                  "Repeated choices on common prefixes make these descriptive counts.", "",
                  f"In fresh split {plan['split']}, cap {plan['cap']:,} m, seed {plan['seed']}, "
                  f"step {step['step']}, the planner spent {chosen['lengthM']} m to restore zero immediate "
                  f"practice deliveries. A {alternative['lengthM']} m alternative restored "
                  f"{alternative['gain']}. Its strength was {alternative['strength']:.5f}, compared "
                  f"with {chosen['strength']:.5f} for the chosen bypass.", "",
                  f"Across the fresh plans, removing one initially zero-gain bypass from a completed "
                  f"plan cost practice deliveries in {sum(r['initiallyZeroLaterDependency'] for r in fresh)} "
                  "checks. The same delivery can depend on several bypasses. The revised rule gives "
                  "priority to a bypass with positive immediate gain and uses the existing strength "
                  "ranking within that group. When every option has zero gain, it uses the original "
                  "ranking. Both growth types use this same change.", "",
                  "| Practice split | Affected plans | No positive option | Positive choice below best gain/metre |"
                  " Wet rounds requested / skipped | Unique wet plans by cap |",
                  "|---|---:|---:|---:|---:|---|"])
    for split in (0, *SPLITS):
        rows = [r for r in practice if r["split"] == split]
        stats = [read(growth_file("velachery", split, "flood", seed))["statistics"] for seed in range(51, 56)]
        unique = [len({r["planSHA256"] for r in rows if r["cap"] == cap})
                  for cap in sorted({r["cap"] for r in rows})]
        lines.append(f"| {'Archive' if split == 0 else split} | {sum(bool(r['zeroDespitePositive']) for r in rows)}"
                     f" / {len(rows)} | {sum(r['allZero'] for r in rows)} |"
                     f" {sum(r['positiveButLessEfficient'] for r in rows)} |"
                     f" {sum(r['wetRequested'] for r in stats):,} / {sum(r['wetSkipped'] for r in stats):,} |"
                     f" {', '.join(map(str, unique))} |")
    lines.append("")


def add_final_city(lines, city, final, final_pairs, caps):
    lines.extend([f"### {NAMES[city]} final results", "",
                  "Positive delivery differences favour the first planner. Each split column "
                  "averages five pairs, and W/T/L counts wins, ties and losses across 15 pairs.", ""])
    contrasts_table(lines, final_pairs, city, caps, (*CONTROL_PAIRS, *VARIANT_PAIRS))
    primary = by_pair(final_pairs, city, "flood-revised", "flood")
    for cap in caps:
        series = [r["meanPercentagePoints"] for r in primary if r["cap"] == cap]
        lines.append(f"- At {cap:,} m, revised flood-aware changed the attainable-delivery rate by "
                     f"{mean(series):+.2f} percentage points on average. The three split effects were "
                     + ", ".join(f"{n:+.2f}" for n in series) + " points.")
    lines.extend(["", "Deliveries and misses are five-seed means except for conventional's single "
                  "result. Prepared metres give the actual length or the range across seeds.", ""])
    run_table(lines, final, city, caps, ("conventional", "dry", "flood", "dry-revised", "flood-revised"))
    cases = [p for s in final if s["city"] == city for p in s["pairs"]
             if (p["left"], p["right"]) == ("flood-revised", "flood")]
    common = sum(p["both"] for p in cases)
    average = sum(p["both"] * (p["meanTripDifferenceM"] or 0) for p in cases) / common
    lines.extend([f"Across the paired runs, revised flood-aware gained {sum(p['onlyLeft'] for p in cases):,} "
                  f"deliveries and lost {sum(p['onlyRight'] for p in cases):,} compared with original "
                  f"flood-aware. Among the {common:,} deliveries made by both, the revised trip averaged "
                  f"{average:+.1f} m relative to the original. The revised trip was shorter in "
                  f"{sum(p['leftShorter'] for p in cases):,} cases and longer in "
                  f"{sum(p['rightShorter'] for p in cases):,}. Each run's common-case trip mean and median "
                  "are in the paired records.", ""])


def report():
    comparison = checked_scores("comparison")
    validation = checked_scores("validation")
    final = checked_scores("final")
    initial = [s for s in comparison if s["practiceSplit"] == s["panel"]]
    initial_pairs, final_pairs = contrast_summary(initial), contrast_summary(final)
    maps = {city: read(OUT / "maps" / f"{city}.json") for city in CITIES}
    source = read(map_dir("jayanagar") / "provenance.json")
    reproduction = read(OUT / "diagnostics" / "reproduction.json")
    lock = read(LOCK)
    lines = ["# Keeping Flood Shelters Supplied", "", "## Results in brief", ""]
    for city in CITIES:
        original = by_pair(initial_pairs, city, "flood", "conventional")
        revised = by_pair(final_pairs, city, "flood-revised", "flood")
        conventional = by_pair(final_pairs, city, "flood-revised", "conventional")
        dry = by_pair(final_pairs, city, "flood-revised", "dry-revised")
        lines.append(f"- **{NAMES[city]}.** Original flood-aware versus conventional had "
                     f"**{wtl(original)} wins/ties/losses** on the first comparison. On the final floods, "
                     f"revised flood-aware had **{wtl(revised)}** against its original, "
                     f"**{wtl(conventional)}** against conventional and **{wtl(dry)}** against revised dry. "
                     f"The common base used {maps[city]['baseM']:,} m.")
    changes = {}
    for city in CITIES:
        rows = by_pair(final_pairs, city, "flood-revised", "flood")
        changes[city] = [mean(r["meanDifference"] for r in rows if r["cap"] == cap) for cap in maps[city]["caps"]]
    vel, jay = changes["velachery"], changes["jayanagar"]
    lines.extend(["", f"From the smallest to the largest cap, the ranking change averaged "
                  f"{vel[0]:+.1f}, {vel[1]:+.1f} and {vel[2]:+.1f} deliveries per panel in Velachery, "
                  f"and {jay[0]:+.1f}, {jay[1]:+.1f} and {jay[2]:+.1f} in Jayanagar. "
                  "The clearest gain was at the smallest cap in each city. At the two larger caps "
                  "in Jayanagar the original flood-aware ranking delivered more on average."])
    lines.extend(["", "The saved Velachery test had 686 attainable deliveries out of 768 attempts. "
                  "Original flood-aware lost all 15 comparisons to conventional. Against dry it "
                  "won 2, tied 0 and lost 13. The shared 7,001 m base delivered 562 times.", "",
                  "A win means more deliveries on the same test floods. The five seeds share each "
                  "panel and use the same conventional plan for a given cap. The counts describe these "
                  "synthetic floods and hypothetical delivery sites.", "",
                  "## The two maps", "",
                  "| Map | Junctions | Roads | Base (m) | Caps (m) | Initial feasible bypasses |",
                  "|---|---:|---:|---:|---|---:|"])
    for city, s in maps.items():
        lines.append(f"| {NAMES[city]} | {s['nodes']} | {s['roads']} | {s['baseM']:,} | "
                     f"{', '.join(format(c, ',') for c in s['caps'])} | {s['initialBypassCount'][0]} |")
    lines.extend(["", "Each map uses a 2 × 2 km core with a 280 m routing buffer, one depot and eight "
                  "shelters. The model retains eligible two-way streets in the largest component. "
                  "The road caps use 125%, 150% and 175% of the shared base, rounded to 10 m.", "",
                  f"Jayanagar 4th Block was fixed at 77.5840° E, 12.9290° N before scoring. The main "
                  f"API hit its node limit. The dated Overpass extract kept highway ways and their "
                  f"referenced nodes using the planned query bounds, as of {source['queryDateUTC']}. "
                  "The raw extract and provenance preserve the query, time and checksum. Map data "
                  "© OpenStreetMap contributors. [ODbL licence](https://www.openstreetmap.org/copyright)", "",
                  "## First comparison with the original planners", "",
                  "Each test panel has 768 shelter attempts. An attainable miss is a delivery the "
                  "full eligible network could make under the same closure. Prepared metres count "
                  "every selected road once, including the base. Trip metres measure one delivery.", ""])
    panel_table(lines, initial)
    for city in CITIES:
        lines.extend([f"### {NAMES[city]} original planners", "",
                      "Cells give mean delivery differences over the five matched seeds.", ""])
        contrasts_table(lines, initial_pairs, city, maps[city]["caps"], CONTROL_PAIRS)
        run_table(lines, initial, city, maps[city]["caps"], ("conventional", "dry", "flood"))
    add_cross_scoring(lines, comparison, maps)
    add_diagnosis(lines)
    lines.extend(["## Validation and final floods", "",
                  f"The shared Velachery validation panel had {validation[0]['attainable']} attainable "
                  f"deliveries. The revised flood-aware ranking recorded {wtl([lock['validationOutcomes']])} "
                  "wins/ties/losses against the original there. The plans and evaluation code were "
                  "locked before scoring the final panels.", ""])
    panel_table(lines, final)
    for city in CITIES:
        add_final_city(lines, city, final, final_pairs, maps[city]["caps"])
    lines.extend(["## Sampling and verification", "",
                  "Radii were 90, 150 or 210 m. A circle closes each road whose polyline it touches. "
                  "There were 960 fresh Velachery closure sets, excluding the 192 archive sets, and "
                  "864 fresh Jayanagar closure sets. Distinct masks give distinct patterns more "
                  "representation. Sites and street geometry affect which closures are accepted.", "",
                  "| City and panel | Median maximum Jaccard range | Median geographic overlap range |",
                  "|---|---:|---:|"])
    for role, rows in (("initial", initial), ("validation", validation), ("final", final)):
        for city in CITIES:
            stats = [r["eventStatistics"] for r in rows if r["city"] == city]
            if stats:
                jaccard = [s["maxPracticeJaccard"]["median"] for s in stats]
                overlap = [s["fractionPracticeCirclesOverlapping"]["median"] for s in stats]
                lines.append(f"| {NAMES[city]} {role} | {min(jaccard):.1%}–{max(jaccard):.1%} | "
                             f"{min(overlap):.1%}–{max(overlap):.1%} |")
    lines.extend(["", "Jaccard is the share of closed roads two floods have in common out of their "
                  "combined closed roads. Geographic overlap counts practice circles that touch the "
                  "test circle. Similar floods remain possible across different roles.", "",
                  "The new interface reproduced all 33 historical plans in road order, along with their "
                  "lengths, missed deliveries and ten growth sequence hashes. A separate NetworkX route "
                  "solver checked the final shortest routes. Offline repeat regenerated the masks, "
                  "retrained and rescored the first split in each city and verified the selection "
                  f"steps of all {sum(reproduction['auditedPlans'].values())} fresh plans.", "",
                  "### Reproduce from the archived snapshots", "",
                  "- [Per-seed and case results](results/) hold each outcome, trip distance and paired comparison. "
                  "Each case array is ordered by flood ID, then by shelter, with null for unreachable trips.",
                  "- [Practice traces and the release lock](diagnostics/) contain the recorded bypass decisions.",
                  "- [Source and design files](maps/) and [split manifests](splits/) record inputs and checksums.",
                  "", "Run the following from the repository root in PowerShell.", "",
                  "```powershell",
                  *[f"python -B experiments/run_flood_study.py {stage}" for stage in
                    ("prepare", "freeze", "fit-controls", "compare", "diagnose", "fit-variant",
                     "validate", "final", "repeat", "report")],
                  "node demo/verify.cjs --velachery", "node demo/verify.cjs",
                  "python -B district/audit.py", "python -B district/study.py --check-repeat", "```"])
    save_bytes(OUT / "REPORT.md", ("\n".join(lines) + "\n").encode("utf-8"))
    save(OUT / "protocol.json", dict(
        **frozen_rules(), environment=dict(python=platform.python_version(), numpy=np.__version__,
                                           scipy=scipy.__version__, networkx=nx.__version__),
        releaseSHA256=sha(LOCK),
        outputs={p.relative_to(ROOT).as_posix(): sha(p) for p in sorted(OUT.rglob("*"))
                 if p.is_file() and p.name != "protocol.json" and "timings" not in p.parts}))
    print("Reaggregated cases and wrote", OUT / "REPORT.md", flush=True)
