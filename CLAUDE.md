# Guide for AI assistants working in this repo

Read [README.md](README.md) first. It explains what the project is, the locked results, where every file lives, the commands, and what can be done next.

## The project in one paragraph

This is a biomimetics course project. A virtual slime mould (*Physarum*) plans backup relief roads from a depot to eight shelters under a road budget, on real OpenStreetMap streets in Velachery (Chennai) and Jayanagar (Bengaluru). The final planner, `flood-gp`, practises with simulated floods while it grows, then overgrows and prunes. It beats the 2012 Houbraken et al. slime-mould method: 71/6/13 wins, ties and losses on 576 unseen floods. The research, demo, paper and slide deck are complete.

## Hard rules

1. **Never modify `experiments/flood-splits-v1/` and never break `verify_lock()`.** After touching anything in `experiments/`, run:
   `python -B -c "import sys; sys.path.insert(0,'experiments'); import study_results; study_results.verify_lock(); print('verify_lock OK')"`
2. Leave the historical demos (`demo/`, `district/`) and the old decks in `presentation/` unchanged.
3. Never show `dry-gp` in presentation material (demo, paper, slides). `flood-gp` is the final planner.
4. Every number must trace back to the locked results (`final/data.json` or the `experiments/*/REPORT.md` files). Never invent or round in a way that flatters. A positive tone is fine; overclaiming is not. Keep the caveats about where a rival edges ahead.
5. Commit only when asked, and never push unless asked. `.claude/` and `work/` stay uncommitted.

## How to talk to the user

- The user is a CS undergraduate who is new to graph algorithms. Explain in plain language suitable for a college biomimetic-engineering presentation.
- When they ask for options, give clear options with a recommendation, and wait for their go-ahead before large changes.
- The user prefers multiple-choice questions to typing answers.

## Environment notes (Windows)

- Python 3.12 has NumPy, SciPy, matplotlib and PyMuPDF. LaTeX, LibreOffice and python-pptx are **not** installed.
- **PowerPoint is installed.** Render slides to PNG for visual checks through the COM object (`New-Object -ComObject PowerPoint.Application`, then `Slide.Export(path, "PNG", 1600, 900)`).
- pptxgenjs is not a project dependency. See "Common commands" in README.md for building the deck.
- The single source of data for the demo, paper figures and deck is `final/data.json`, built by `experiments/export_final_demo.py`. That script replays the locked runs and stops if anything drifts.
- `final/verify.cjs` audits every route the demo draws. Run it after any demo change.

## Spelling and naming

- Use "slime mould" and "practise" (British spelling), as in the demo and paper.
- Planner display names: "Ours" (`flood-gp`), "2012 slime mould method" (`dry`), "Flood-aware v1" (`flood`), "Flood-aware v2" (`flood-revised`), "Conventional greedy" (`conventional`).
