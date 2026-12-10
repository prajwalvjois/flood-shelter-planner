# Keeping Flood Shelters Supplied experimental implementation plan

Handoff for implementation, 4 December 2026. Start on `codex/case-picker` at `705cc235daa73fa9d366963eaee653ad30118860`. Read [EXPERIMENT_HANDOVER.md](EXPERIMENT_HANDOVER.md) first. Use [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) for the original map preparation, model and demo history. The historical results below are observations. All Jayanagar results and all results for fresh floods are work for the implementation run.

The experiment asks three questions. Does the original flood-aware planner's delivery gap persist when the floods change? Does the gap change on a second street map? When road strengths favour a bypass that immediately restores no deliveries, does giving priority to a useful complete bypass help on unseen floods? Run the original three planners first. Freeze their outputs, test the single ranking change below, then open the final floods for all planners.

## 1. Starting evidence and reference values

The saved Velachery map has 522 nodes, 616 roads, one depot and eight shelters. The 96 historical test floods give 768 delivery attempts. The full eligible map can reach the shelter in 686 cases. The remaining 82 are impossible even with every eligible road prepared. The common base uses 7,001 m and delivers in 562 cases, leaving 124 attainable deliveries unserved.

Each group of five below is in growth-seed order 51 through 55. “Missed” counts attainable deliveries missed. Add 82 to obtain all unsuccessful attempts in any one run.

| Cap, m | Planner | Delivered out of 686 | Missed | Actual distinct prepared metres |
|---:|---|---|---|---|
| 8,750 | Conventional | 640 | 46 | 8,736 |
| 8,750 | Dry | 629 each | 57 each | 8,675 each |
| 8,750 | Flood-aware | 624, 624, 637, 624, 624 | 62, 62, 49, 62, 62 | 8,746, 8,727, 8,743, 8,746, 8,740 |
| 10,500 | Conventional | 663 | 23 | 10,396 |
| 10,500 | Dry | 661 each | 25 each | 10,451, 10,440, 10,478, 10,482, 10,468 |
| 10,500 | Flood-aware | 659, 646, 637, 646, 660 | 27, 40, 49, 40, 26 | 10,458, 10,455, 10,454, 10,434, 10,433 |
| 12,250 | Conventional | 663 | 23 | 12,170 |
| 12,250 | Dry | 668, 661, 662, 662, 667 | 18, 25, 24, 24, 19 | 12,242, 12,220, 12,193, 12,224, 12,179 |
| 12,250 | Flood-aware | 659, 662, 655, 647, 660 | 27, 24, 31, 39, 26 | 12,209, 12,199, 12,190, 12,232, 12,167 |

Across the 15 matched cap-and-seed comparisons, flood-aware won 0, tied 0 and lost 15 against conventional. It won 2, tied 0 and lost 13 against dry. Dry won 2, tied 0 and lost 13 against conventional. All five seeds saw the same 96 test floods. Conventional produced one plan per cap.

Run the read-only reference checks from the repository root. The last command retrains against the frozen design and verifies the complete export in memory. A plain invocation of the study script writes the historical export.

```powershell
node demo/verify.cjs --velachery
python -B district/audit.py
python -B district/study.py --check-repeat
node demo/verify.cjs
```

All four checks passed during this planning handoff. Retraining reproduced the entire 7,383,781-byte Velachery export byte for byte. The audits checked 26,392 Velachery route outcomes, 22,366 reachable shortest routes, 616 road geometries, 192 distinct footprint masks and 440 replay frames. The corresponding Sioux Falls route counts were 45,704 and 43,541. The Velachery buffer added 45 attainable cases relative to the core alone and shortened another 74 trips on the historical test floods. The local reference environment has Python 3.12.10, NumPy 2.5.3, SciPy 1.18.1, NetworkX 3.7 and Node 24.22.3.

| Velachery file in `district/` | SHA-256 of the saved bytes |
|---|---|
| `network.json` | `0bb8d602fdf0951cc04b523ce2bc944c9b71caed249945a6c94b28242fd17e0c` |
| `roads.geojson` | `350d77d09f12d6e78451096fe722fcbae3148a07c308181e0e2cb14811744177` |
| `design.json` | `3731fc4f281fc5e40dd05a3afea91a5842c8d27736a4127bfc733588ea59d046` |
| `experiment.json` | `1c77b00a310e5f5aa1f4061aff341eb2b113d6fb000c68d362b4d012e75e53b2` |

### What the historical practice floods already show

I reconstructed each added bypass from the saved ordered road IDs, starting at the base. At each step I regenerated all affordable alternatives on that exact partial plan and used `Network.served` on the original 96 **practice** masks. A decision counted below means the chosen bypass added zero immediate deliveries and at least one alternative added one or more. The cost is the length of the chosen bypass. It measures spending at that decision. A later addition can make those roads useful.

| Cap, m | Decisions of this kind in each flood-aware run | Metres spent on those decisions in each run |
|---:|---|---|
| 8,750 | 1, 1, 0, 1, 0 | 341, 104, 0, 341, 0 |
| 10,500 | 4, 7, 7, 5, 5 | 951, 1,288, 1,594, 1,251, 967 |
| 12,250 | 10, 10, 11, 11, 9 | 2,632, 2,353, 3,184, 3,049, 2,405 |

This occurred in 13 of 15 flood-aware plans. Conventional had zero such decisions at all caps, as expected from its scoring rule. There are two reasons to keep the proposed change narrow. First, at the very first step 53 of 100 alternatives restored deliveries. Every dry and flood-aware run chose a 456 m bypass that recovered 37 practice deliveries. Conventional chose a 116 m bypass that recovered 11. Both choices had immediate value. Second, at the largest cap flood-aware seed 51 eventually delivered 655 times on practice floods against conventional's 654, yet delivered 659 times on historical test floods against conventional's 663. Immediate benefit, eventual benefit and benefit on new floods are three different measurements.

## 2. Freeze the two maps and the comparison rules

**Velachery.** Read the existing network, geometry, map provenance and facility IDs directly from `district/`. Use the saved road and adjacency order, facilities and caps. Reserve its 192 historical practice and test road masks for reproduction and retrospective explanation.

**Second locality.** Use Jayanagar 4th Block, Bengaluru, Karnataka. The chosen study centre is longitude **77.5840**, latitude **12.9290**. The centre anchors a reproducible study rectangle. The same facility-selection algorithm chooses the hypothetical depot. The choice follows the project's earlier suggestion of a Bengaluru comparison and predates any scoring of the second map. [Municipal locality reference](https://bbmptax.karnataka.gov.in/documents/ARO%20contact%20list-1.pdf)

1. Use the original local projection with Earth's radius 6,371,008.8 m and longitude scale computed at Jayanagar's latitude. Use a 1,000 m core half-width and a 1,280 m routing half-width. Request the outward-rounded bounding box `77.5721,12.9174,77.5959,12.9406` in west, south, east, north order. The final inclusion check uses the exact metric rectangle. Archive the raw OSM XML bytes once. Record the actual retrieval timestamp in UTC, upstream data timestamp if available, full request, bounds, centre, SHA-256 and attribution. Retain the ODbL link with the derived map. [OSM map API](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box:_GET_/api/0.6/map) · [Map licence](https://www.openstreetmap.org/copyright)
2. For a transient download failure, retry the same bounds. If the API's map-size limit blocks the request, extract the same bounds from one dated OSM regional snapshot, retaining complete source ways and their referenced node locations for processing. Record the source, date, extraction command and checksum. Keep the chosen centre through a source change. Validate XML and references before accepting the snapshot. If usable data remain unavailable, finish the Velachery work and identify this specific gap.
3. Reuse the exact tag, barrier and segment eligibility logic in `district/prepare.py`. It builds the largest component by raw node count, breaks ties by smallest OSM node ID, then simplifies degree-two chains. Preserve chain geometry, parallel simplified links and road-ID order. Measure length along each polyline, rounded to metres as in the existing code. Preserve facility selection on the raw eligible component with its original, unrounded weights.
4. Eligible facilities are core junctions of degree at least three. Take the one nearest the centre as depot. Repeatedly choose the unused junction farthest by road distance from its nearest placed facility, with the existing node-ID tie rule. Require nine distinct sites and verify eight dry routes. Save source IDs, model IDs, dry distances, placement separations, component coverage and total road length. A map with few affordable bypasses is a valid experimental finding.
5. Use the union of the eight shortest dry routes as the shared base. Set each city's three caps to `10 * round(baseM * ratio / 10)` with Python's rounding and ratios 1.25, 1.50 and 1.75. Freeze Jayanagar's numeric caps after computing its base and before scoring. Show both metres and ratio in cross-city comparisons.
6. Audit source-segment membership, geometry endpoints, positive road lengths and stable feature IDs. Compare the full buffered graph against the subset of modeled links whose **entire geometry** lies inside the core, with the same depot, shelters and closures. Count access gained through the buffer and shorter trips among cases accessible on both. Run this on comparison floods before diagnosis and on final floods only after release. It quantifies sensitivity to the chosen boundary.

### The three control planners

| Part | Rule to retain |
|---|---|
| Candidate generation | Use `district.study.LocalNetwork.bypasses`. Each path starts and ends on the connected current plan, uses unused roads and stops on its first return to the plan. At most one shortest path per endpoint pair is available. Limit added length to the smaller of 500 m and spare budget. Preserve endpoint order, adjacency order and handling of equal distances. |
| Conventional | Rank by additional practice deliveries divided by added metres. Equal scores favour shorter bypasses. A zero-gain bypass can be selected when every candidate has zero gain. |
| Dry and flood-aware | Grow one strength vector per map, practice input as applicable, growth type and seed. At each design step rank complete candidates by length-weighted mean final strength, then by shorter length. Exact remaining ties use the first enumerated candidate. Each cap starts from the common base. |
| Growth | Use `engine/benchmark.py` directly for the initial strength, update, junction rule, floor and skipped rounds. Keep 10,000 rounds, seeds 51–55 and the existing demand and weather RNGs, including the order of conditional draws. Wet rounds sample a practice mask with probability 0.4. Dry and wet use the same sequence of shelter requests for a seed. Reuse a grown vector at every cap. |
| Evaluation | A truck can traverse only selected, open road IDs. Each shelter counts once per flood. Use the full eligible map under the identical mask to determine whether the delivery was attainable. |

## 3. Assign fresh floods before scoring

Use three new practice/comparison splits in **each** city. Each split also has a separate unopened final panel. Velachery has one additional shared validation panel for the ranking investigation. The archive remains an explicitly historical reference.

| Per-map split | Flood proposal seed | Shuffle seed | Practice | Initial comparison | Velachery validation contribution | Final |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 20261211 | 20261221 | 96 | 96 | 32 | 96 |
| 2 | 20261212 | 20261222 | 96 | 96 | 32 | 96 |
| 3 | 20261213 | 20261223 | 96 | 96 | 32 | 96 |

1. Use `benchmark.Random` for both independent RNG purposes. For each proposal consume three draws in the existing order, uniform local x in [−1,000, 1,000), uniform local y in the same interval, then a uniform choice from 90, 150 and 210 m. Intersect the circle with **every polyline segment**. Close the entire model road if any segment is touched. Use the sorted tuple of closed road IDs as the identity of a mask within one map.
2. Within each map, maintain one shared set of seen masks across all three streams and roles. Seed that set with both historical Velachery panels for Velachery. In cycles, take one proposal from each unfinished stream in order 1, 2, 3. Reject empty and previously seen masks. Keep the first footprint that generates each accepted mask, and record its stream and proposal index. Collect 320 unique masks per Velachery stream and 288 per Jayanagar stream. Count attempted, empty and duplicate proposals separately. A limit of 20,000 attempts per stream is an initial diagnostic checkpoint. If more are needed, continue the same stream and record the count. Investigate geometry or genuine support limits before changing any design choice.
3. Shuffle each stream's accepted records in place with its separate shuffle seed and the existing descending Fisher–Yates loop. In Velachery assign consecutive slices of 96, 96, 32 and 96 to practice, comparison, validation and final. Concatenate the three 32-record slices in stream order to make the shared 96-flood validation panel. In Jayanagar assign slices of 96, 96 and 96 to practice, comparison and final. This gives **960 fresh Velachery masks and 864 fresh Jayanagar masks**. All assignments precede any scoring or severity filtering.
4. Save map, design and per-role hashes. For every event retain the map hash, split, role, stable event ID, unrounded centre, radius, closed IDs and proposal index. Verify counts, nonempty masks, valid IDs, exact disjointness across every role and historical exclusion. Independently regenerate the masks using the scalar intersection check in `district/audit.py`, with the proper local projection. Inspect hashes and geometry to verify final inputs. Defer final reachability, distances, severity summaries, example selection and plan outcomes until the decision in section 6.
5. Use the same proposal seeds on both maps. The acceptance of a circle depends on the roads it touches, so event index 17 on one map need not denote the same circle on the other. Pair methods inside a map. For each opened panel report radius counts, closed-road count and length distributions, fraction of shared road IDs between masks and geographic overlap. A simple reproducible overlap summary is the median and 90th percentile of each event's maximum closed-road Jaccard similarity to the corresponding practice panel. Exact disjointness still permits nearby floods that close many of the same streets. Deduplicating masks gives distinctive closure patterns more representation than repeatedly sampling every circle with replacement. The study estimates performance under this sampling design.

## 4. Implement fitting and scoring as separate operations

Put new experiment code under `experiments/` and outputs under `experiments/flood-splits-v1/`. Use the existing handovers and offline artifacts as reference inputs. Repository-relative paths are sufficient in manifests. Keep a small entry point, for example `python -B experiments/run_flood_study.py <stage>`. The stages below describe interfaces to implement.

| Stage | Inputs allowed | Saved output and check |
|---|---|---|
| `prepare` | Pinned map choices and source street data | Jayanagar source, provenance, geometry, network, facility and base audits. Hash the existing Velachery inputs. |
| `freeze` | Road geometry, protocol, historical mask identities | Frozen role files, split manifest and hashes. Repeating this stage with the same snapshot must reproduce the same assignments. |
| `fit-controls` | Graph, facilities, caps, growth settings, practice masks | Conventional, dry and wet ordered road selections. Save or cache full-precision final strengths, sequence hashes and timing. |
| `compare` | Frozen control plans and comparison panels | Initial matched results and the flood-sensitivity table in section 5. Save this table before adding the new ranking. |
| `diagnose` | Velachery graph, practice masks, recorded strengths and control plans | Practice decision traces and historical reconstruction checks in sections 1 and 6. |
| `fit-variant` | Graph, caps, already grown dry/wet strengths and practice masks | Two additional sets of plans using the one ranking change. Produce a hash of their rule and selections. |
| `validate` | Velachery plans and its shared validation panel | Aggregate and paired results for all methods. Record the rule, parameters, plan hashes, evaluation code version and validation findings before opening any final panel. |
| `final` | Locked plans, evaluation code and final panels | One paired evaluation on each split's assigned final panel in both cities. Write complete results even when the new rule ties or loses. |
| `report` | Saved cases, summaries, diagnostics and provenance | Plain-language findings, exact per-run tables, cross-checks and reproduction instructions. |

**Fitting boundary.** `benchmark.build` accepts a split but it constructs the evaluation, computes held-out scores and writes `eventSeed=20261202` in its returned data. For new studies, use its lower-level `OpenNetwork`, `grow`, `net.base` and `net.design` with `LocalNetwork`. Expose a fit operation taking only practice inputs and a score operation taking a saved plan plus one named evaluation panel. Use the actual design metadata for every new output. Keep final masks out of function arguments, training directories scanned by glob, logs and caches used for fitting. A fit should run identically with the final files unavailable.

**Locality parameters.** The existing preparation, projection, geometry reads, digest and writes are bound to Velachery's module globals. Factor only the necessary pure helpers or parameterize them with explicit centre, source, output path and retrieval date. Retain their legacy defaults. Exercise the generalized preparation and historical split generation in a scratch directory against the original IDs, lengths, scope and ordered masks. Keep the original script's RNG/shuffle combination for the legacy reproduction path. Fresh experiments use the assignments in section 3. Existing benchmark parity depends on full-precision values and stable iteration order.

**Practical execution.** Prepare each practice topology once. Grow dry once per map and seed, since it uses the dry topology throughout. Grow wet once per map, practice split and seed. That is 10 dry and 30 wet growth runs for the fresh study. Conventional needs one design per cap and practice split. Preserve the distinct plan records even if some road selections coincide. Store strengths as lossless float64 if cached. Replays rounded to eight decimals cannot substitute for strengths. Cache keys include graph and road order, planner/growth version, seed, practice order where applicable and settings. Cache routing by map hash, selected road set and closed road set. Use deterministic scientific payloads and keep timing and machine metadata separate so repeats can be compared. Write completed stages atomically and verify their input hashes before resuming.

**Parity checkpoint.** Through the new fit and score interfaces, reproduce all 33 historical control selections in order, their exact prepared lengths, seed sequence hashes, deliveries and misses. Verify that an observer for candidate or growth traces leaves these outputs identical. Run the existing byte comparison and route audits again after any modifications of shared modules. A reduced-round or single-seed run can check wiring in a scratch directory. Only the full settings produce study results.

## 5. Establish flood and map sensitivity with the controls

1. Score each practice split's three original planners on its corresponding 96 comparison floods. Save every seed, cap and plan before reviewing the aggregate results. The cheapest reference is base-only. The full eligible graph is an attainable-deliveries reference. Neither enters matched-budget win counts.
2. For each map, cross-score the **same already fitted plans** on all three initial comparison panels. For each cap display a 3 × 3 table of flood-aware minus conventional deliveries averaged over the five seeds, alongside the equivalent flood-aware minus dry table. Provide denominators or rate differences when attainable counts vary. Across a row the prepared plan is fixed and the test floods change. Down a column the test floods are fixed and the practice floods change. Dry plans for a fixed map, cap and seed must yield identical results down a column. This is a useful negative control for leakage and caching errors.
3. The diagonal is the prespecified matched comparison. Off-diagonal evaluations explain sensitivity and stay out of the primary win counts. Give the range of the paired delivery gap across the three splits and say whether its sign reverses. Compare cities at corresponding budget ratios, with their own attainable counts, base distances, available lengths and candidate counts. The city difference includes its eligible streets, their exposure to the circle generator and the facilities selected on them. Simulator outputs from two maps cannot establish a citywide flood risk or isolate a single map feature as the cause.

## 6. Diagnose the mechanism and test one ranking change

At a partial prepared plan `P`, enumerate the exact ordered feasible options once. For each candidate path `q`, compute its cost `L` in metres, its original strength score `S = sum(strength[e] * length[e] for e in q) / L`, and its immediate practice gain `G = served(P ∪ q, practice) − served(P, practice)`. All shelters are already present on the base. Evaluate both scoring rules on the **same P and feasible options**. Once planners diverge, comparing their next chosen paths alone would confound ranking with which paths are available.

1. For each historical and fresh Velachery dry/wet decision, log the map/split/cap/seed, step, pre-plan hash, remaining metres, feasible count, positive-gain count, chosen road IDs, L, S, G and the best available G/L. Keep a compact candidate table or a reproducible trace for auditing the alternatives at a cited decision. Trace conventional as a check on its maximum G/L and tie handling. If the candidate set is empty, record the stopping budget and spare metres.
2. Reproduce the historical practice table in section 1. For each fresh practice split count choices with G = 0 while a positive alternative fits, their costs, choices made when every option has G = 0, and cases where the chosen path gives a positive but smaller gain per metre than the best available. Show the cap/seed variation and avoid counting common prefixes as independent evidence. For paths initially worth zero, remove just that addition's road IDs from the finished plan and rescore the practice masks. A positive drop identifies a later dependency. Removing paths separately can attribute the same delivery to several paths, so report these tests individually.
3. Inspect alternative explanations before interpreting the intervention. Record wet rounds requested, wet rounds skipped because the selected shelter is unreachable, and updates completed, by seed. Report unique final plans, remaining budget and first divergence from the corresponding dry and conventional choices. Attribute a limitation of candidate availability when no useful feasible path exists on that prefix. Attribute a ranking disagreement when a useful feasible path existed and a different option was chosen. Flow balance errors, closed roads carrying flow or broken parity are implementation defects to investigate before interpreting the study.
4. **Single intervention.** On the flood-aware strengths, change only the candidate key from `(S, -L)` to `(G > 0, S, -L)`, lexicographic maximum. If any affordable bypass immediately restores a delivery on practice floods, select the strongest among those. When all gains are zero, use the original strength ranking, allowing additions that could become useful later. Recompute gains after each addition. Keep the exact old tie behaviour. The historical practice evidence warrants testing this rule now. Fix the rule before any fresh scores, and take it through validation and final evaluation even if it disappoints.
5. Apply the **same** change independently to the dry-grown strengths as a mechanism control. Both variants now consult practice floods during detour selection. Only the wet-grown one experienced closures during growth. Compare wet-new against wet-original to measure the ranking effect, dry-new against dry-original to measure it with dry growth, wet-new against dry-new to measure the added value of flood exposure under the new ranking, and wet-new against conventional for practical performance. Score all of them against the same budgets, practice inputs and evaluation floods. This adds one decision rule and requires zero new growth runs. It supplies no evidence for changing the flow equations.
6. Verify the first divergence of original and revised selection on a common prefix. The old choice must have G = 0 and the new one G > 0. At a prefix where all choices have zero gain or the old choice has positive gain, the two selectors must agree. Use direct `served` differences as the reference, including spot checks if a faster gain calculation is used. Cache gains by map, practice identity, partial road set and candidate road IDs. In graphs with parallel links, road IDs distinguish routes with the same endpoints.
7. Score all plans fitted on each Velachery practice split against the same 96 validation floods. Save wins, ties, losses, delivery differences and lengths. Record the interpretation and the unchanged rule/hash before final evaluation. On each final panel score both variants and all controls, even after adverse validation results. New ideas suggested by final outcomes belong to a subsequent experiment with a new holdout. Reproducibility reruns may re-evaluate the identical locked design.

**If practice scoring dominates runtime.** There is an exact shortcut for the current complete-bypass rule. For each practice mask, label the connected components of the partial plan after closures, including isolated plan vertices. Record the depot component and the number of shelters in each component. A candidate has both endpoints on the plan and every interior vertex outside it. Every shelter and the depot already lie on the plan. Consequently, a closed edge anywhere on the candidate prevents it from joining its endpoint components. For an entirely open candidate with exactly one endpoint in the depot component, its event gain equals the shelter count of the other endpoint's component. Every other case contributes zero. Sum across practice masks. Rebuild component labels after each addition. Check equality with direct gain for every candidate on representative partial plans, including masks with an isolated endpoint, two cut-off endpoints, parallel roads, and a partially closed bypass. Use direct scoring if it already runs quickly enough.

## 7. Measurements and plain-language report

Keep one row per map, practice split, evaluation panel, cap, planner and growth seed. Conventional has a single deterministic row per cap and split. Join that row to a growth run when making a pair. Keep a case-level table keyed additionally by flood ID and shelter ID so every summary can be reconstructed.

| Quantity | Computation or interpretation |
|---|---|
| Attempts and attainable deliveries | N = number of masks × 8. A = cases reachable on all eligible, open roads. Record N − A as impossible on this map. |
| Delivered and missed | D = cases reachable on the plan. Avoidable misses M = A − D. All unsuccessful attempts = N − D = M + (N − A). Write “delivered D of A attainable deliveries, missing M” and give N and N − A nearby. Report D/A when A > 0, otherwise mark the rate unavailable. |
| Prepared road length | Sum the stored metre lengths of distinct selected road IDs, including the base. Report actual metres, cap and spare metres for each plan. Compare using the common cap even when actual expenditure differs. |
| Surviving trip length | Compute the shortest route on open, selected roads. Store integer metres and a null for an unreachable route. For each pair compare actual distances on the intersection of cases both delivered. Give the number of common deliveries, mean and median paired difference in metres, and the count on which each was shorter. A plan that misses long trips can look faster in a comparison of separate survivor averages. |
| Paired wins, ties and losses | For ordered planners X and Y compare D on the same map, practice split, evaluation panel, cap and growth seed. A win means X delivered more, a tie means equal counts and a loss means fewer. Show the signed delivery difference, too. A tie can conceal different shelters reached. |
| Individual cases gained and lost | On attainable cases count both delivered, only X, only Y and neither. Check that only-X minus only-Y equals D(X) minus D(Y). Keep this separate from the number of winning cap/seed runs. |

For the three controls report all three pairwise comparisons. For the revised wet planner include comparisons against **each** original planner, plus the matched dry variant. Report dry-new against dry-original and conventional for context. At each cap and city there are 15 primary pairs per comparison across the three split diagonals and five seeds, separately for initial and final panels where the methods were run. Within one split and cap there are five. One city has 45 pairs across caps, with repeated floods across seeds and budgets. Average seed-level results within each split before comparing splits, display all three split results and give the range. Keep cities separate. Treat the counts as descriptive under the chosen simulated floods.

Prespecify the primary contrast for the change as revised wet minus original wet in delivered cases on the final panels, separately by city and cap. For each split report its five-seed mean difference and the difference in attainable-delivery percentage points, then average those three differences with equal split weights. A positive mean accompanied by a negative split is a mixed result worth naming. Revised wet minus conventional answers whether the change closes the practical gap. Revised wet minus revised dry answers whether training with floods helped once the selection rule was shared. These questions can have different answers.

Suggested order for the professor-facing report:

1. Answer how often each original planner kept shelters supplied, how the answer moved across the fresh floods in Velachery, and what happened in Jayanagar. Give one sentence per city with actual numbers and metres.
2. Explain the measured ranking disagreement and whether it recurred on fresh practice splits. Give one verified decision with its alternatives, lengths and recovered practice deliveries. Identify cases where a later detour used roads that initially helped no delivery.
3. Give the locked final results for the changed rule at all three budgets, including ties and losses. State whether the benefit came from the ranking rule, whether wet growth added anything versus dry growth under that rule, and whether the conventional planner still had an advantage. Qualify these statements to the observed splits and maps.
4. Include attainable deliveries and impossible cases, actual prepared lengths, common-case trip distances, paired gains and losses, and boundary sensitivity. Put all seed-level results in a machine-readable appendix. Label illustrative cases selected after scoring. Explain the synthetic circle closures, hypothetical facilities, eligible two-way component and overlap of nearby events.

## 8. Files and completion checks

A compact output layout under `experiments/flood-splits-v1/` is sufficient:

```text
protocol.json                 chosen settings, code version, environment, stage hashes
maps/jayanagar/               original snapshot, graph, road geometry, provenance
splits/<city>/                immutable role files and manifest including map hashes
plans/<city>/                 road IDs, lengths, growth sequence and plan hashes
diagnostics/                  practice decision evidence and validation decision
results/                      case rows, per-run rows, paired tables, cross-scoring
REPORT.md                     findings, limitations and exact reproduction commands
```

- Check every plan contains the base, reaches all eight shelters when dry, has unique road IDs, and uses exactly the reported length within the cap. Validate every added path is a complete feasible bypass on its pre-addition plan.
- Independently recompute case reachability and shortest lengths with a NetworkX `MultiGraph` or the existing independent JS route checker adapted to read the new inputs. Include all baseline and variant final plans. All finite plan distances must be at least the shortest distance on the full eligible map under the same flood. Inspect witness paths for every cited example.
- Prove the split hashes and fitted selections reproduce offline from the retained snapshots. Re-run one complete fresh split per map end to end and compare scientific outputs. Reaggregate every reported table from saved case rows, including paired denominators and treatment of unreachable distances. Confirm all reference artifacts and both offline viewers still match their initial bytes.
- If an audit fails, preserve its inputs and fix the cause before reporting. Record any necessary deviation with its reason, affected data and whether final outcomes had already been opened. The final report must distinguish reproduced historical observations, initial split comparisons, diagnosis on practice/validation, and the locked final results.
