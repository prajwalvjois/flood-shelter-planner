# Keeping Flood Shelters Supplied

## Current handover · 5 December 2026 (ready for finalization)

Start a new discussion with [MINI_HANDOVER.md](MINI_HANDOVER.md). The two-city algorithm investigation is complete, and the new **biomimetic grow-and-prune flood-aware planner (`flood-gp`)** beats the 2012-style `Original dry` baseline across **both Velachery and Jayanagar** on both the existing locked `final` floods and 576 brand-new unseen `fresh-test` floods. The remaining work is **finalization**: locking final planner/presentation choices, deciding whether to update or redesign the offline HTML viewers for Jayanagar and `flood-gp`, and updating the course presentation deck.

### Complete project timeline (Stages 1–5)

| Stage | What was built & tested | Key outcome | Where it lives |
|---|---|---|---|
| **1. Sioux Falls pilot** | Deterministic Node pilot (`feasibility.cjs`) + verified Python port (`engine/benchmark.py`, 24 nodes, 38 links, 52-unit base). Fixed-street adaptation of Tero et al. (2010) + Houbraken et al. (2012/2013) junction stimulation (`--junction`), extended with 40% practice-flood rounds. | Exact cross-language parity (33 plans, 100,000 growth inputs). At cap 88, `Original flood-aware` beat `Original dry` and `Conventional` (14 vs 20 avoidable cutoffs in 4 of 5 seeds). | `feasibility.cjs`, `engine/benchmark.py`, `demo/benchmark.json` |
| **2. Offline HTML viewers & UI redesign** | Single-file interactive viewers with planning replay, synchronized test maps, case picker, flood previews, and "Show missed route." | Verified on loopback browser and route-audited (45,704 Sioux Falls outcomes; 26,392 historical Velachery outcomes). Committed baseline on `codex/case-picker` (`705cc23`). | `demo/Flood Relief Planner.html`, `district/Velachery Flood Study.html` |
| **3. First real locality (Velachery)** | OpenStreetMap extract around Vijayanagar, Chennai (522 nodes, 616 links, 7,001 m base, 2×2 km core + 280 m buffer, 96 practice + 96 test synthetic flood circles). | `Original flood-aware` lost 13/15 to `Original dry` and 15/15 to `Conventional` on the single historical split. | `district/` |
| **4. Two-city study & `Revised` rule** | Added **Jayanagar 4th Block, Bengaluru** (453 nodes, 600 links, 7,471 m base), 3 fresh disjoint flood splits per city (5 seeds × 3 caps), and tested the `Revised` ranking rule (`gain > 0` priority before strength). | Mixed result: `Revised flood-aware` won in Velachery (**93.6%, 95.7%, 96.2%**) but dropped Jayanagar (**90.2%, 95.3%, 98.2%**) below `Original dry` (**91.2%, 97.2%, 99.4%**). | `experiments/flood-splits-v1/` (locked & untouched) |
| **5. Diagnosis & Grow-and-Prune (`flood-gp`)** | Diagnosed *why* `Revised` and `Original flood-aware` failed in Jayanagar (Checks 1–4 strictly on practice floods), then built `flood-gp` (75% wet growth + biomimetic overgrow-and-prune selection) and verified it on both locked `final` floods and 288 brand-new disjoint `fresh-test` floods per city. | **Success across both cities:** `flood-gp` beats `Original dry` overall in **both Velachery and Jayanagar** (65/4/21 W/T/L on `final`; **71/6/13** on `fresh-test`) and beats `Original dry` in 5 of 6 city-by-budget rows, while sitting at 99.2% vs 99.4% at Jayanagar's 13,070 m ceiling. | `experiments/flood_grow_prune.py`, `experiments/jayanagar-grow-prune-v1/`, `experiments/velachery-grow-prune-v1/` |

### Version guide

| Name used in discussion | What it identifies |
|---|---|
| Git tag `v1.0-verified` at `27fbde6` | Earlier verified project snapshot before the viewer redesign. |
| `codex/case-picker` at `705cc23` | Committed simulator and offline viewer baseline. All Stage 4 and Stage 5 experiment files live in the working tree on top of this commit. |
| `Conventional` | Greedily selects the complete bypass ($\le 500\text{ m}$) recovering the most practice deliveries per added metre. |
| `Original dry` (`dry`) | Fixed-street adaptation of the **2012 Houbraken et al. paper** (slime-mould virtual flow + junction stimulation on open roads; ranks complete bypasses by length-weighted mean strength). |
| `Original flood-aware` (`flood`, “v1”) | Same ranking as `Original dry`, after learning with practice floods in 40% of the 10,000 growth rounds. |
| `Revised dry` & `Revised flood-aware` | Reuse original strengths, but give strict priority to any bypass with positive immediate practice gain (`gain > 0`), falling back to strength only when all options have zero gain. |
| **`Grow-and-prune flood-aware` (`flood-gp`)** | **New Stage 5 planner:** combines **75% practice-flood growth (`wet75`)** with **biomimetic overgrow-and-prune selection** (`grow_and_prune_design`). |
| `flood-wet75` & `flood-v1-gp` | Stage 5 ablations testing each change separately: `flood-wet75` uses 75% wet growth with original selection; `flood-v1-gp` uses original 40% wet growth with overgrow-and-prune selection. |

### Stage 5: What we diagnosed, what we built, and why it worked

#### 1. Four practice-only diagnostic checks (explaining Stage 4's mixed results)
All four checks used only saved plans and practice floods (no peeking at `final` floods):
1. **Practice-flood scoring (Check 1):** In Jayanagar at 11,210 m and 13,070 m, `Revised dry`, `Revised flood-aware`, and `Conventional` already lost to `Original dry` **on the exact practice floods they used to select roads** (at 13,070 m on practice: `Original dry` 702.3 vs `Revised dry` 699.2 vs `Conventional` 683.0). In Jayanagar split 2 at 13,070 m, `Conventional` hit 18 straight steps where *every* $\le 500\text{ m}$ candidate had zero immediate gain despite 33 attainable misses remaining.
2. **Frequency & shape of multi-piece detours (Checks 2 & 3 across all 180 original `dry` + `flood` plans):**
   - Useful zero-gain bypasses (`laterDrop > 0`) were nearly **4× more common in Jayanagar** (227 of 603 zero-gain picks, 748 m/plan) than in **Velachery** (55 of 411, 207 m/plan).
   - **97.4% (221 / 227) in Jayanagar** and **89.1% (49 / 55) in Velachery** worked because a later bypass **attached to an interior junction** created inside the zero-gain bypass. That proved the **500 m candidate limit (`MAX_BYPASS_M = 500`)** chops natural 800–1,250 m outer corridors (such as Jayanagar split 2 seed 51's three-piece 1,246 m bridge worth +58 deliveries) into pieces—so naive pair lookahead over existing candidates would miss 97.4% of them.
   - At the same time, both original slime-mould planners still wasted **839 m/plan (Velachery)** to **1,006 m/plan (Jayanagar)** on dead inner loops (`laterDrop = 0`) right next to the base that flooded together with the base.
3. **Half-practice holdout (Check 4, 48 seen / 48 unseen practice floods):** `Revised` also overfit by spending 450–497 m on `+1` practice-specific fixes (`dry-revised` vs `dry` flipped from +5.0/+1.9/+2.9 seen to −1.7/−6.7/−1.5 unseen in Jayanagar).
4. **Why `Original flood-aware` lost to `Original dry` in Jayanagar at 9,340 m and 11,210 m:** **Stranded half-bridges at the budget cliff.** Because `Original flood-aware` ordered two other bypasses slightly ahead of a multi-piece corridor, it bought the 374–388 m first piece right before the cap without enough remaining metres to afford the 423–484 m finisher—wasting ~380 m and losing +21 to +38 deliveries.

#### 2. How `flood-gp` works (Option 1 + Option 2)
Implemented in [experiments/flood_grow_prune.py](experiments/flood_grow_prune.py) (leaving all Stage 4 locked files untouched):
- **75% wet slime-mould growth (`wet75`):** Runs 10,000 growth rounds with practice floods in **75%** of rounds and open roads in **25%** (reducing the 60% dry dilution in `v1`, where only ~4.8% of rounds actually blocked a base route while leaving a detour open, while keeping 25% open-road anchor rounds).
- **Biomimetic overgrow-and-prune selection (`grow_and_prune_design`):** Mirrors real *Physarum polycephalum*, which first overgrows a wider tube mesh and then prunes tubes carrying no useful traffic:
  1. **Overgrow** by pure slime-mould strength up to `cap + 1,800 m` so 2- and 3-piece outer corridors finish completely.
  2. **Prune dead wood:** Repeatedly drop the weakest-strength added bypass whose removal preserves dry connectivity and costs **0 practice deliveries** (cutting dead inner loops and any stranded half-bridge while preserving intact corridors).
  3. **Trim to `cap`:** If still above `cap`, drop the removable bypass with the smallest `practice loss / metre` and re-prune any newly orphaned zero-drop stepping stone.
  4. **Refill spare budget:** Fill remaining metres up to `cap` using `(immediate gain > 0, strength, -length)`.
- **Ablation finding:** `flood-v1-gp` (original 40% wet strengths + overgrow-and-prune) performed almost identically to `flood-gp` (+7.4 / +6.7 vs `Original dry` in Jayanagar; +9.8 / +5.2 in Velachery), whereas `flood-wet75` (75% wet without pruning) still lost in Jayanagar (−8.9 / −6.8). **Overgrow-and-prune drove virtually the entire gain.**

### Two-city results (mean attainable-delivery rate across 5 seeds × 3 splits)

#### Locked `final` floods (direct comparison with Stage 4)

| Locality | Road budget | Original dry | Original flood-aware | Revised dry | Revised flood-aware | Grow-and-prune flood-aware (`flood-gp`) |
|---|---:|---:|---:|---:|---:|---:|
| Velachery | 8,750 m | 90.8% | 91.6% | 93.2% | **93.6%** | 92.9% |
| Velachery | 10,500 m | 95.0% | 95.3% | 94.9% | 95.7% | **96.0%** |
| Velachery | 12,250 m | 95.6% | 96.1% | 95.3% | 96.2% | **96.4%** |
| Jayanagar | 9,340 m | 91.2% | 89.3% | 90.3% | 90.2% | **92.9%** |
| Jayanagar | 11,210 m | 97.2% | 95.8% | 93.9% | 95.3% | **99.0%** |
| Jayanagar | 13,070 m | **99.4%** | 99.2% | 97.7% | 98.2% | 99.2% |

#### `fresh-test` floods (288 brand-new unseen disjoint masks per city; 1,440 total Velachery / 1,152 total Jayanagar masks)

| Locality | Road budget | Original dry | Original flood-aware | Revised dry | Revised flood-aware | Grow-and-prune flood-aware (`flood-gp`) |
|---|---:|---:|---:|---:|---:|---:|
| Velachery | 8,750 m | 91.6% | 90.4% | **93.5%** | 92.5% | 92.6% |
| Velachery | 10,500 m | 94.7% | 94.6% | 95.2% | 95.1% | **95.5%** |
| Velachery | 12,250 m | 95.4% | 95.5% | 95.8% | 95.8% | **96.0%** |
| Jayanagar | 9,340 m | 90.8% | 89.5% | 90.4% | 90.0% | **92.1%** |
| Jayanagar | 11,210 m | 96.5% | 95.0% | 93.5% | 94.4% | **98.2%** |
| Jayanagar | 13,070 m | **99.1%** | 99.0% | 97.8% | 98.0% | 98.7% |

#### Paired win / tie / loss summary across all 45 `(split, cap, seed)` pairs per city

| Comparison (`flood-gp` first) | Velachery `final` | Velachery `fresh-test` | Jayanagar `final` | Jayanagar `fresh-test` |
|---|---:|---:|---:|---:|
| `flood-gp` vs `Original dry` (`dry`) | 35 / 4 / 6 (+8.6) | 43 / 1 / 1 (+5.5) | 30 / 0 / 15 (+7.3) | 28 / 5 / 12 (+6.1) |
| `flood-gp` vs `Original flood-aware` (`flood`) | 35 / 4 / 6 (+4.8) | 43 / 1 / 1 (+8.3) | 30 / 8 / 7 (+15.2) | 29 / 9 / 7 (+13.0) |
| `flood-gp` vs `Revised flood-aware` (`flood-revised`) | 19 / 17 / 9 (−0.4) | 25 / 11 / 9 (+1.7) | 42 / 1 / 2 (+16.6) | 37 / 5 / 3 (+15.6) |
| `flood-gp` vs `Conventional` | 32 / 9 / 4 (+6.9) | 33 / 4 / 8 (+1.7) | 32 / 5 / 8 (+22.0) | 30 / 0 / 15 (+19.3) |

Full per-split tables, prepared metres, and trip-length deltas are in [jayanagar-grow-prune-v1/REPORT.md](experiments/jayanagar-grow-prune-v1/REPORT.md) and [velachery-grow-prune-v1/REPORT.md](experiments/velachery-grow-prune-v1/REPORT.md). Stage 4's locked results remain in [flood-splits-v1/REPORT.md](experiments/flood-splits-v1/REPORT.md).

#### Reproduction & verification commands (Stage 5)

```powershell
python -B experiments/flood_grow_prune.py --city jayanagar --workers 4
python -B experiments/flood_grow_prune.py --city jayanagar --check-repeat --workers 4
python -B experiments/flood_grow_prune.py --city velachery --workers 4
python -B -c "import sys; sys.path.insert(0, 'experiments'); from study_results import verify_lock; verify_lock(); print('verify_lock OK')"
```

### Presentation & professor-facing framing

- **Not neural-network AI:** There is **no neural network, deep learning, or statistical ML** in the planner. It is a **biomimetic mathematical simulation** (*Physarum polycephalum* positive-feedback flow adaptation) combined with sparse linear-algebra flow physics (Kirchhoff-like conservation equations in SciPy) and exact graph algorithms (Dijkstra shortest paths + overgrow-and-prune selection).
- **Success against the 2012 paper baseline:** `Original dry` represents the fixed-street adaptation of Houbraken et al. (2012/2013). `flood-gp` surpasses it across both Indian localities (71/6/13 W/T/L on 576 fresh unseen floods), cutting Jayanagar's missed deliveries at 11,210 m by more than half (from 2.8% down to 1.0%) while staying within 0.2–0.4 pp of the ~99% ceiling at 13,070 m.
- **Current status of viewers and slides:** The offline HTML demos (`demo/Flood Relief Planner.html`, `district/Velachery Flood Study.html`) and PowerPoints (`presentation/`) have **not** yet been updated with Jayanagar or `flood-gp`.

### Open decisions for the finalization chat

1. **Final planner selection:** Lock `flood-gp` (75% wet + overgrow-and-prune) or the simpler `flood-v1-gp` (existing 40% wet + overgrow-and-prune, virtually identical scores and reuses existing growth replays).
2. **Offline HTML viewer / UI redesign:** Decide whether to build an updated interactive demo (e.g., adding Jayanagar and/or `flood-gp`, and optionally visualizing the overgrow-and-prune step) while preserving or archiving the existing historical demos.
3. **Final presentation deck & write-up:** Update `presentation/` slides with the complete two-city results (including the `final` and `fresh-test` verification story) and plain-language explanation of the biomimetic mechanism.

---

Earlier milestones and proposal-era decisions follow below in historical order within their respective sections.

## Offline viewer update

Both demos open with the average delivery rate for all three planners at each budget. The denominator is the number of shelter–flood cases reachable on the full eligible network. Expand **See detailed results** for individual runs, prepared lengths, deliveries and misses.

Select **Change case**, choose a shelter on the map or in the keyboard-accessible list, then select **Choose a flood**. Each example previews the closure and which planners reach that shelter. **Browse all floods** supports outcome filters and pagination. **Use this case** applies the selection to both test maps. The default Velachery destination is Shelter A (node 496), and the Sioux Falls example uses Shelter F (node 18).

**Fit case** frames the selected delivery and flood. The comparison uses the same centre and scale for both planners, including when you change planners or reveal a missed route. **Full network** shows the surrounding streets, and **Expand maps** increases both panels for projection. On phones, the panels stack at the same scale. Velachery includes a scale bar in metres. Its flood area is shaded blue, with red dashed closures and crosses on the selected shelter’s normal route. Sioux Falls marks its benchmark closures directly.

**Flood test** and **Freeze & compare plans** bring the comparison into view and focus **Apply test flood**. The same button clears the flood after application. The comparison keeps **Change case** and the flood button in a bar that sticks to the top on desktop and the bottom on phones.

The local project repository saves the pre-redesign baseline as `v1.0-verified` at `27fbde6`. The viewer changes are on `codex/case-picker`.

## Velachery locality study · 3 December 2026

**Milestone 3 is complete.** The district experiment also ran with frozen inputs, five paired seeds and three budgets. Launch the single-file Chennai demo from PowerShell with `ii '.\district\Velachery Flood Study.html'`. The HTML embeds its map and data. The earlier Sioux Falls presentation remains available separately. The PowerPoints still describe the proposal.

**What to show.** Select **Freeze & compare plans**, then **Apply test flood**. The default is seed 51, cap 12,250 m, shelter 496 and held-out flood 38. The dry planner makes a 2,823 m delivery. Flood-aware misses an available route. The **Show missed route** control reveals a 2,796 m trip on the full eligible map. Then choose **Flood-aware reaches**. At cap 10,500 m in flood 28, flood-aware and conventional both reach the same shelter in 2,637 m while dry misses it. **Matching deliveries** shows both making the same 2,576 m trip. These shortcuts are illustrative events selected after scoring. The aggregate table below the maps covers every held-out event.

### What the locality experiment found

Each plan faced 96 unseen synthetic floods at eight hypothetical shelters. Of 768 shelter-by-flood cases, 686 had an open route on the full eligible map and 82 were unreachable even there. The 7,001 m base alone missed 124 of the attainable deliveries. A cutoff in this table means a plan missed one attainable delivery. Lower is better. Caps were fixed before scoring. Actual prepared lengths vary slightly by method and seed and are available in the demo.

| Road cap | Conventional | Dry junction rule, seeds 51–55 | Flood-aware, seeds 51–55 |
|---:|---:|---|---|
| 8,750 m | 46 | 57, 57, 57, 57, 57 | 62, 62, 49, 62, 62 |
| 10,500 m | 23 | 25, 25, 25, 25, 25 | 27, 40, 49, 40, 26 |
| 12,250 m | 23 | 18, 25, 24, 24, 19 | 27, 24, 31, 39, 26 |

Flood-aware beat dry in 2 of 15 comparisons and lost 13. Conventional, which scores detours by shelter access during practice floods, beat flood-aware in all 15. The larger budgets improved each planner's results overall. In this configuration, reinforcing roads during practice floods sometimes preserved a particular delivery but usually left more avoidable cutoffs over the full test set. All five seeds share the same split. The locality and Sioux Falls experiments differ in street topology, masks and detour search, so their difference alone cannot identify the cause.

### Map and modelling decisions

- **Snapshot.** `district/velachery.osm` is the saved OpenStreetMap API response around Vijayanagar. `district/provenance.json` contains the retrieval date, bounds, source URL, checksum, facility-selection distances and original node IDs. Derived street geometry is in `district/roads.geojson`. Map data © OpenStreetMap contributors, licensed under ODbL. [Map licence](https://www.openstreetmap.org/copyright)
- **Boundary.** Facilities lie in a 2 × 2 km core with a 280 m routing buffer on each side. The model retains public-access two-way street classes, excludes tagged access restrictions, one-way streets, service roads and most barriers, and joins segments by shared OSM node. OSM tags are the eligibility proxy. The model ignores turn restrictions, vehicle dimensions and traffic. A field survey would be needed to establish actual vehicle access.
- **Coverage.** Filtering produced 28 components. The largest contained 1,095 of 3,062 eligible original segments. Its simplified graph has 522 nodes and 616 links totalling 43,122 m. Each link retains the source shape and uses its length along the street, rounded to the nearest metre. All claims concern this component.
- **Facilities.** The hypothetical depot is the eligible interior junction nearest the study centre. Each of the eight hypothetical shelters is the unused interior junction farthest by dry road distance from its nearest previously placed facility. The sites were chosen before generating floods. All eight are reachable when dry. No real facility locations or operating shelters were inferred.
- **Closures.** Generate 192 distinct nonempty road masks by sampling circular footprints with radii of 90, 150 or 210 m and centres in the core. A circle closes every simplified road it intersects. Freeze 96 for practice and 96 for test. The circles are synthetic stress tests. `district/design.json` records their geometry, memberships, caps, seed and graph hashes.
- **Planning.** Each planner preserves the common base. For district-scale computation, each pair of current plan nodes contributes at most one shortest complete bypass using unused roads, with a 500 m maximum per addition. All three planners use that candidate rule. Dry and flood-aware use the benchmark's 10,000 growth rounds per seed. The three caps are approximately 125%, 150% and 175% of the base length, rounded to 10 m.
- **Boundary effect.** Rechecking all events with only roads wholly inside the core removed access in 45 otherwise reachable shelter-by-flood cases. Among cases reachable on both maps the buffer shortened 74 trips. This supports including the buffer and documents sensitivity to the outer boundary.

### Reproduce and verify

Run from the workspace root with Python, NumPy, SciPy, NetworkX and Node. Rebuilds use the saved map without internet access.

```powershell
python -B district/prepare.py
python -B district/study.py --freeze
python -B district/study.py
python -B district/audit.py
node demo/build.cjs --velachery
node demo/verify.cjs --velachery
python -B district/study.py --check-repeat
```

The full engine took 102.7 s on this machine, including 53.8 s for sparse factorization and linear solves and 25.2 s for detour selection. A second training and evaluation run reproduced the complete frozen experiment byte for byte. The map audit matched all 616 link shapes and lengths to source OSM segments, regenerated all 192 footprint masks independently and checked 440 replay frames. The route audit passed 26,392 outcomes, including 22,366 continuous shortest routes. Browser testing on loopback exercised replay, pause, step, the shared test flood, an open full-map route, a planner switch and the three illustrative cases. The Sioux Falls parity and route checks also passed after integrating the locality.

**Presentation handoff.** The locality dataset, results and offline demonstration are ready. For the final course presentation, use the frozen table above alongside the benchmark table in section 6. The proposal deck predates the locality experiment.

## Implementation checkpoint

**Milestone 1 passed.** From this directory run `python -B engine/benchmark.py` (Python with NumPy and SciPy, and Node on PATH). It regenerates `demo/benchmark.json` after comparing against a fresh Node run. Both pilot CLI commands also ran. The Python engine reproduced the ordered 166/167 split, all 100,000 observed shelter/weather inputs, the shared 52-unit base, all 33 ordered road selections, their lengths and the cutoff table in section 6. All plans reach eight shelters when dry. The benchmark has 1,316 attainable cases and 248 avoidable base-only cutoffs. The node-18 check found the stated shortest route of length 21. The bundle contains 440 recorded flood-aware frames across five seeds and eight destinations, with practice-mask indices, pre-update strength, absolute virtual flow and post-update strength. A skipped update records null flow. A round number is one-based; a mask index is zero-based. Mask -1 is dry. The same grown strengths are used at all three budget caps.

**Milestone 2 passed.** Open `demo/Flood Relief Planner.html` directly in a modern browser. From PowerShell run `ii '.\demo\Flood Relief Planner.html'`. Copy this single file for the presentation. It embeds the experiment, renderer, styles and RV badge. The attribution link is optional. To rebuild after an engine or UI change, run `node demo/build.cjs`, then `node demo/verify.cjs`.

**Professor walkthrough.** From the default case, replay and pause, or step to recorded round 207. On that round roads 6–8, 7–8 and 7–18 close during practice. The approach from 20 to 18 carries 0.333 units of flow and its strength increases from 0.2828 to 0.2886. Switch line thickness between flow and strength. Freeze the plans and apply test flood 2. Both plans prepared 88 units. Dry loses shelter 18, and flood-aware delivers via 10 → 15 → 22 → 21 → 20 → 18 in 21 units. Reveal the missed route on the left to see a 16-unit full-map alternative. It uses roads outside the dry plan. The conventional plan also loses access. “Matching deliveries” runs cap 76, flood 1, shelter 18 (both 19 units). “Isolated shelter” runs cap 88, flood 3, shelter 24 (all three incident roads close).

**Verification.** The built page was opened and exercised in a browser, including playback, pausing, stepping, flow and strength views, freezing, applying and clearing a shared flood, switching planners, the missed-route overlay and the three example cases. The route audit compares the browser's weighted routing with independent edge relaxation, checks each road and endpoint, and recomputes the aggregates. It passed 45,704 outcomes including dry trips and full-map witnesses, of which 43,541 had a route. Event numbers and shelter labels in the UI are one-based. The default study samples only one topology and one split. The three PowerPoints remain in `presentation/`.

**File import and timing passed.** The engine accepts a connected two-way road network in the format of `engine/sioux-falls.json`. Coordinates are [longitude, latitude]. Each road has zero-based endpoint indices `u` and `v` and a positive `length`. Road IDs are array positions. Supply one depot index and a list of distinct shelter indices. The benchmark settings add 12, 24 and 36 length units to the new network's dry base length. The presentation and its three shortcuts are specific to Sioux Falls.

```powershell
python -B engine/benchmark.py --network engine/sioux-falls.json --output "$env:TEMP/flood-benchmark.json" --verify-pilot
```

A run from a separate copy of the network passed the Node parity check and reproduced the 572,783-byte frozen JSON byte for byte (SHA-256 `902e1e653ed75a3d32b0c9cb648450b539ef6ff488facb44e548e067047b9380`). On this machine the engine took 15.838 s. Sparse factorization and linear solves took 5.953 s. Complete detour enumeration and selection, including conventional practice scoring, took 0.234 s. These are one-run wall times. The engine total also includes assembly, flow validation, strength updates, scenario generation and evaluation. The engine timer stops before Node verification and serialization.

**Presentation verification scope.** The browser exercised the self-contained HTML through a loopback preview. The browser tool permits HTTP(S) URLs only, so direct file launch was not exercised there. The packaged code and data matched the source, and all rendering assets are embedded. No installation is needed to present. The verified rebuild used Python 3.12, NumPy 2.5.3, SciPy 1.18.1 and Node.

**Earlier checkpoint.** Milestones 1 and 2 and the benchmark file-import stretch were complete before the Velachery study above.

---

## Historical proposal and original inventory

**Project handover for a new chat · 3 December 2026**  
Workspace on Windows: `C:\Users\PRAJWAL V JOIS\Desktop\Progamming\Bio EL`. Shell: PowerShell. The spelling of `Progamming` is intentional.

## 1. Read this first

This is a college biomimetic engineering course project. The professor has given the team the green signal to pursue it. The professor and some audience members have limited computer science background. The team wants a scientifically honest project that is feasible for students, shows the biological mechanism clearly, and makes for a convincing live demo. A second team is also working from the Houbraken slime mold paper, so it matters that we can explain precisely what our team contributes.

**Working today:** A deterministic JavaScript command-line experiment compares three ways of choosing backup roads on a small benchmark. There is also an 11-slide project proposal with speaker notes. **In progress:** A partial first draft of a web interface predates the latest design. **Planned:** A Python district-scale engine, recorded growth replay, an interactive comparison, and a study on one real locality. The site, district, final dataset, and final study results are still open.

The user asked to settle the architecture and UI before coding. The latest design direction is in sections 7–9. The professor approved the project topic. The architecture, illustrative data contracts, and milestones are working proposals. Resume from the user's instruction in the new chat. If they request implementation, begin with the benchmark milestone in section 10.

## 2. The project in the professor’s language

A relief team has to plan how to get food, water and medicine from a supply depot to shelters. A backup may follow completely different streets and still cross the same low-lying neighbourhood as the normal route. One flood can block both. A longer road around the neighbourhood may be worth checking and preparing in advance. Crews have limited resources, represented by a maximum total length of roads in the plan.

Our tool takes an existing road map, one hypothetical depot, eight hypothetical shelters and a road-length budget. Before a flood, it chooses a set of normal routes and complete backup paths. Once the plan is fixed, the software applies previously unused simulated floods and checks which shelters remain reachable. The planned demo also traces the shortest surviving route to a selected shelter.

**Research question:** When a slime-mold-inspired planner periodically experiences simultaneous closures of nearby streets while choosing its backups, does its finished plan keep more shelters reachable under new simulated floods at the same road-length budget?

Preparing a road means including it in the routes a relief team would inspect and plan to use. A prepared road still closes when a simulated flood affects it. The full eligible map is available during design. Trucks in a test case can traverse only the selected roads that are open. The deliverable is a course prototype for comparing advance plans. The simulation takes closures as inputs and makes no prediction about the location of a future flood.

## 3. Biology, prior work and our contribution

| Origin | What it contributes |
|---|---|
| *Physarum polycephalum* | The organism connects food sources with tubes. Tubes carrying substantial internal flow tend to thicken. Underused tubes tend to shrink. This feedback changes the transport network over time. |
| Tero et al. (2010) | Researchers placed food sites in the pattern of cities around Tokyo, observed the tube network, compared it with the railway, and described adaptive network formation with a mathematical model. A tube corresponds to a candidate road in our software. Conductivity is how readily it carries virtual flow. |
| Houbraken et al. (online 2012, journal issue 2013) | Their stimulation rule boosts alternatives when too much flow passes through one intermediate junction. Their migration rule lets intermediate points move while designing a network. They evaluated connectivity after single and double link failures. Both years refer to the same paper. |
| Our implementation | We adapt the junction rule to fixed existing streets. In selected growth rounds, a synthetic local flood temporarily closes multiple nearby roads. Flow may go around that area, reinforcing detours before the final road plan is chosen. We then test that frozen plan on separate floods. |

The specific contribution is the **flood-during-growth extension, its fixed-street shelter-supply application, and its controlled comparison**. Prior research already encouraged backup paths during growth. The current evidence supports feasibility on a small map and a conditional benefit. Priority in the literature, superiority over all conventional methods, and performance in a real district have not been established.

Sources: [Tero et al., Science](https://doi.org/10.1126/science.1177894), [Houbraken et al., publisher and dates](https://link.springer.com/article/10.1007/s11047-012-9344-7), [Houbraken author manuscript, especially §§3.2 and 4.1](https://backoffice.biblio.ugent.be/download/4083393/4083424).

## 4. Workspace inventory and commands

| Path relative to workspace | How to use it |
|---|---|
| `feasibility.cjs` | Executable pilot and source of truth for benchmark results. No third-party Node dependency. The most recent refactor exposes `runPilot(useJunctionRule, report = false)` and retains both CLI modes. |
| `presentation/Keeping Flood Shelters Supplied - Project Proposal.pptx` | Current deck. Use this version when discussing the project. Slides 2 and 7 reuse the same schematic, and slide 10 gives results for the junction-rule experiment on the default split. |
| `presentation/Keeping Flood Shelters Supplied - Revised.pptx` and `presentation/Keeping Flood Shelters Supplied.pptx` | Earlier versions. Their wording and experiment context differ. |
| `demo/build.cjs`, `demo/layout.html`, `demo/style.css` | Partial draft using an older single-map dashboard. The builder expects `demo/viewer.js`, which is absent. The intended generated HTML is absent too. The draft is available for reference. |
| `.deck-build/` | Presentation source, RV Institutions badge, photographs, preview images, and validation reports. `project-update.mjs` generated the current deck. Bundled modules here served presentation authoring. |
| `.chart-data-*/` | Intermediate artifacts from slide creation. |

Run from the workspace root:

```powershell
node feasibility.cjs --junction
node feasibility.cjs
```

The **first command** runs the experiment used in the current proposal. The second reproduces the earlier, simpler tube model. Both ran successfully when writing this handover. To inspect the exported object without triggering the CLI report:

```powershell
node -e "const p=require('./feasibility.cjs').runPilot(true); console.log(Object.keys(p)); console.log(p.budgets.map(b=>b.cap));"
```

Returned fields are `coordinates, roads, depot, shelters, base, test, budgets`. Each budget has `cap, greedy, runs`. A run has `dry` and `flood` arrays of selected road IDs. Those keys describe how the plan was grown. Both plans receive exactly the same closures during evaluation. Coordinates are longitude first. Road IDs are zero-based positions in the road array. Internal node IDs are zero-based; the original Sioux Falls dataset numbers its nodes from 1. The export currently contains final plans and held-out closure sets. A growth replay will need extra recorded data.

## 5. How the reference implementation works

1. **Network and demand.** Stylized Sioux Falls benchmark, 24 nodes, 38 undirected links, total length 157 benchmark units. Depot is published node 10. Shelter nodes are 1, 4, 7, 12, 15, 18, 21 and 24. Length units in the pilot are illustrative. [Benchmark source](https://github.com/bstabler/TransportationNetworks/tree/master/SiouxFalls)
2. **Common base plan.** `backbone()` computes dry shortest paths from the depot, then takes the union of the routes to the eight shelters. Count shared segments once. The base length is 52. All three planners preserve that base.
3. **Flood generation.** `events()` samples 6,000 geographic points and closes the 2, 3 or 4 road midpoints nearest each point. Deduplicate by the complete set of road IDs, shuffle, and split. Default event seed 20261202 yields 166 practice masks and 167 held-out masks. Distinct masks can still overlap in geography. The pilot does not store a flood polygon.
4. **Virtual flow.** Pick one shelter per growth round. Open links carry flow according to their conductivity, length and the pressure difference between their endpoints. The solver enforces flow conservation at junctions. If the full open network cannot reach the selected shelter, skip the update for that round. A road score describes accumulated reinforcement and can change again later.
5. **Junction adaptation.** With `--junction`, find the busiest eligible intermediate junction carrying more than half the unit flow. Estimate the share through it with an auxiliary flow solve. Bound the estimated share by the actual edge flow so the remaining bypass share stays nonnegative. Boost the contribution of bypass flow when it exists. This is a fixed-street adaptation of Houbraken’s stimulation equations with an explicit numerical decision. The migration mechanism is omitted because the road geometry is fixed.
6. **Growth settings.** `trainTubes()` starts all conductivities at 1. The junction version uses 10,000 rounds, threshold 0.5, bypass bonus 2, exponent 1.4, update step 0.01, and a conductivity floor of 0.001. Five paired demand seeds are 51 through 55. Both variants see the same sequence of selected shelters for a given seed. The flood-aware variant samples a practice closure in about 40% of its rounds. Its weather sequence uses a separate generator. The open-road variant grows with all roads available.
7. **Choose whole bypasses.** `bypasses()` finds paths through as-yet-unselected edges that reconnect to the current plan and fit the remaining budget. `design()` adds one complete bypass at a time. The conventional greedy planner ranks each by added reachable shelter cases on practice floods per additional unit of length. The two Physarum planners rank candidates by length-weighted average conductivity. Equal scores favour shorter candidates. Caps are 64, 76 and 88 total units, including the 52-unit base. Preserve tie handling and iteration order when checking parity.
8. **Evaluate.** Under each held-out closure, compare depot reachability on the chosen roads with reachability on the full eligible network under that same closure. Count one **avoidable cutoff** for each shelter the plan misses that the full network can still reach. The same shelter can count again in another flood. Fewer cutoffs is better. Measure the shortest surviving delivery distance separately from the sum of prepared road lengths.

## 6. Results to reproduce and what they establish

**Current proposal, default seed, junction-rule comparison.** The 167 test floods × 8 shelters give 1,336 shelter-by-flood cases. The full map can reach the shelter in 1,316. With just the 52-unit shortest-route base, 248 cutoffs are avoidable. It is a lower-cost reference. The matched-budget comparison is below.

| Total cap | Actual length used by each planner | Conventional cutoffs | Dry junction-rule cutoffs | Flood-aware cutoffs, seeds 51 through 55 |
|---:|---:|---:|---:|---|
| 64 | 63 | 85 | 85 | 85, 85, 85, 85, 85 |
| 76 | 72 | 32 | 32 | 32, 32, 32, 32, 32 |
| 88 | 88 | 20 | 20 | 14, 14, 20, 14, 14 |

**Earlier simpler model.** The often-quoted “28 versus 32” came from running without `--junction`. At the middle cap its two tube variants each used 73 units and scored 28, while conventional used 72 and scored 32. Use the table above when explaining the published-rule adaptation in the current deck.

**Sensitivity check.** Two additional event seeds were checked by substituting the event RNG seed in memory, leaving the file intact. The event seed affects the sampled closure masks as well as the shuffle. At seed 20261203, all methods tied at every cap (72, 30 and 20 cutoffs). At seed 20261204, all tied at the first two caps (95 and 34); at the largest cap the conventional and dry plans scored 27, and each flood-aware run scored 18. Including the default experiment, flood-aware improved on dry in 9 of 15 high-budget pairs and tied in six. All 30 low- and middle-budget pairs tied. These are repeated experiments on one small topology, with reused test events within each group of five. The program currently exposes the event seed as a constant.

**Verified example for the first UI milestone.** Use the default event seed, cap 88, first paired growth run (seed 51). Choose `test[1]`, the second held-out closure. It closes zero-based road IDs 11 and 28, corresponding to published node pairs 7–18 and 16–18. Select `shelters[5]`, published node 18. The conventional and dry junction-rule plans lose access. The flood-aware plan still contains an open route through published nodes **10 → 15 → 22 → 21 → 20 → 18**, length **21**. This establishes a valid surviving path. Use a weighted shortest-path calculation before labelling a displayed path “shortest.” This is a selected demonstration case. Show the full results and accessible tie cases alongside it. A training replay for the same plan must use recorded practice rounds; keep this test mask held out.

## 7. Proposed architecture for the district version

Run a local preparation and simulation pipeline ahead of the presentation. Export a small experiment bundle. The browser loads that bundle and changes the current shelter, planner or flood instantly, without retraining the model. Keep the reproducible Node pilot as an independent check while moving district-scale calculations to Python.

| Layer | Proposed implementation | Output or responsibility |
|---|---|---|
| Street preparation | Python + OSMnx | Download one bounded area, store the original snapshot and attribution, simplify intersections while retaining street geometry, preserve stable node and road IDs, measure road lengths in metres, and attach the hypothetical depot and shelters. |
| Network and scenarios | NetworkX and geographic geometry operations | Build the base routes, generate local simulated flood footprints, and translate each footprint into closed road IDs. Deduplicate masks before splitting practice and test sets. Cache the split. |
| Planning engine | Python + SciPy sparse linear algebra | Solve flows, apply the fixed-street junction rule, record selected growth rounds, and rank complete detours under each cap. Keep the conventional planner on the same candidate roads and budgets. |
| Evaluation and export | Python, JSON and GeoJSON | Store the map, frozen plans, closed roads, reachability, route lengths and experiment metadata with stable IDs. Distinguish high-level results from the specific route and replay frames needed for the demo. |
| Interactive viewer | HTML, CSS, JavaScript and Leaflet | Serve locally, use locally available map geometry and assets, and show the actual recorded experiment. Display map-data attribution. |

**Feasible first scope.** Pick a connected network of two-way, drive-eligible streets for the first study. Make the restriction visible. Use the same eligible network as the full-map reference for every planner. Choose a boundary that leaves room for detours and inspect for artificial cutoffs near it. A Bengaluru locality was suggested for familiarity. No locality or real facility locations have been selected.

**Why the pilot cannot simply be pointed at a city.** Its solver is dense, and it enumerates complete candidate bypasses with a depth-first search. Larger graphs can cause rapid growth in both memory and runtime. Profile flow solving and bypass generation separately on a small extract. A sparse solver and, if needed, a bounded common candidate set are sensible district adaptations. If candidate generation changes, record the change and recheck all three methods with the same candidates.

**Suggested experiment bundle.** These names are a proposed interface, not files present today.

- Map: nodes with IDs and coordinates, road IDs with endpoints, lengths, geometry and direction policy, depot ID, shelter IDs.
- Scenarios: ID, practice/test membership, closed road IDs and actual footprint if available. The benchmark viewer can mark closed links directly.
- Plans: experiment/run ID, planner, seed, budget cap, actual length, base road IDs and selected road IDs. Save dataset version and units once with the experiment.
- Replay: sampled round number, shelter ID, practice-mask ID or dry state, open/closed roads, and observed conductivity or flow values. Label whether thickness shows conductivity or instantaneous flow.
- Test outcomes: scenario, shelter, planner and run, full-map reachability, plan reachability, avoidable cutoff, and shortest surviving distance where defined. Compute or store a witness path for “Show missed route.” Define extra distance relative to that shelter’s normal dry route.

## 8. Latest UI direction

The presentation asks **“Why did this plan include the longer road?”** Give the audience two distinct moments: choosing roads before a flood, then testing the finished plans on a new flood.

**Opening and planning replay.** Start focused on one depot-to-shelter case. Show other streets quietly in the background. Directly label the depot, shelter and, where justified by the actual case, the main route, nearby backup and outer detour. The primary action is **Replay planning**, with pause and step controls. Show a recorded practice closure, how available roads carry flow, and how road scores change over subsequent recorded rounds. At the end, switch from score thickness to the selected roads. Budget, seed and scenario controls can sit under **Change experiment**. The deck’s fictional three-road illustration explains the idea; use real computed routes in the app.

**Testing.** Freeze both plans. Show two synchronized maps at the same extent, initially dry junction-rule versus flood-aware. One **Apply test flood** action closes the same streets on both. Lock the destination, budget, run and flood together. Allow either pane to display the conventional plan. Show one of three outcomes per plan: truck can reach the shelter; plan missed an available detour; all eligible routes are cut off. **Show missed route** draws an actual open route on the full map when the cutoff is avoidable.

**Results.** Below the map comparison, show how often flood-aware had fewer, equal or more avoidable cutoffs than dry at each budget across paired runs. Expand to see actual cutoffs, actual road lengths and the conventional results. Make ties accessible. Show total shelter access during the selected event separately from aggregate cutoffs across many events. Later, optional custom flood drawing could be offered as an exploratory case outside the scored test set.

**Visual design.** Light professional background, grey street network, pale blue flood extent, red closure crosses and teal surviving routes. Keep colors and map scale consistent between panes. Use text and symbols as well as colour. A lecturer should be able to point at an individual closed road and explain the consequence. Prior deck requirements included formal fonts, a small RV Institutions badge at upper left on each slide, moderate content, and imagery/maps that stay consistent.

## 9. What the current proposal deck says

The 11 slides move from the relief problem to the biological model, the engineering extension and the pilot. In order: (1) title and New Orleans flood photo, (2) one flood closing both planned routes, (3) the constrained planning decision, (4) map/select/evaluate objectives, (5) Tero and tube reinforcement, (6) Houbraken’s two extensions, (7) flood exposure during planning, (8) three planners under one cap, (9) planned demo and avoidable cutoff, (10) benchmark results on the default split, (11) papers and photo credits. The New Orleans photo is illustrative. The real district is future work. The talk should be understandable without knowing graph theory.

## 10. Recommended sequence and completion checks

| Milestone | First work to do | Evidence of completion |
|---|---|---|
| **1. Benchmark parity and export** | Turn the verified default input, event masks and matched demands into repeatable fixtures. Implement or verify the corresponding Python engine. Export road selections and a small sample of genuine practice rounds. | Reproduce the base length, matched-budget table and node-18 example. Every plan connects all eight shelters when dry. Distinct selected road lengths sum to the reported total and respect the cap. Train/test closure sets are disjoint. |
| **2. One complete interactive case** | Use the benchmark bundle to build planning replay, freeze, paired maps, test flood, outcome, and “Show missed route.” | Each route is continuous, starts at the depot, ends at the selected shelter and only uses allowed open roads. The UI and evaluator agree on the example, a tie and a fully isolated case. Switching plans leaves the test conditions fixed. |
| **3. Real locality** | Select a bounded area, save a road snapshot, locate the hypothetical facilities, check street eligibility and boundary effects, and measure runtime on a small extract. | Plans fit the budgets measured in metres. GeoJSON coincides with the roads used for routing. The simulation and offline viewer work on the chosen area. |
| **4. District experiment and presentation** | Freeze input, mask splits, paired seeds and budgets. Evaluate all methods on the same events. Report variability, actual length and surviving trip distances. | Another run reproduces the outputs. An audience can follow an individual case and find the aggregate results. Update the deck with district findings when they exist. |

For exact cross-language comparisons, export pre-generated masks and demand/closure sequences or implement the same seeded RNG and stable ordering. Giving Python and JavaScript the same numeric seed alone can produce different sequences. If parity differs, isolate scenario generation, flow updates, candidate ordering, road selection and final scoring before interpreting a new scientific result.

**Decisions still open:** locality and study boundary; exact district budget levels after measuring the base plan; shelter and depot placements; flood footprint shapes, frequencies and split design; district candidate-search limits if benchmarking requires them; and which recorded practice rounds best illustrate an actual final plan. The school-project scope assumes one district, synthetic closures and a local demo. A citywide live dispatch system, hydraulic flood prediction, traffic simulation, fleet scheduling and real emergency deployment are outside the present proposal.

## 11. Archived proposal-era starter message

For the current discussion, use [the December 5 handover](MINI_HANDOVER.md). The quotation below records the earlier milestone request.

> We’re continuing the approved biomimetic engineering project “Keeping Flood Shelters Supplied.” Read PROJECT_HANDOVER.md at the root of this workspace first. The working baseline is feasibility.cjs with --junction. The latest presentation is the Project Proposal deck. The demo folder is partial and predates our latest UI design. Our planned demo has a recorded planning replay, followed by two synchronized maps that test frozen plans on the same unseen flood. Use the benchmark figures and the node-18 case as checks. Begin with the milestone I specify in this chat and explain decisions in plain language suitable for our professor.
