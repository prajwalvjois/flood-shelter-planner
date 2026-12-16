# Keeping Flood Shelters Supplied

Imagine you need to deliver food, water and medicine to eight shelters after a flood. You can only prepare a limited length of road in advance. Which backup roads would you pick so trucks can still get through when nearby streets close?

This RV College of Engineering course project lets you explore that question on real street maps of **Velachery, Chennai**, and **Jayanagar, Bengaluru**. Choose a simulated flood and a shelter, compare two road plans side by side, and watch where each truck can go. The depot and shelters are hypothetical, and the floods are simulated.

## Run the interactive demo

1. On this repository's GitHub page, click **Code → Download ZIP**.
2. Extract the ZIP. On Windows, right-click it and choose **Extract All**. Open the extracted project folder.
3. Open the `final` folder and double-click **Flood Shelters Final Demo.html**. If prompted, choose a web browser.

The demo works offline once extracted. A web browser is all you need. If you already have the project files, start at step 3. [Demo file in the repository](final/Flood%20Shelters%20Final%20Demo.html)

## What to try first

1. **See the planner explore.** Pick **Jayanagar** and press **Play** in **Grow**. A blue circle marks a practice flood. Thicker lines show roads the simulated slime mould has given more weight.
2. **See how the road plan is made.** In **Overgrow, then prune**, choose **11,210 m** and click **Next step**. The planner first tries extra detours so pieces can connect, then removes roads and fits the plan within the road-length limit.
3. **Test a shelter delivery.** Switch to **Velachery**, then open **Flood test**. Choose **10,500 m**, compare with the **2012 slime mould method**, and select **Ours delivers more**. Use the arrows to reach **Unseen flood 34 of 96** and click **Shelter C**. Both plans face the same closed roads. Our plan has an open detour to the shelter.
4. **See how the plans did across many floods.** Open **Results** and choose **Unseen fresh-test floods**. The delivery rate measures how often a plan reached a shelter when at least one route existed on the full open street map.

The slime mould idea comes from how the organism strengthens the tubes it uses and withdraws from less useful ones. In the simulation, streets act as tubes. The program uses simulated flow to find promising detours, then checks those detours against practice floods before deciding which roads to keep.

For a plain-language explanation and likely demo questions, open the [student guide](STUDENT_DEMO_GUIDE.md). For the design choices and source code walkthrough, use the [implementation guide](IMPLEMENTATION_GUIDE.md).

## The project in plain words

Before a flood, a relief team must choose which roads to prepare between a supply **depot** and **eight shelters**, within a fixed **road-length budget**. Floods are local, so a backup road beside the main road often floods with it.

We grow a virtual slime mould over real streets. Each round, virtual food flows from the depot to one shelter; busy streets get stronger and idle ones fade. This is the Tero 2010 tube model plus the Houbraken 2012 "junction bypass" rule. We add two habits borrowed from the real organism:

1. **Practice floods while growing.** In about 75% of 10,000 growth rounds, a simulated flood closes nearby roads first, so flow learns to go around flooded areas.
2. **Overgrow, then prune.** The planner adds backups by tube strength until it is 1,800 m past the budget. It then withdraws every tube whose removal costs no delivery in the practice floods, trims to the budget and refills small gaps.

No neural networks are used: the model is a simulated organism, exact flow physics (sparse linear solves) and exact shortest routes (Dijkstra).

## Headline results (locked)

The study uses two OpenStreetMap localities: **Velachery** (Chennai) and **Jayanagar** (Bengaluru). For each one it runs 3 flood splits × 5 growth seeds × 3 budgets (1.25×, 1.5× and 1.75× the base routes). Plans are tested on floods they never saw: the locked `final` floods, and 576 `fresh-test` floods generated afterwards.

| Claim | Number |
|---|---|
| Ours vs the 2012 method, paired runs on fresh-test floods (wins/ties/losses) | **71 / 6 / 13** |
| Ours vs the 2012 method on the locked `final` floods | **65 / 4 / 21** |
| Jayanagar at 11,210 m: missed deliveries, 2012 method → ours | **3.5% → 1.8%** (`final`: 2.8% → 1.0%) |
| Highest fresh-test delivery rate across the five displayed planners | **4 of 6** city-and-budget settings |
| Gain over the conventional greedy planner, Jayanagar (fresh-test) | **+19.3 deliveries per run**, up to +4.9 percentage points |
| Where a rival edges ahead (fresh-test) | Jayanagar 13,070 m: 2012 method 99.1% vs ours 98.7%. Jayanagar 9,340 m: greedy 93.5% vs ours 92.1% |

The full tables are in [MINI_HANDOVER.md](MINI_HANDOVER.md), [experiments/velachery-grow-prune-v1/REPORT.md](experiments/velachery-grow-prune-v1/REPORT.md) and [experiments/jayanagar-grow-prune-v1/REPORT.md](experiments/jayanagar-grow-prune-v1/REPORT.md).

## Planner names: code ↔ presentation

| Code name | Shown as | What it is |
|---|---|---|
| `flood-gp` | **Ours**, "Flood-aware overgrow & prune" | 75% practice-flood growth + overgrow-and-prune. **The final planner.** |
| `dry` | "2012 slime mould method" / "Original dry" | The baseline: dry growth + junction rule + strength-ranked bypasses |
| `flood` | "Flood-aware v1" | 40% practice-flood growth, 2012-style selection |
| `flood-revised` | "Flood-aware v2" | Prefers bypasses with immediate practice gain |
| `conventional` | "Conventional greedy" | No biology: adds the bypass with the most practice deliveries per metre |
| `flood-wet75`, `flood-v1-gp`, `dry-revised` | not shown | Intermediate variants and ablations |
| `dry-gp` | **never shown** | Ablation: overgrow-and-prune on the dry mould. It is in the repo but deliberately left out of the demo, paper and slides (the user's decision). |

## Deliverables

| What | Where |
|---|---|
| **Final interactive demo** (offline, one file) | [final/Flood Shelters Final Demo.html](final/Flood%20Shelters%20Final%20Demo.html). Guide: [final/README.md](final/README.md) |
| **Research paper** | [Read the PDF](output/pdf/Overgrow_and_Prune__Flood_Aware_Physarum.pdf) · [Overleaf upload ZIP](paper/overleaf-upload.zip) · [LaTeX source](paper/main.tex) |
| **Final slide deck** (16 slides, speaker notes) | [presentation/Keeping Flood Shelters Supplied - Final.pptx](presentation/) |
| Earlier proposal decks (historical) | `presentation/Keeping Flood Shelters Supplied*.pptx` |
| Earlier demos (historical, keep unchanged) | `demo/Flood Relief Planner.html` (Sioux Falls), `district/Velachery Flood Study.html` |

## Folder map

| Path | Contents |
|---|---|
| `engine/benchmark.py` | Core engine: road network, virtual flow + junction rule (`signal`), bypass search, 2012-style `design`, growth |
| `feasibility.cjs`, `engine/reference.cjs` | Original JavaScript pilot (Sioux Falls); the Python engine reproduces it exactly |
| `district/` | Velachery OSM extraction and the first single-split study (historical) |
| `experiments/flood-splits-v1/` | **LOCKED** two-city study: maps, splits, plans and results. Do not edit. |
| `experiments/run_flood_study.py`, `study_*.py` | Pipeline for the locked study (`verify_lock()` is in `study_results.py`) |
| `experiments/flood_grow_prune.py` | The final planner (`grow_and_prune_design`, `grow_wet75`) and the fresh-test floods |
| `experiments/{velachery,jayanagar}-grow-prune-v1/` | Saved growth, plans and results for the final planner |
| `experiments/dry_grow_prune.py`, `dry-gp-ablation-v1/` | The dry-gp ablation (not presented) |
| `experiments/export_final_demo.py` | Builds `final/data.json`, the single data source for the demo, paper figures and deck |
| `final/` | The final demo: `src/` (layout, styles, app), `build.cjs`, `verify.cjs` |
| `paper/` | LaTeX paper, `refs.bib`, `figures/make_figures.py` |
| `.deck-build/final-deck.cjs` | Generator for the final slide deck (uses `final/data.json` and `.deck-build/final-assets/`) |
| `PROJECT_HANDOVER.md`, `EXPERIMENT_*.md`, `MINI_HANDOVER.md` | Detailed history and research notes. Long; read them only when you need the background. |

## Common commands

Run these from the workspace root. You need Python 3.12 with NumPy and SciPy, and Node.

Check that the locked results are untouched (about 3 s):

```powershell
python -B -c "import sys; sys.path.insert(0,'experiments'); import study_results; study_results.verify_lock(); print('verify_lock OK')"
```

Re-check that the final planner is deterministic, per city (a few minutes each):

```powershell
python -B experiments/flood_grow_prune.py --city velachery --check-repeat
```

```powershell
python -B experiments/flood_grow_prune.py --city jayanagar --check-repeat
```

Rebuild and verify the demo:

```powershell
python -B experiments/export_final_demo.py; node final/build.cjs; node final/verify.cjs
```

Regenerate the paper figures. Then upload `paper/overleaf-upload.zip` to overleaf.com; LaTeX is not installed on this machine.

```powershell
python -B paper/figures/make_figures.py
```

Rebuild the slide deck. pptxgenjs is not a project dependency, so install it somewhere temporary first:

```powershell
npm install --prefix "$env:TEMP\pptxgen" pptxgenjs@3
```

```powershell
$env:PPTXGENJS = "$env:TEMP\pptxgen\node_modules\pptxgenjs"; node .deck-build/final-deck.cjs
```

To regenerate the slide images after changing the paper figures, rasterize `paper/figures/fig_{maps,growth,prune,flood}.pdf` at 480 dpi into `.deck-build/final-assets/`, for example with PyMuPDF. PowerPoint is installed, so slides can be rendered to PNG for checking through the `PowerPoint.Application` COM object.

## Rules for working here

- **Never modify the locked files in `experiments/flood-splits-v1/`, and never break `verify_lock()`.** Run the check above after any change to `experiments/`.
- Leave the historical demos (`demo/`, `district/`) and the old proposal decks unchanged.
- **Do not show `dry-gp`** in any presentation material. `flood-gp` is the final planner.
- Every number shown anywhere must come from the locked results, through `final/data.json` or the REPORT files. The tone may be positive, but the claims must be accurate. Keep the "where a rival edges ahead" caveats.
- Write explanations in plain language for a college biomimetics audience. The author is a CS undergraduate who is new to graph algorithms.
- Spelling: "slime mould", "practise" (British), as in the demo and paper. The older proposal decks say "slime mold".

## What could be done next

- **Presentation prep:** rehearse with the walkthrough in [final/README.md](final/README.md) and the deck's speaker notes. Record a 1–2 minute backup video of the demo.
- **Paper:** fill in the author, USN, department and guide placeholders in `paper/main.tex`, then compile on Overleaf.
- **Check on the presentation laptop:** double-click the demo HTML (`file://`). It has only been tested through a local web server.
- **Not done, by choice:** phone and narrow-screen layout for the demo.
- **Research extensions (future scope):** real flood maps (elevation or historical extents), official shelters and depots, more cities or wards, multiple depots, and live re-routing during a flood.
- **Housekeeping:** push the branch or open a pull request when the user asks. `.claude/` and `work/` are deliberately left uncommitted.
