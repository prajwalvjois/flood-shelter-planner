# Keeping Flood Shelters Supplied — new chat handover (finalization)

> **Superseded:** start with [README.md](README.md) (project overview) and [CLAUDE.md](CLAUDE.md) (rules for AI assistants). This file is kept as the research handover history.

**5 December 2026. Start in the existing Bio EL workspace (`codex/case-picker`, working tree on top of `705cc23`).** The algorithm research is complete. The new **biomimetic grow-and-prune flood-aware planner (`flood-gp`)** beats the 2012-style `Original dry` baseline across **both Velachery and Jayanagar** on locked `final` floods and on 576 brand-new unseen `fresh-test` floods. The next chat is for **finalizing the project**: final planner choice, HTML viewer / UI update or redesign, and final presentation materials.

## Where we stand

1. **Why the earlier `Revised` rule failed in Jayanagar (solved via practice-only checks):**
   - The 500 m candidate limit (`MAX_BYPASS_M = 500`) chops 800–1,250 m outer detours into 2- and 3-piece chains attaching to interior junctions (**97.4%** of useful zero-gain picks in Jayanagar; **89.1%** in Velachery). `Revised` banned zero-gain stepping stones whenever any `+1` fix fit, starving those corridors.
   - Meanwhile, both original slime-mould planners wasted **839–1,006 m/plan** on dead inner loops (`laterDrop = 0`), and `Original flood-aware` lost to `Original dry` in Jayanagar at 9,340 m and 11,210 m by stranding half-built bridges right at the budget cliff.
2. **What we built (`flood-gp` in [experiments/flood_grow_prune.py](experiments/flood_grow_prune.py)):**
   - **75% wet growth (`wet75`):** 75% practice-flood rounds + 25% open-road anchor rounds (reducing the 60% dry dilution in `v1`).
   - **Biomimetic overgrow-and-prune:** Overgrow up to `cap + 1,800 m` by slime-mould strength so multi-piece corridors finish; prune zero-practice-loss bypasses (`drop = 0`, preserving dry connectivity); trim if over `cap` by lowest `loss / metre` (re-pruning orphaned pieces); refill spare metres using `(gain > 0, strength, -length)`.
   - **Ablation insight:** `flood-v1-gp` (existing 40% wet growth + overgrow-and-prune) scored nearly identically to `flood-gp`, proving **overgrow-and-prune** drove the gain.
3. **Headline two-city attainable-delivery rates (5 seeds × 3 splits):**

| Locality | Budget | Original dry | Original flood-aware | Revised flood-aware | **`flood-gp` (`final`)** | **`flood-gp` (`fresh-test`)** |
|---|---:|---:|---:|---:|---:|---:|
| Velachery | 8,750 m | 90.8% | 91.6% | **93.6%** | 92.9% | 92.6% *(dry 91.6%)* |
| Velachery | 10,500 m | 95.0% | 95.3% | 95.7% | **96.0%** | **95.5%** *(dry 94.7%)* |
| Velachery | 12,250 m | 95.6% | 96.1% | 96.2% | **96.4%** | **96.0%** *(dry 95.4%)* |
| Jayanagar | 9,340 m | 91.2% | 89.3% | 90.2% | **92.9%** | **92.1%** *(dry 90.8%)* |
| Jayanagar | 11,210 m | 97.2% | 95.8% | 95.3% | **99.0%** | **98.2%** *(dry 96.5%)* |
| Jayanagar | 13,070 m | **99.4%** | 99.2% | 98.2% | 99.2% | 98.7% *(dry 99.1%)* |

   Across all 90 paired runs (both cities), **`flood-gp` vs `Original dry`** won **65 / 4 / 21** on `final` and **71 / 6 / 13** on `fresh-test`.

## Update · 11 December 2026: results locked + `dry-gp` ablation

- **Locked:** commit `f1628d0`, tag **`v2.0-results-locked`**. `verify_lock()` and both `--check-repeat` runs pass. (Jayanagar Stage 5 result files were re-scored to include `dry-revised` rows like Velachery's; every other number is byte-identical.)
- **Ablation `dry-gp`** ([experiments/dry_grow_prune.py](experiments/dry_grow_prune.py), [REPORT](experiments/dry-gp-ablation-v1/REPORT.md)): the original dry 2012-style mould + the same overgrow-and-prune step. Run after the lock and changes no locked result.

| Both cities combined (90 pairs) | `final` W / T / L (mean Δ) | `fresh-test` W / T / L (mean Δ) |
|---|---:|---:|
| `dry-gp` vs `Original dry` | 63 / 22 / 5 (+8.3) | 65 / 14 / 11 (+6.4) |
| `flood-gp` vs `Original dry` | 65 / 4 / 21 (+7.9) | 71 / 6 / 13 (+5.8) |
| `flood-gp` vs `dry-gp` | 21 / 25 / 44 (−0.4) | 39 / 16 / 35 (−0.5) |

- **Presentation decision (user, 11 Dec):** The project is presented as an implementation. **`flood-gp` is the final planner.** Slides and demo show `flood-gp` vs `Original dry` (plus `Original flood-aware` to show plain flood practice alone did not beat the 2012 method). `dry-gp` stays in the repo only; it is **not** shown. Do not claim flood practice during growth is the sole cause of the win: attribute it to the combined flood-aware mould + overgrow-and-prune.
- **Meaning:** The win over the 2012 method comes from **overgrow-and-prune, where roads are tested against practice floods**. Practising with floods *while growing* helped a little in Velachery (`flood-gp` vs `dry-gp` +2.0, 32/2/11 on `fresh-test`), hurt a little in Jayanagar (−3.1, 7/14/24), and is a wash overall. `flood-gp` remains the presented final model (chosen before these tests); the honest framing is "flood experience pays off when the mould *prunes*, not while it *grows*."

## Key framing & constraints

- **No neural-network AI:** The planner is a **biomimetic mathematical simulation** (*Physarum* flow-conductivity feedback) + sparse linear-algebra flow physics + exact Dijkstra shortest-path routing and pruning.
- **Locked Stage 4 files:** Keep `experiments/flood-splits-v1/` and its hashed source files untouched (`verify_lock()` currently passes).
- **Current UI & deck status:** The offline HTML demos (`demo/Flood Relief Planner.html`, `district/Velachery Flood Study.html`) and PowerPoints (`presentation/`) still show only the earlier historical snapshots and have **not** yet been updated with Jayanagar or `flood-gp`.

## Where to start in the next chat

- Read [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) for the complete Stage 1–5 timeline, version guide, diagnosis, ablations, and reproduction commands.
- Full Stage 5 reports: [jayanagar-grow-prune-v1/REPORT.md](experiments/jayanagar-grow-prune-v1/REPORT.md) and [velachery-grow-prune-v1/REPORT.md](experiments/velachery-grow-prune-v1/REPORT.md).
- Decide with the user: (1) whether to showcase `flood-gp` or `flood-v1-gp` as the final planner, (2) how to update/redesign the interactive HTML viewer for Jayanagar + grow-and-prune, and (3) what final presentation slides/tables are needed.
