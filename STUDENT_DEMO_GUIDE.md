# Keeping Flood Shelters Supplied — student demo and viva guide

## The answer to “What did you build?”

> We built a program that picks backup roads to help a supply depot reach eight shelters during a flood. We give the program a real street map, pretend shelter locations and a limit on how much road it can prepare. A virtual slime mould makes promising roads stronger. The program then tries extra detours, removes ones that do not help in practice floods, and fits the remaining roads within the limit. In our demo you can apply a new flood to two plans and watch which shelters each can reach.

**Biomimetics** means borrowing an idea from a living thing to solve an engineering problem. The idea here comes from slime mould growing a network of tubes, strengthening useful connections and withdrawing from some of the others. The practical output is a road plan and a tool for testing it on the map. The paper records how we built and evaluated it.

## How it works in five steps

1. **Make a map the computer can use.** Represent the street map as junctions connected by roads. The computer calls this a **graph**. Each road has a length. We kept eligible two-way roads and chose a hypothetical depot near the centre and eight shelters spread across the map.
2. **Save the normal routes.** Find the shortest dry route to each shelter and keep all the roads these routes use. This is the **base plan**. A road shared by several routes counts once towards the budget.
3. **Give every road a strength number.** Each round picks a shelter and sends pretend flow from the depot to it. A practice flood closes roads in roughly three out of four rounds. The flow can split across open paths, and roads carrying more useful flow tend to get higher strength. After 10,000 rounds, the strengths help us decide which detours to try.
4. **Try more backups than the final budget allows, then cut back.** The program adds complete detour pieces by strength. It temporarily gives itself up to 1,800 m of extra room so multiple pieces can link up. It removes a piece if the remaining roads stay connected when dry and no practice deliveries are lost. If it is still over budget, it removes pieces that cost the fewest practice deliveries per metre freed. It then tries to fill any remaining allowance with useful backups that fit.
5. **Test the finished plan on unseen floods.** The simulated truck can drive only on prepared roads that stay open. We also check all open eligible streets to see whether a delivery would have been possible. This tells us whether the plan missed an opportunity or the flood made the shelter unreachable in the model.

### Why can two pieces matter?

Imagine two backup pieces that go around a flooded area. The first piece gets you partway around it and offers a new junction to connect to. On its own it might get no truck to a shelter. A second piece connects to that new junction and completes the route. The computer needs room to try both pieces before it can judge what the whole detour saves. A little loop right beside the main road is different. If the same flood closes the loop and the main road, the loop may still be useless after all the other detours are added.

## Show the implementation in about three minutes

Double-click [Flood Shelters Final Demo.html](final/Flood%20Shelters%20Final%20Demo.html). The page contains the map and results and can be opened offline.

| What to do | What to say while doing it |
| --- | --- |
| Choose **Jayanagar** and press **Play** in **Grow**. | “These are real street shapes. The blue circle is a practice flood. The programme sends virtual flow to one shelter per round and the lines show road strengths. When the circle closes a road, that road carries no flow.” |
| Go to **Overgrow, then prune**, choose **11,210 m**, and use **Next step**. | “The normal routes use 7,471 metres. Here the program first grows to 12,987 metres so pieces can connect. Then it removes nine pieces with no loss of practice deliveries, trims one more and refills a gap. The finished plan is 11,201 metres, which fits.” |
| Switch to **Velachery**. In **Flood test** choose **10,500 m**, compare with the **2012 slime mould method**, and choose **Ours delivers more**. Use the arrows until the label says **Unseen flood 34 of 96**, then click **Shelter C**. | “The same flood closes 57 road links on both maps. The old plan loses access to C. Our prepared roads contain a 1,795 m detour. The shortest route on all open eligible streets would be 1,754 m, which tells us C was still reachable.” |
| Open **Results** and choose **Unseen fresh-test floods**. Open **Show as a table** if needed. | “That was one example. Across 90 paired comparisons with the 2012 method, our plan wins 71, ties 6, and loses 13. At some budgets a rival is better, which the table shows.” |

The animation uses one saved run. The Results section combines the full set of seeds and splits. If the evaluator wants to see a counterexample, choose **All floods** or the opponent-delivers-more filter when it has cases. [Demo controls](final/README.md) · [Saved outcomes](final/data.json)

## Questions a non-CS evaluator might ask

**1. Where does biology appear in the demo?**  
Tube growth inspires the road-strength update. The make-extra-connections-then-withdraw behaviour inspires the planner's two main selection steps. The changing line thickness in **Grow** and the disappearing backups in **Prune** show those ideas.

**2. Did you use a real slime mould?**  
We used a computer simulation inspired by *Physarum polycephalum*. The road links represent tubes, and equations simulate flow and reinforcement.

**3. Are these actual shelters and actual floods?**  
The street geometry comes from OpenStreetMap. The depot and shelters are hypothetical locations selected by a fixed rule. The circles are simulated local road closures.

**4. Why did you choose these locations?**  
Velachery was our first real-street study. Jayanagar gave us another locality with a different street layout under the same rules. Within each map, the depot is near the centre and the shelters are spread out by road distance.

**5. What does it mean to prepare a road?**  
We include it in the set of roads a relief team would inspect and plan to use in advance. A prepared road can still close when it floods. The project models the team's planning allowance as metres of road.

**6. Why does a backup next to the main road sometimes fail?**  
A local flood can cover both streets at once. A detour that goes around the affected area may stay open even if it takes the truck farther.

**7. Are you predicting where a flood will happen?**  
We simulate what happens if a particular area closes roads. Actual flood forecasting would require information such as rainfall, elevation and drainage.

**8. What if every road into a shelter closes?**  
We check all open eligible streets. If none can reach the shelter, the case is impossible under that simulated flood. If an open street route exists but our prepared roads cannot reach it, we count an avoidable miss.

**9. Does the truck animation mean your project knows how long delivery takes?**  
It illustrates the shortest surviving path by road length. The study measures reachability and distance. The animation's speed represents playback. Operating time would depend on conditions such as traffic, the vehicle and how supplies are handled.

**10. Could a relief agency use this today?**  
It can demonstrate planning choices and compare them under controlled closures. For operational use we would need real flood extents, official facilities and verified information about which roads relief vehicles can use.

## Questions about the implementation

**11. What did your team implement, and what came from previous work?**  
Earlier research supplied the slime-mould flow and reinforcement model and the junction rule that boosts alternatives around a busy junction. We adapted those ideas to fixed streets, added practice flood closures during growth, and implemented overgrow-and-prune road selection, held-out testing and the interactive viewer. A **held-out** flood is saved for testing and kept out of planning.

**12. How did you choose where to place the shelters?**  
The program chooses the eligible interior junction nearest the study centre as depot. It then picks the unused junction that is farthest by road from its nearest already selected facility. Repeating this eight times gives spread-out positions. Placement happens before flood generation.

**13. What is Dijkstra's algorithm doing here?**  
It finds shortest routes by adding up road lengths. It starts at the depot, considers the closest junction it has found so far, and checks whether continuing through it gives a shorter way to its neighbours. We use it for normal routes and to check the shortest route through the roads that remain available after a flood.

**14. Why use a slime mould if Dijkstra can already find a route?**  
Dijkstra finds the shortest trip through a given collection of roads. Our planner has to choose which collection of roads to prepare before it knows the test flood. The slime-mould strengths suggest promising detours, and practice delivery checks decide which roads can be removed.

**15. How does the computer simulate flow?**  
It sends one unit from the depot to one shelter and finds pressure values that balance the flow entering and leaving each intermediate junction. Roads with more strength or less length let more flow pass for the same pressure difference. Flow can split between routes. The next round starts with the updated strengths.

**16. What does “75% wet growth” mean? Why that value?**  
Each growth round has a 75% chance of sampling a practice closure. The rest use open roads. We moved up from 40% to give the growth more exposure to disrupted networks while keeping ordinary routes in the simulation. A round skips the update if its selected shelter is unreachable on the full open network. The strongest improvement we saw came from overgrow-and-prune. The experiment gives no basis for calling 75% the best possible value.

**17. Why 500 m for a bypass and 1,800 m for overgrowth?**  
Each search proposes one shortest unused-road bypass per pair of plan junctions, subject to the 500 m limit. Longer detours often need several such pieces. The extra 1,800 m lets the program put several pieces together before cutting back. These are settings for this implementation. Their effectiveness can depend on the size and layout of the street network.

**18. What makes a bypass safe to prune?**  
The program temporarily removes the whole piece and tests the remaining plan. It checks that the remaining roads still connect to the depot when dry and that every practice delivery already possible on the plan stays possible. This is checked again after each removal because the other pieces may depend on it.

**19. Can trimming undo a useful detour?**  
Yes. If we are still above the cap after zero-loss pruning, some useful roads may have to go. The program removes an eligible piece with the smallest practice delivery loss per metre freed and checks again for newly unnecessary pieces.

**20. What is “greedy” and how is it different from ours?**  
A greedy planner looks for the best move available right now. Ours compares with a conventional greedy planner that chooses the bypass recovering the most immediate practice deliveries per metre added. That works well in some settings, especially the smallest Jayanagar budget. It can overlook the first piece of a detour whose benefit appears only after several additions.

**21. Is this machine learning or a neural network?**  
It is a biomimetic simulation and a graph algorithm. The strengths adapt to virtual flow under practice conditions using a fixed mathematical rule. “Learning” in this demo means that update process.

**22. What runs live when I click the demo?**  
Python has already done the growth, road selection and batch flood tests. The browser plays back saved growth and selection, then calculates routes for the selected test flood from the stored road lists and closures. The page displays recorded aggregates for the whole experiment.

**23. Is the final plan guaranteed to be the best possible one?**  
The route finder gives the shortest path for the road set it receives. The selection process is a **heuristic**, meaning it builds a practical solution using bounded search and ranking rules. It does not prove that its chosen road set is the best possible use of the entire budget.

## Questions about the results

**24. How do you know the program works on a flood it has never practised?**  
We fix the road lists using practice floods and test them on separate closure sets. We use an earlier locked final test and a newer fresh-test set generated after the planners were fixed. The fresh-test set has 576 distinct scenarios in total across the two maps.

**25. What does the percentage on the screen measure?**  
It measures the fraction of possible deliveries our plan makes. If the whole open street map can reach 80 cases and our prepared roads can reach 72, we score 72 out of 80, or 90%. Each case is one shelter in one flood. Eight of the 80 cases are avoidable misses.

**26. Did your planner always win?**  
It leads four of the six city-and-budget settings on fresh-test floods across the five displayed methods. Compare just with the 2012 method and it leads in five of six. In Jayanagar, the greedy method leads at the smallest budget, and the 2012 method leads at the largest. The 71 wins, 6 ties and 13 losses refer to 90 matched comparisons against the 2012 method across budgets, seeds and splits.

**27. What is a seed or a split, and why do you use several?**  
A seed is a starting number for repeatable random choices during growth. Changing it gives a different order of demands and weather. A split gives us another group of practice and test floods. Using several of each lets us see whether results hold up beyond one selected run.

**28. How did you check for coding mistakes?**  
On the small Sioux Falls pilot, the JavaScript and Python implementations agreed on the selected roads and outcomes. The study also checks route distances with a separate implementation. The final demo verifier rechecks 23,040 outcomes and checks that displayed successful routes use only open, prepared roads and have the recorded distance.

**29. Which part of your implementation matters most?**  
Our strongest implementation finding is that it helps to assemble longer backup corridors before judging their pieces, then test removals against practice floods. The component tests give more credit to overgrow-and-prune than to increasing the frequency of practice floods during growth.

**30. What does the paper contribute to the project?**  
It documents the biological reference, algorithm, settings and results so someone else can follow the evidence. In an implementation evaluation, show the planner's generated roads, its choices as it prunes, and its behaviour when a new flood closes streets.

For the exact road rules, flow equations, case counts and source files, see the [implementation guide](IMPLEMENTATION_GUIDE.md).
