# Final demo: flood-aware slime mould

**Open it:** double-click `Flood Shelters Final Demo.html`. It is one self-contained file (~0.8 MB) that works offline, with no install needed. The older demos in `demo/` and `district/` are unchanged historical versions.

## What each section shows

1. **Grow:** the mould's tubes thicken over 10,000 rounds while practice floods (blue circles) close roads. Press **Play**.
2. **Overgrow, then prune:** step through *Normal routes → Overgrow → Prune dead tubes → Trim → Refill*. Tick **Show the 2012 method's plan** to compare.
3. **Flood test:** pick a budget, the planner to compare with, and a filter. Each new flood zooms in automatically. Click a shelter card or a shelter on the map to draw each truck's route. A dashed white line is an open street route the plan missed.
4. **Results:** every seed and split for both cities, on unseen fresh-test floods or the locked final floods. Includes head-to-head wins, ties and losses, plus a table view.

Use the **Velachery / Jayanagar** switch at the top right to change city.

## Suggested 3-minute walkthrough

1. Read the hero tiles in Jayanagar: 28 wins, 5 ties, 12 losses vs the 2012 method. Missed deliveries at 11,210 m fall from 3.5% to 1.8%.
2. **Grow:** press Play and point at a blue practice flood, then at the tubes thickening around it.
3. **Prune:** use the 11,210 m budget and click through all five steps. At step 3, the red dotted tubes are loops that never helped in any practice flood.
4. **Flood test:** switch to Velachery at 10,500 m, filter "Ours delivers more", and go to flood 34. The 2012 plan's route to Shelter C runs through the flood. Ours goes around it.
5. **Results:** the head-to-head bars show that ours beats every earlier planner overall. Read the "Where ours is not on top" note aloud, so the comparison stays honest.

## Rebuild and verify

From the workspace root:

```powershell
python -B experiments/export_final_demo.py
node final/build.cjs
node final/verify.cjs
```

`export_final_demo.py` replays the saved growth and the overgrow-and-prune steps, and stops if either differs from the locked results. `verify.cjs` re-runs the page's own route finder on all 23,040 plan outcomes and audits every drawn route: each must be continuous, use only prepared roads that are open, and have the saved length.

The maps show split 1 and growth seed 51. Road data © OpenStreetMap contributors (ODbL).
