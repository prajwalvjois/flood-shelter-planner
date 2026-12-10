# Keeping Flood Shelters Supplied — map and planner experiments

**Status on 5 December 2026.** The fresh-split comparisons, second locality, diagnosis and single ranking intervention described below have been completed. Use the [mini handover](MINI_HANDOVER.md) for the open questions and the [two-city report](experiments/flood-splits-v1/REPORT.md) for results.

## Starting point for the completed study

Continue in the local Windows workspace `C:\Users\PRAJWAL V JOIS\Desktop\Progamming\Bio EL`. The latest verified simulator and offline viewer are on `codex/case-picker` at commit `705cc23`. The older `v1.0-verified` tag points to `27fbde6`. Use the latest commit as the starting point for experiments. [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) contains the longer record, including the sources, preparation decisions, implementation history, and demo walkthroughs.

The professor approved this biomimetic engineering course project. Its research question is whether practising with local road closures helps a slime-mould-inspired planner choose better backup roads under a fixed budget. The plans prepare roads in advance. During a test flood a truck can use only roads that are prepared and open. The audience includes people with limited computer science background, so explain the result in terms of deliveries and road lengths.

The existing simulator, route audits, and offline demos work. The latest viewer adds results for all three planners, map-based shelter selection, flood previews, synchronized maps, and sticky Apply/Clear controls. Keep new experiments in separate output files so the existing demonstrations remain reproducible. The PowerPoints in `presentation/` are proposal material.

## How the comparison works

- **Shared base.** Each plan starts with the union of the shortest dry routes from one depot to eight hypothetical shelters. The budget is the combined length of the distinct prepared roads, including that base. Compare methods at the same cap and report the actual length each used.
- **Conventional.** Greedily adds the complete bypass that recovers the most practice shelter deliveries per added metre. The same practice split gives the same conventional plan for all five growth seeds.
- **Dry junction rule.** Uses virtual flow to update road strengths across 10,000 rounds on open roads. The fixed-street junction rule boosts bypass flow around a busy junction when a bypass carries flow. The planner ranks complete bypasses by length-weighted mean strength.
- **Flood-aware.** Uses the same strength update and bypass ranking as dry. It samples a practice flood in about 40% of growth rounds. Each dry/flood-aware pair has the same sequence of destination shelters. The growth seeds are 51–55.

An **avoidable cutoff** is one shelter–flood case where the prepared plan loses access even though the full eligible network still has an open route. Lower is better. The viewer divides delivered cases by the count the full network could deliver, then averages across growth runs. Compare shortest delivery distances separately. A route example can show a valuable detour even when the same planner has worse aggregate results.

## Verified baselines

**Sioux Falls.** The stylized benchmark has 24 nodes, 38 roads, and a 52-unit base. The default split contains 166 practice floods and 167 test floods, yielding 1,316 attainable deliveries out of 1,336 cases. At caps 64 and 76, every planner recorded 85 and 32 avoidable cutoffs respectively. At cap 88, conventional and dry recorded 20, and flood-aware recorded 14, 14, 20, 14, 14 in seed order. The Python engine reproduced the Node pilot's split, 100,000 growth inputs, and 33 final road selections. The Node command for this comparison is `node feasibility.cjs --junction`. Running it without the flag uses an earlier growth model.

**Velachery, Chennai.** The recorded OpenStreetMap snapshot covers the area around Vijayanagar. The study uses the largest connected component of eligible two-way streets, with 522 nodes and 616 modeled links. Facilities lie in a 2 × 2 km core surrounded by a 280 m routing buffer. The synthetic floods are 90, 150, or 210 m circles that close any modeled link they intersect. The frozen split has 96 practice and 96 test floods. The full eligible network can deliver in 686 of 768 cases. The 7,001 m base alone misses 124 of those deliveries.

| Road cap | Conventional cutoffs | Dry cutoffs, seeds 51–55 | Flood-aware cutoffs, seeds 51–55 |
|---:|---:|---|---|
| 8,750 m | 46 | 57, 57, 57, 57, 57 | 62, 62, 49, 62, 62 |
| 10,500 m | 23 | 25, 25, 25, 25, 25 | 27, 40, 49, 40, 26 |
| 12,250 m | 23 | 18, 25, 24, 24, 19 | 27, 24, 31, 39, 26 |

Flood-aware beat dry in 2 of 15 Velachery budget-and-seed comparisons and lost 13. Conventional beat flood-aware in all 15. All five growth seeds share the same test floods. Sioux Falls and Velachery differ in topology, closure generation, and detour search, so their results alone cannot isolate the cause. The circles and facilities are hypothetical. The results measure the prepared plans under modeled closures.

## Files and verification

| File | Role |
|---|---|
| `engine/benchmark.py` | `OpenNetwork.signal` solves flow and applies the junction rule. `grow` updates strength. `Network.design` ranks bypasses. `build` accepts an explicit split and budgets. |
| `district/prepare.py` | Converts the saved OSM snapshot to the graph and aligned road geometry. The centre, extent, and source are specific to Velachery. |
| `district/study.py` | Generates and freezes inputs, runs the study, and exports results. `LocalNetwork.bypasses` emits at most one shortest unused-road bypass per current endpoint pair, capped at 500 m. All three planners share this rule. The script currently uses fixed Velachery paths and a fixed flood seed. |
| `district/design.json`, `district/experiment.json`, `district/provenance.json` | Frozen design, results, and original map provenance. |
| `demo/benchmark.json`, `feasibility.cjs` | Frozen Sioux Falls dataset and independent Node pilot. |
| `demo/build.cjs`, `demo/verify.cjs` | Build the standalone HTML and independently check route lengths and cutoff totals. |

Use PowerShell from the workspace root. The Python pipeline uses NumPy, SciPy, and NetworkX. The viewer build and audits use Node.

```powershell
node demo/verify.cjs
node demo/verify.cjs --velachery
python -B district/audit.py
python -B district/study.py --check-repeat
```

The route audits should pass 45,704 Sioux Falls outcomes and 26,392 Velachery outcomes. The Velachery map audit checks 616 road geometries, 192 distinct flood masks, and 440 replay snapshots. The repeat command takes roughly two minutes on this machine and compares the complete regenerated experiment with the saved JSON byte for byte.

To open the offline demos, double-click `district/Velachery Flood Study.html` or `demo/Flood Relief Planner.html`. For Velachery, click **Flood test** and **Apply test flood**. The default case shows a 2,823 m dry-plan delivery and a flood-aware miss. **Flood-aware reaches** shows another case where flood-aware delivers in 2,637 m and dry misses. The full study table sits above the demonstration.

## Original brief for the completed phase

1. **Check the current baseline, then vary the floods in Velachery.** Keep the graph, facilities, budgets, growth settings, and three planners fixed. Use recorded scenario seeds and keep practice and test closure masks disjoint. Decide the splits before scoring. Document shared or overlapping masks when interpreting results.
2. **Run the same planning comparison on one additional Indian locality.** Choose it before scoring. Use a dated and attributed road extract, document eligibility and boundary decisions, and apply comparable facility placement, closure generation, budget ratios, and detour selection. Check dry access and whether the boundary masks plausible detours. Report the locality result whether the flood-aware planner wins, ties, or loses.
3. **Investigate the planner before changing the math.** One hypothesis is that road strength identifies routes with useful virtual flow while reachability scoring rewards complete paths that restore deliveries. Use practice or validation data to check that hypothesis. If a change is warranted, test one at a time against the existing planners on the same frozen scenarios, budgets, and seeds. Hold fresh test floods aside until the change is fixed.
4. **Report comparable outcomes.** Include attainable and missed deliveries, actual prepared length, paired wins/ties/losses, and any changes in surviving trip distance. Keep methods and map provenance reproducible and describe the conditions under which each result holds.
