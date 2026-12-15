# Keeping Flood Shelters Supplied — implementation guide

Start with the [student guide and evaluator questions](STUDENT_DEMO_GUIDE.md) for the short version. Open the [final offline demo](final/Flood%20Shelters%20Final%20Demo.html) to follow the stages on the map.

## 1. What the program builds

Imagine a relief team that has time to inspect and prepare only a limited length of road before a flood. The team wants to keep eight shelters reachable from one supply depot. The program chooses a **plan**, which is a list of existing roads to prepare. The plan includes normal routes plus backup roads. Preparation means earmarking roads for inspection and use. A prepared road can still flood and close.

The **budget** is the sum of the lengths of the distinct prepared roads. If two delivery routes share a 200 m road, the plan pays for those 200 m once. If a truck drives on that road, the 200 m counts towards its individual **trip distance**. Preparing a good network and calculating the shortest trip through that network are two different jobs.

**The implementation in one line**  
Saved street map → normal routes → simulated tube growth → backup-road selection → unseen flood tests → interactive map.

## 2. What we selected and why

| Choice | What we selected | Reason |
| --- | --- | --- |
| First test network | Sioux Falls benchmark, 24 nodes and 38 links | A small, fixed network made it practical to check the original JavaScript pilot against the Python implementation before moving to real streets. |
| Real street maps | Velachery around Vijayanagar in Chennai, followed by Jayanagar 4th Block in Bengaluru | Velachery was the first real-street study. Jayanagar added a second street layout under the same rules and was chosen before its results were scored. |
| Map source | Saved OpenStreetMap extracts | The extracts give real road shapes and access tags. Saving the inputs lets us repeat exactly the same study even if OpenStreetMap changes. |
| Study boundary | 2 × 2 km inner square for facilities and flood centres, with 280 m of extra routing space on each side | A shortcut or detour near the edge may briefly leave the inner square. The extra space lets some of those routes remain in the model. |
| Road eligibility | Public-access, two-way drivable street classes in the largest connected group of eligible roads | The model can use an eligible road in either direction. Filtering out roads such as service roads, tagged access restrictions, and one-way streets keeps that assumption consistent. Using the largest connected group gives the facility placement a common road network. |
| Facilities | One hypothetical supply depot and eight hypothetical shelters, all at connected street junctions | A fixed placement rule spreads the shelters around the area and gives both cities comparable setups before any floods are generated. |
| Road-length caps | Approximately 1.25×, 1.50× and 1.75× the normal-route network's length, rounded to the nearest 10 m | Scaling by each map's normal-route length gives comparable levels of extra road allowance even though the maps differ in size. Three caps show how the method behaves with different amounts of extra road. |
| Simulated events | Circles with radii 90, 150 or 210 m, centred inside the study area | A circle can close several nearby streets at once, so the model can test whether a backup close to the main route floods alongside it. Three sizes vary the extent of the closure using one repeatable rule. |

The settings define this controlled experiment. The study does not establish a universally best circle size, bypass limit, budget, or wet-growth share.

### How the map and facilities become code

1. The map loader reads saved OSM data. A **graph** is a set of points called **nodes** and connections called **edges**. Here a node is a street junction or endpoint, and an edge is a two-way road link with two endpoint IDs and a length. An ID is the number the program uses to refer to a specific item. Streets connect when they share an eligible OSM node.
2. It keeps the connected group with the most original nodes. Before simplifying it, the code considers junctions inside the core with at least three incident road segments. It picks the one closest to the study centre as the depot.
3. Each new shelter is the unused eligible junction whose **road distance to its nearest already placed facility** is greatest. The facilities at the first step consist of the depot alone. After each selection, the new shelter counts as another facility for the next step. This spreads shelters according to the actual street network. Ties use the original node ID for a reproducible choice.
4. The loader merges chains of points that each have just two connecting segments into single road links. It keeps the original bent road shape as a **polyline**, or a series of connected line segments. Routing works with fewer nodes, while the map and flood calculation still see where the road bends. Length is measured along that shape and rounded to metres.

| Locality | Model nodes | Road links | Eligible street length | Common base | Total road caps |
| --- | ---: | ---: | ---: | ---: | --- |
| Velachery | 522 | 616 | 43,122 m | 7,001 m | 8,750 / 10,500 / 12,250 m |
| Jayanagar | 453 | 600 | 51,761 m | 7,471 m | 9,340 / 11,210 / 13,070 m |

The Velachery snapshot was retrieved on 3 December 2026. The Jayanagar snapshot was retrieved on 4 December 2026 through Overpass, which can query selected features from OpenStreetMap. The original request exceeded the main map API's node limit, so the query kept highway ways and their referenced points in the same study box. [Velachery provenance](district/provenance.json) · [Jayanagar provenance](experiments/flood-splits-v1/maps/jayanagar/provenance.json) · [Experimental plan](EXPERIMENT_PLAN.md)

### How a circle closes roads

The program converts latitude and longitude to local metre coordinates. For every line segment in a road's polyline, it calculates the distance from the circle centre to the closest point on the segment. If any segment touches or enters the circle, the whole modelled road link is closed for that event. The sorted set of closed road IDs is the event's **closure mask**. The generator rejects empty masks and exact duplicates. Different masks can still share some closed roads. [Map preparation](district/prepare.py) · [Geometry and bypass search](district/study.py) · [Study inputs](experiments/study_inputs.py)

## 3. How the program finds the normal routes

Every planner starts with the same **base**, the set of roads used by the eight shortest depot-to-shelter routes when all eligible roads are open. The implementation runs **Dijkstra's algorithm** from the depot. Dijkstra repeatedly visits the junction with the smallest known distance from the depot and checks whether going through it improves the distance to each neighbour. It can finalise those distances because road lengths are positive. It remembers the preceding road for each reached junction, so it can walk backwards from a shelter to recover its route.

The program merges those eight routes and includes each road just once. It keeps the base throughout planning, so all shelters remain reachable in dry conditions and every method starts from the same road cost. Every comparison allows the same total budget for that map. The numbers in the table are caps, so a plan can finish slightly below them if no suitable bypass fits. [Network and routing code](engine/benchmark.py)

## 4. How the virtual slime mould grows

**Biomimetics** means taking an idea from biology and translating it into an engineering method. The inspiration is the way *Physarum polycephalum* maintains tubes that carry flow and withdraws from less useful connections. In the software, a road link plays the role of a tube. Food, pressure and strength are simulated numbers. No biological material is used.

### One growth round

1. **Pick a destination.** One of the eight shelters is selected using a seeded random-number generator. A **seed** is a starting number that lets the program repeat the same sequence. Seeds 51–55 give five repeatable growth runs. A separate random sequence chooses weather so the corresponding dry and wet runs can use the same sequence of shelter choices.
2. **Choose open roads.** In the final planner, the chance of drawing a practice flood is 75% each round. When one is drawn, it is sampled from the split's 96 practice floods and its roads are removed from that round's flow calculation. The other rounds use the dry map. If the chosen shelter cannot be reached on the full open network, the program skips that round's update. The 75% setting refers to the probability of requesting a flood round.
3. **Send one unit of virtual flow.** The depot supplies one unit and the chosen shelter absorbs it. At intermediate junctions, the amount entering equals the amount leaving. This is **flow conservation**. The program solves for a pressure number at each junction. The flow on a road is its conductance multiplied by the pressure difference between the endpoints. **Conductance** here is strength divided by road length, so a stronger or shorter road carries more flow for the same pressure difference. The flow can split among multiple routes.
4. **Give alternatives a chance.** The 2012-style junction rule checks the busiest intermediate junction. If it carries more than half of the unit and an alternate share exists, the code reduces the reinforcement attributable to flow through that junction and boosts the reinforcement attributable to flow around it. It leaves the signal alone when the threshold is unmet or virtually all flow goes through the junction.
5. **Update the strengths.** Each road starts at 1. Its strength moves a small step towards a target based on the adjusted flow. Stronger flow gives a higher target. Idle roads lose strength towards a floor of 0.001. The updated strengths affect later rounds, which is a **feedback loop**.

The program repeats this 10,000 times. The result is one numerical strength per road. The growth result for a given split and seed can be reused at all three budgets because the growth phase does not need a budget. Strong roads are suggestions for where to look for backups. Backup selection turns those suggestions into a road list.

### What Python solves

If a road connects nodes `u` and `v`, its signed flow is `(strength / length) × (pressure[u] − pressure[v])`. A negative sign means flow in the other direction. The solver pins the depot pressure to zero as a reference so that the remaining pressures have a definite solution. The equations are **sparse**, meaning that most junctions link to only a few others and most entries in the equation table are zero. SciPy, a Python library for scientific computing, solves this system. NumPy handles arrays of road lengths, strengths and flows. The engine checks flow balance, and the wet-growth code checks that closed roads carry zero flow.

For an adjusted flow signal `q`, the strength target is `2 × q^1.4 / (1 + q^1.4)`. The program moves 1% of the way from the old strength to the target each update, subject to the floor. This comes from the project's adaptation of the flow-and-tube model. The project uses this mathematical simulation and graph search. [Engine](engine/benchmark.py) · [Wet growth implementation](experiments/flood_grow_prune.py) · [Paper and source references](paper/main.tex)

## 5. How we select the backup roads

A **bypass** is a complete path of unused roads that starts at one junction already on the plan and reconnects at another. The locality search offers one shortest eligible bypass per pair of endpoints, up to **500 m** and within the remaining working allowance. It stops a search branch when it rejoins the plan. The limit controls which paths are considered and keeps the small additions comparable. As a bypass is added, junctions inside it join the plan and become possible attachment points for later bypasses.

The **strength of a bypass** is the length-weighted average of its road strengths. Multiply each road's strength by its length, add the products, and divide by the bypass's total length. For example, a 100 m link at 0.6 and a 200 m link at 0.3 produce a 300 m bypass with score `(100×0.6 + 200×0.3) / 300 = 0.4`. The longer link has more influence.

**Practice gain** is the number of additional reachable shelter-and-flood cases after adding a bypass. Similarly, **practice loss** is the number lost after removing it. A shelter counts once per flood. The candidate scorer can calculate a gain by checking which groups of open prepared roads the fully open bypass connects. A bypass joining the depot's group to a separate group containing two shelters restores two deliveries for that flood. The code checks this shortcut against direct reachability. [Bypass search](district/study.py) · [Practice scoring](experiments/study_plans.py)

### Why we chose overgrow-and-prune

The small Sioux Falls pilot gave a promising result at the largest budget. The early real-map experiments were mixed. We examined the choices on **practice floods** to understand the failures and found two kinds of bypass that appear equally unhelpful at the moment they are selected.

- A first piece of an outer detour may add no delivery by itself. A later bypass can attach to one of its junctions and complete the useful corridor. One Jayanagar example used three pieces totalling 1,246 m and restored 58 practice deliveries. A strict preference for immediate gain can postpone the first piece. Strength-only selection can start a corridor and hit the budget before its finishing piece fits.
- A short inner loop near the normal route may add no delivery even in the finished plan because the same flood hits both roads. Those loops can consume money-equivalent road allowance that could go to more useful backups.

We chose to give the selection enough temporary room to assemble several pieces, then use practice delivery checks on the assembled network to decide what to keep. We also raised the practice-flood probability from 40% to 75% to give the simulated growth more chances to see relevant closures while still including dry rounds. The project’s component comparisons found that the selection change explained most of the improvement in these experiments. They support the combined planner and give the strongest evidence for overgrowing and checking roads during pruning. [Practice diagnosis and component comparisons](PROJECT_HANDOVER.md)

### The final selection procedure

| Stage | Exact decision |
| --- | --- |
| **Normal routes** | Start from the common base. Its roads are kept throughout. |
| **Overgrow** | Temporarily allow up to the real cap plus 1,800 m. Repeatedly add the feasible bypass with the highest length-weighted strength, favouring the shorter one on equal strength. Stop when no bypass fits or the allowance is exhausted. |
| **Prune** | Try removing whole added bypasses, starting with weaker ones. Remove one when all remaining prepared roads stay connected to the depot in dry conditions and the removal loses zero practice deliveries. Recheck the plan after each removal. |
| **Trim** | If still above the real cap, choose a removable bypass with the smallest practice delivery loss per metre freed. Only removals that keep dry connectivity are eligible. Repeat the zero-loss check after each trim, because another bypass may now have become unnecessary. |
| **Refill** | Use any spare road allowance for complete bypasses that fit. First favour any positive practice gain, then higher strength, then shorter length. Recompute gains on the new plan after each addition. |

This is a **heuristic**, a rule that guides the search towards good solutions. Dijkstra finds the exact shortest path within the open roads it is given. The overall planner searches a limited set of bypasses in stages, so its final road selection has no guarantee of being the best possible subset of all roads.

**Worked demo example.** In Jayanagar at the 11,210 m cap, split 1 and seed 51, the program starts with 7,471 m of normal routes. It adds 22 bypasses to reach 12,987 m, prunes nine totalling 1,577 m with zero practice delivery loss, trims a 346 m bypass, and refills with 137 m. The final plan prepares 11,201 m, leaving 9 m unused. [Planner implementation](experiments/flood_grow_prune.py) · [Saved demo data](final/data.json)

## 6. What the comparison planners do

A **baseline** is a reference method that helps answer whether our added ideas improve the result. The display uses the following five planners. They share the same map, facilities, base, caps, closure inputs and bypass search rule. The feasible options can change after their road lists diverge.

| Demo name | Code name | How it chooses roads | Why include it |
| --- | --- | --- | --- |
| 2012 slime mould method | `dry` | Dry growth with the junction rule, then picks by bypass strength under the cap. | Main comparison to the earlier method as adapted to fixed streets. |
| Flood-aware v1 | `flood` | 40% chance of floods in growth, with the earlier strength-based selection. | Checks the first version of flood practice during growth. |
| Flood-aware v2 | `flood-revised` | Uses v1 strengths and prioritises a bypass that helps immediately on practice floods. Within that group it ranks by strength and then shortness. | Tests whether changing the order of selections fixes the early weaknesses. |
| Conventional greedy | `conventional` | Adds the bypass that restores the most practice deliveries per metre. A **greedy** rule takes the best immediate option. | Provides a practical comparison that uses the delivery objective directly. |
| Ours | `flood-gp` | 75% chance of floods in growth and the overgrow, prune, trim and refill procedure. | Final implemented planner, designed to complete useful corridors before judging removals. |

## 7. How we test the fixed plans

Each city has **three splits**, meaning three separate groups of flood scenarios. For each split, the final study uses 96 practice floods for design, 96 locked final floods for testing, and another 96 fresh-test floods generated after the planners were fixed. That gives 288 fresh-test floods per city, or 576 across both. The earlier investigation also used separate comparison and validation panels. A plan's growth and road selection use its practice panel. Both test panels leave the selected road list fixed.

For each shelter in each test flood, we look for a route on **the prepared roads that remain open** and repeat the calculation on **all eligible roads that remain open**. A test can end in three ways.

| What the test finds | Outcome |
| --- | --- |
| An open prepared route exists | Delivered in the simulation. |
| No open prepared route exists, but an open route on the eligible map does | An avoidable miss. |
| No open route exists even on the eligible map | Unattainable under the model. |

The **attainable-delivery rate** is deliveries made divided by attainable delivery cases. Suppose 100 shelter-and-flood cases are attempted, 80 have a route on the full eligible map, and the plan reaches 72. The reported rate is `72 / 80 = 90%` and there are eight avoidable misses. It is a reachability score inside the model. The evaluator also records shortest surviving trip distance, which can increase when a detour keeps a delivery possible.

Rates in the results view are the average of per-run rates. For each city and cap, the grouped comparison covers five seeds across three splits. One **paired comparison** matches planners on the same split, seed and cap and counts which delivers to more shelters over the same test panel. The conventional planner has one design per split and cap, so the same conventional plan is used in each of the five seed pairings. There are 45 paired comparisons per city, and the runs share floods within a split.

### Results you can explain

- Against the 2012 method, the final planner recorded **71 wins, 6 ties and 13 losses** across 90 paired comparisons on fresh-test floods. It recorded **65 wins, 4 ties and 21 losses** on the locked final floods.
- At the 11,210 m Jayanagar cap, the fresh-test rate went from **96.5% to 98.2%**. That is about **1.7 percentage points** more attainable deliveries, with avoidable misses falling from about **3.5% to 1.8%** of attainable cases.
- Across all five displayed planners, ours leads **four of six** city-and-budget settings on fresh-test floods. Greedy leads at Jayanagar's 9,340 m cap, **93.5% vs 92.1%**, and the 2012 method leads at 13,070 m, **99.1% vs 98.7%**.
- Against the **2012 method alone**, ours leads **five of six** fresh-test settings. The paper's headline uses five of six for the all-planner comparison, but its table and the demo data show four of six. Use the table and demo figures if asked.

[Velachery results](experiments/velachery-grow-prune-v1/REPORT.md) · [Jayanagar results](experiments/jayanagar-grow-prune-v1/REPORT.md) · [Demo data and aggregates](final/data.json) · [Python evaluator](experiments/study_results.py)

## 8. What runs in the browser

The main computation runs in Python ahead of the demo. The exporter reads the saved plans and test outcomes, replays recorded growth and selection for the map examples, verifies that they agree with the stored results, and writes `final/data.json`. JSON is a text format for structured data. The Node build script bundles the data, page markup, styling and JavaScript into one offline HTML file.

On the page, **Grow** shows saved snapshots of road strengths and the practice floods active in those rounds. **Overgrow, then prune** replays recorded additions and removals. **Flood test** compares the same unseen event on two selected plans and uses JavaScript to find the remaining shortest routes on demand. The truck animation illustrates the route outcome. **Results** shows aggregate test scores across all five seeds and three splits. The map replays and individual flood picker use split 1 and seed 51.

The Python scorer can cross-check distances with a separate NetworkX shortest-path implementation. The shipped demo also has a Node verifier that re-runs the page's route calculation and checks it against the saved outcomes. From the project folder, with Node available, run this read-only check.

```powershell
node final/verify.cjs
```

It checks 23,040 displayed plan outcomes, calculated as two cities × 96 clickable floods × eight shelters × three caps × five planners. It checks route continuity, open and prepared roads, endpoints and distances for reachable cases. This verifies the route calculation and demo output. The project remains a prototype with hypothetical sites, synthetic flood footprints, two local street maps, and reachability as its delivery model. Real deployment would need actual hazard, road-access and operating information. [Exporter](experiments/export_final_demo.py) · [Build script](final/build.cjs) · [Browser code](final/src/app.js) · [Verifier](final/verify.cjs) · [Demo instructions](final/README.md)
