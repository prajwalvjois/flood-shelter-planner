# Final demo: flood-aware slime mould

**Open it:** double-click `Flood Shelters Final Demo.html`. It is one self-contained file (~0.8 MB) that works offline, with no install needed. The older demos in `demo/` and `district/` are unchanged historical versions.

## What each section shows

1. **Grow:** the mould's tubes thicken over 10,000 rounds while practice floods (blue circles) close roads. Press **Play**.
2. **Overgrow, then prune:** step through *Normal routes → Overgrow → Prune dead tubes → Trim → Refill*. New tubes grow outward from where they join the plan. Dead tubes turn red and shrink back into the network, leaving a faint trace. Tick **Show the 2012 method's plan** to compare.
3. **Flood test:** pick a budget, the planner to compare with, and a filter. Each new flood zooms in, spreads, and turns the roads it reaches red. Then both trucks drive at the same speed. A truck that is cut off follows its plan's normal route, stops at the first flooded road (red pulse), and the open street route it missed appears dashed. **Replay flood** runs it again. Click a shelter card or a shelter on the map to drive to that shelter instead.
4. **Results:** every seed and split for both cities, on unseen fresh-test floods or the locked final floods. Includes head-to-head wins, ties and losses, plus a table view.

Use the **Velachery / Jayanagar** switch at the top right to change city.

**Keyboard (for presenting):** in Grow, <kbd>Space</kbd> plays or pauses. In Prune, <kbd>←</kbd>/<kbd>→</kbd> change step and <kbd>R</kbd> replays the step. In Flood test, <kbd>←</kbd>/<kbd>→</kbd> change flood, <kbd>A</kbd>–<kbd>H</kbd> pick a shelter and <kbd>R</kbd> replays the flood. Keys act on whichever section is in the middle of the screen.

## Suggested 3-minute walkthrough

1. Read the hero tiles in Jayanagar: 28 wins, 5 ties, 12 losses vs the 2012 method. Missed deliveries at 11,210 m fall from 3.5% to 1.8%.
2. **Grow:** press Play and point at a blue practice flood, then at the tubes thickening around it.
3. **Prune:** use the 11,210 m budget and click through all five steps. At step 3, the red dotted tubes are loops that never helped in any practice flood.
4. **Flood test:** switch to Velachery at 10,500 m, filter "Ours delivers more", and go to flood 34. Watch the 2012 plan's truck get stuck at the flood while ours drives around it. Press <kbd>R</kbd> to replay.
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
