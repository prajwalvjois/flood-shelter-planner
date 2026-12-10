# Keeping Flood Shelters Supplied

## Results in brief

- **Velachery.** Original flood-aware versus conventional had **17/5/23 wins/ties/losses** on the first comparison. On the final floods, revised flood-aware had **29/10/6** against its original, **27/14/4** against conventional and **18/16/11** against revised dry. The common base used 7,001 m.
- **Jayanagar.** Original flood-aware versus conventional had **24/0/21 wins/ties/losses** on the first comparison. On the final floods, revised flood-aware had **20/2/23** against its original, **20/9/16** against conventional and **12/22/11** against revised dry. The common base used 7,471 m.

From the smallest to the largest cap, the ranking change averaged +12.8, +2.5 and +0.3 deliveries per panel in Velachery, and +6.3, -3.5 and -6.9 in Jayanagar. The clearest gain was at the smallest cap in each city. At the two larger caps in Jayanagar the original flood-aware ranking delivered more on average.

The saved Velachery test had 686 attainable deliveries out of 768 attempts. Original flood-aware lost all 15 comparisons to conventional. Against dry it won 2, tied 0 and lost 13. The shared 7,001 m base delivered 562 times.

A win means more deliveries on the same test floods. The five seeds share each panel and use the same conventional plan for a given cap. The counts describe these synthetic floods and hypothetical delivery sites.

## The two maps

| Map | Junctions | Roads | Base (m) | Caps (m) | Initial feasible bypasses |
|---|---:|---:|---:|---|---:|
| Velachery | 522 | 616 | 7,001 | 8,750, 10,500, 12,250 | 100 |
| Jayanagar | 453 | 600 | 7,471 | 9,340, 11,210, 13,070 | 155 |

Each map uses a 2 × 2 km core with a 280 m routing buffer, one depot and eight shelters. The model retains eligible two-way streets in the largest component. The road caps use 125%, 150% and 175% of the shared base, rounded to 10 m.

Jayanagar 4th Block was fixed at 77.5840° E, 12.9290° N before scoring. The main API hit its node limit. The dated Overpass extract kept highway ways and their referenced nodes using the planned query bounds, as of 2026-12-03T18:00:00Z. The raw extract and provenance preserve the query, time and checksum. Map data © OpenStreetMap contributors. [ODbL licence](https://www.openstreetmap.org/copyright)

## First comparison with the original planners

Each test panel has 768 shelter attempts. An attainable miss is a delivery the full eligible network could make under the same closure. Prepared metres count every selected road once, including the base. Trip metres measure one delivery.

| City and split | Attainable / attempts | Impossible | Base delivered | Base missed | Access added by buffer | Shorter trips with buffer |
|---|---:|---:|---:|---:|---:|---:|
| Jayanagar 1 | 705 / 768 | 63 | 605 | 100 | 30 | 4 |
| Jayanagar 2 | 689 / 768 | 79 | 599 | 90 | 35 | 3 |
| Jayanagar 3 | 690 / 768 | 78 | 605 | 85 | 38 | 1 |
| Velachery 1 | 704 / 768 | 64 | 554 | 150 | 61 | 66 |
| Velachery 2 | 668 / 768 | 100 | 514 | 154 | 62 | 67 |
| Velachery 3 | 703 / 768 | 65 | 595 | 108 | 40 | 69 |

### Velachery original planners

Cells give mean delivery differences over the five matched seeds.

| Comparison | Cap (m) | Split 1 | Split 2 | Split 3 | Mean deliveries | W/T/L |
|---|---:|---:|---:|---:|---:|---:|
| Flood-aware vs Conventional | 8,750 | -18.0 | -5.4 | -9.6 | -11.0 | 0/0/15 |
| Flood-aware vs Conventional | 10,500 | -11.8 | +6.4 | +0.2 | -1.7 | 9/0/6 |
| Flood-aware vs Conventional | 12,250 | -0.2 | +18.0 | +0.4 | +6.1 | 8/5/2 |
| Flood-aware vs Dry | 8,750 | +0.0 | +3.6 | -11.6 | -2.7 | 3/5/7 |
| Flood-aware vs Dry | 10,500 | +3.0 | +7.4 | -0.8 | +3.2 | 10/4/1 |
| Flood-aware vs Dry | 12,250 | +7.8 | +10.0 | -1.8 | +5.3 | 11/0/4 |
| Dry vs Conventional | 8,750 | -18.0 | -9.0 | +2.0 | -8.3 | 5/0/10 |
| Dry vs Conventional | 10,500 | -14.8 | -1.0 | +1.0 | -4.9 | 5/0/10 |
| Dry vs Conventional | 12,250 | -8.0 | +8.0 | +2.2 | +0.7 | 8/1/6 |

| Split | Cap (m) | Planner | Deliveries | Attainable misses | Prepared metres |
|---:|---:|---|---:|---:|---:|
| 1 | 8,750 | Conventional | 642 | 62 | 8,750 |
| 1 | 8,750 | Dry | 624 | 80 | 8,675 |
| 1 | 8,750 | Flood-aware | 624 | 80 | 8,675 |
| 1 | 10,500 | Conventional | 667 | 37 | 10,430 |
| 1 | 10,500 | Dry | 652.2 | 51.8 | 10,440–10,482 |
| 1 | 10,500 | Flood-aware | 655.2 | 48.8 | 10,434–10,481 |
| 1 | 12,250 | Conventional | 668 | 36 | 12,184 |
| 1 | 12,250 | Dry | 660 | 44 | 12,179–12,242 |
| 1 | 12,250 | Flood-aware | 667.8 | 36.2 | 12,204–12,247 |
| 2 | 8,750 | Conventional | 581 | 87 | 8,669 |
| 2 | 8,750 | Dry | 572 | 96 | 8,675 |
| 2 | 8,750 | Flood-aware | 575.6 | 92.4 | 8,676–8,744 |
| 2 | 10,500 | Conventional | 598 | 70 | 10,461 |
| 2 | 10,500 | Dry | 597 | 71 | 10,440–10,482 |
| 2 | 10,500 | Flood-aware | 604.4 | 63.6 | 10,417–10,476 |
| 2 | 12,250 | Conventional | 601 | 67 | 12,121 |
| 2 | 12,250 | Dry | 609 | 59 | 12,179–12,242 |
| 2 | 12,250 | Flood-aware | 619 | 49 | 12,222–12,246 |
| 3 | 8,750 | Conventional | 657 | 46 | 8,705 |
| 3 | 8,750 | Dry | 659 | 44 | 8,675 |
| 3 | 8,750 | Flood-aware | 647.4 | 55.6 | 8,675–8,720 |
| 3 | 10,500 | Conventional | 669 | 34 | 10,465 |
| 3 | 10,500 | Dry | 670 | 33 | 10,440–10,482 |
| 3 | 10,500 | Flood-aware | 669.2 | 33.8 | 10,420–10,486 |
| 3 | 12,250 | Conventional | 671 | 32 | 12,243 |
| 3 | 12,250 | Dry | 673.2 | 29.8 | 12,179–12,242 |
| 3 | 12,250 | Flood-aware | 671.4 | 31.6 | 12,196–12,244 |

### Jayanagar original planners

Cells give mean delivery differences over the five matched seeds.

| Comparison | Cap (m) | Split 1 | Split 2 | Split 3 | Mean deliveries | W/T/L |
|---|---:|---:|---:|---:|---:|---:|
| Flood-aware vs Conventional | 9,340 | -28.0 | -27.6 | -26.6 | -27.4 | 0/0/15 |
| Flood-aware vs Conventional | 11,210 | +13.4 | +9.4 | +6.2 | +9.7 | 9/0/6 |
| Flood-aware vs Conventional | 13,070 | +34.0 | +43.0 | +34.0 | +37.0 | 15/0/0 |
| Flood-aware vs Dry | 9,340 | -11.4 | -13.8 | -10.6 | -11.9 | 0/6/9 |
| Flood-aware vs Dry | 11,210 | -1.0 | -14.0 | -15.4 | -10.1 | 3/3/9 |
| Flood-aware vs Dry | 13,070 | -1.0 | +0.0 | -1.2 | -0.7 | 0/5/10 |
| Dry vs Conventional | 9,340 | -16.6 | -13.8 | -16.0 | -15.5 | 0/0/15 |
| Dry vs Conventional | 11,210 | +14.4 | +23.4 | +21.6 | +19.8 | 13/0/2 |
| Dry vs Conventional | 13,070 | +35.0 | +43.0 | +35.2 | +37.7 | 15/0/0 |

| Split | Cap (m) | Planner | Deliveries | Attainable misses | Prepared metres |
|---:|---:|---|---:|---:|---:|
| 1 | 9,340 | Conventional | 658 | 47 | 9,339 |
| 1 | 9,340 | Dry | 641.4 | 63.6 | 9,302–9,331 |
| 1 | 9,340 | Flood-aware | 630 | 75 | 9,331 |
| 1 | 11,210 | Conventional | 663 | 42 | 11,126 |
| 1 | 11,210 | Dry | 677.4 | 27.6 | 11,161–11,208 |
| 1 | 11,210 | Flood-aware | 676.4 | 28.6 | 11,161–11,180 |
| 1 | 13,070 | Conventional | 664 | 41 | 12,926 |
| 1 | 13,070 | Dry | 699 | 6 | 13,020–13,068 |
| 1 | 13,070 | Flood-aware | 698 | 7 | 13,032–13,067 |
| 2 | 9,340 | Conventional | 639 | 50 | 9,292 |
| 2 | 9,340 | Dry | 625.2 | 63.8 | 9,302–9,331 |
| 2 | 9,340 | Flood-aware | 611.4 | 77.6 | 9,293–9,331 |
| 2 | 11,210 | Conventional | 643 | 46 | 11,149 |
| 2 | 11,210 | Dry | 666.4 | 22.6 | 11,161–11,208 |
| 2 | 11,210 | Flood-aware | 652.4 | 36.6 | 11,161–11,207 |
| 2 | 13,070 | Conventional | 643 | 46 | 12,969 |
| 2 | 13,070 | Dry | 686 | 3 | 13,020–13,068 |
| 2 | 13,070 | Flood-aware | 686 | 3 | 13,039–13,069 |
| 3 | 9,340 | Conventional | 645 | 45 | 9,294 |
| 3 | 9,340 | Dry | 629 | 61 | 9,302–9,331 |
| 3 | 9,340 | Flood-aware | 618.4 | 71.6 | 9,293–9,331 |
| 3 | 11,210 | Conventional | 646 | 44 | 11,117 |
| 3 | 11,210 | Dry | 667.6 | 22.4 | 11,161–11,208 |
| 3 | 11,210 | Flood-aware | 652.2 | 37.8 | 11,164–11,205 |
| 3 | 13,070 | Conventional | 647 | 43 | 13,011 |
| 3 | 13,070 | Dry | 682.2 | 7.8 | 13,020–13,068 |
| 3 | 13,070 | Flood-aware | 681 | 9 | 13,039–13,069 |

## Sensitivity to practice and test floods

Across a row, the plan stays fixed while the test panel changes. Down a column, the test panel stays fixed while practice changes. Cells show mean deliveries gained or lost, with attainable-delivery percentage points in parentheses.

| City | Cap (m) | Flood-aware compared with | Practice split | Panel 1 | Panel 2 | Panel 3 |
|---|---:|---|---:|---:|---:|---:|
| Velachery | 8,750 | Conventional | 1 | -18.0 (-2.56) | -20.0 (-2.99) | +6.0 (+0.85) |
| Velachery | 8,750 | Conventional | 2 | -9.8 (-1.39) | -5.4 (-0.81) | -3.6 (-0.51) |
| Velachery | 8,750 | Conventional | 3 | -19.8 (-2.81) | -19.0 (-2.84) | -9.6 (-1.37) |
| Velachery | 8,750 | Dry | 1 | +0.0 (+0.00) | +0.0 (+0.00) | +0.0 (+0.00) |
| Velachery | 8,750 | Dry | 2 | +0.2 (+0.03) | +3.6 (+0.54) | -7.6 (-1.08) |
| Velachery | 8,750 | Dry | 3 | +2.2 (+0.31) | +2.0 (+0.30) | -11.6 (-1.65) |
| Velachery | 10,500 | Conventional | 1 | -11.8 (-1.68) | -8.0 (-1.20) | -1.4 (-0.20) |
| Velachery | 10,500 | Conventional | 2 | +3.4 (+0.48) | +6.4 (+0.96) | -3.0 (-0.43) |
| Velachery | 10,500 | Conventional | 3 | -10.2 (-1.45) | -8.6 (-1.29) | +0.2 (+0.03) |
| Velachery | 10,500 | Dry | 1 | +3.0 (+0.43) | +10.0 (+1.50) | -0.4 (-0.06) |
| Velachery | 10,500 | Dry | 2 | +5.2 (+0.74) | +7.4 (+1.11) | -4.0 (-0.57) |
| Velachery | 10,500 | Dry | 3 | +2.6 (+0.37) | +2.4 (+0.36) | -0.8 (-0.11) |
| Velachery | 12,250 | Conventional | 1 | -0.2 (-0.03) | -0.6 (-0.09) | -1.2 (-0.17) |
| Velachery | 12,250 | Conventional | 2 | +10.4 (+1.48) | +18.0 (+2.69) | +5.2 (+0.74) |
| Velachery | 12,250 | Conventional | 3 | -4.8 (-0.68) | -7.2 (-1.08) | +0.4 (+0.06) |
| Velachery | 12,250 | Dry | 1 | +7.8 (+1.11) | +14.4 (+2.16) | +2.6 (+0.37) |
| Velachery | 12,250 | Dry | 2 | +7.4 (+1.05) | +10.0 (+1.50) | +3.0 (+0.43) |
| Velachery | 12,250 | Dry | 3 | +3.2 (+0.45) | -1.2 (-0.18) | -1.8 (-0.26) |
| Jayanagar | 9,340 | Conventional | 1 | -28.0 (-3.97) | -28.0 (-4.06) | -21.0 (-3.04) |
| Jayanagar | 9,340 | Conventional | 2 | -31.8 (-4.51) | -27.6 (-4.01) | -21.6 (-3.13) |
| Jayanagar | 9,340 | Conventional | 3 | -29.8 (-4.23) | -33.6 (-4.88) | -26.6 (-3.86) |
| Jayanagar | 9,340 | Dry | 1 | -11.4 (-1.62) | -13.2 (-1.92) | -9.0 (-1.30) |
| Jayanagar | 9,340 | Dry | 2 | -13.2 (-1.87) | -13.8 (-2.00) | -10.6 (-1.54) |
| Jayanagar | 9,340 | Dry | 3 | -13.2 (-1.87) | -13.8 (-2.00) | -10.6 (-1.54) |
| Jayanagar | 11,210 | Conventional | 1 | +13.4 (+1.90) | +23.4 (+3.40) | +25.4 (+3.68) |
| Jayanagar | 11,210 | Conventional | 2 | +6.6 (+0.94) | +9.4 (+1.36) | +11.0 (+1.59) |
| Jayanagar | 11,210 | Conventional | 3 | +3.2 (+0.45) | +8.0 (+1.16) | +6.2 (+0.90) |
| Jayanagar | 11,210 | Dry | 1 | -1.0 (-0.14) | -3.0 (-0.44) | -1.2 (-0.17) |
| Jayanagar | 11,210 | Dry | 2 | -9.8 (-1.39) | -14.0 (-2.03) | -14.6 (-2.12) |
| Jayanagar | 11,210 | Dry | 3 | -11.2 (-1.59) | -13.4 (-1.94) | -15.4 (-2.23) |
| Jayanagar | 13,070 | Conventional | 1 | +34.0 (+4.82) | +45.0 (+6.53) | +38.0 (+5.51) |
| Jayanagar | 13,070 | Conventional | 2 | +34.0 (+4.82) | +43.0 (+6.24) | +39.0 (+5.65) |
| Jayanagar | 13,070 | Conventional | 3 | +34.0 (+4.82) | +41.0 (+5.95) | +34.0 (+4.93) |
| Jayanagar | 13,070 | Dry | 1 | -1.0 (-0.14) | +0.0 (+0.00) | -1.2 (-0.17) |
| Jayanagar | 13,070 | Dry | 2 | -1.0 (-0.14) | +0.0 (+0.00) | -1.2 (-0.17) |
| Jayanagar | 13,070 | Dry | 3 | -1.0 (-0.14) | +0.0 (+0.00) | -1.2 (-0.17) |

- Velachery at 8,750 m versus conventional ranged from -18.0 to -5.4 on the three matched splits and kept the same direction or tied.
- Velachery at 8,750 m versus dry ranged from -11.6 to +3.6 on the three matched splits and crossed zero.
- Velachery at 10,500 m versus conventional ranged from -11.8 to +6.4 on the three matched splits and crossed zero.
- Velachery at 10,500 m versus dry ranged from -0.8 to +7.4 on the three matched splits and crossed zero.
- Velachery at 12,250 m versus conventional ranged from -0.2 to +18.0 on the three matched splits and crossed zero.
- Velachery at 12,250 m versus dry ranged from -1.8 to +10.0 on the three matched splits and crossed zero.
- Jayanagar at 9,340 m versus conventional ranged from -28.0 to -26.6 on the three matched splits and kept the same direction or tied.
- Jayanagar at 9,340 m versus dry ranged from -13.8 to -10.6 on the three matched splits and kept the same direction or tied.
- Jayanagar at 11,210 m versus conventional ranged from +6.2 to +13.4 on the three matched splits and kept the same direction or tied.
- Jayanagar at 11,210 m versus dry ranged from -15.4 to -1.0 on the three matched splits and kept the same direction or tied.
- Jayanagar at 13,070 m versus conventional ranged from +34.0 to +43.0 on the three matched splits and kept the same direction or tied.
- Jayanagar at 13,070 m versus dry ranged from -1.2 to +0.0 on the three matched splits and kept the same direction or tied.

## Why the original ranking missed deliveries

In Velachery, 13 of 15 archived plans and 45 of 45 fresh plans chose a bypass that restored zero immediate deliveries while a positive-gain alternative fit. Repeated choices on common prefixes make these descriptive counts.

In fresh split 1, cap 8,750 m, seed 51, step 5, the planner spent 341 m to restore zero immediate practice deliveries. A 331 m alternative restored 25. Its strength was 0.04374, compared with 0.19174 for the chosen bypass.

Across the fresh plans, removing one initially zero-gain bypass from a completed plan cost practice deliveries in 20 checks. The same delivery can depend on several bypasses. The revised rule gives priority to a bypass with positive immediate gain and uses the existing strength ranking within that group. When every option has zero gain, it uses the original ranking. Both growth types use this same change.

| Practice split | Affected plans | No positive option | Positive choice below best gain/metre | Wet rounds requested / skipped | Unique wet plans by cap |
|---|---:|---:|---:|---:|---|
| Archive | 13 / 15 | 4 | 91 | 19,914 / 2,682 | 4, 5, 5 |
| 1 | 15 / 15 | 26 | 132 | 19,914 / 2,094 | 1, 4, 5 |
| 2 | 15 / 15 | 11 | 116 | 19,914 / 3,016 | 4, 5, 5 |
| 3 | 15 / 15 | 12 | 86 | 19,914 / 2,187 | 5, 5, 5 |

## Validation and final floods

The shared Velachery validation panel had 674 attainable deliveries. The revised flood-aware ranking recorded 31/7/7 wins/ties/losses against the original there. The plans and evaluation code were locked before scoring the final panels.

| City and split | Attainable / attempts | Impossible | Base delivered | Base missed | Access added by buffer | Shorter trips with buffer |
|---|---:|---:|---:|---:|---:|---:|
| Jayanagar 1 | 670 / 768 | 98 | 564 | 106 | 16 | 3 |
| Jayanagar 2 | 676 / 768 | 92 | 595 | 81 | 33 | 2 |
| Jayanagar 3 | 690 / 768 | 78 | 591 | 99 | 39 | 0 |
| Velachery 1 | 638 / 768 | 130 | 517 | 121 | 50 | 68 |
| Velachery 2 | 676 / 768 | 92 | 528 | 148 | 31 | 75 |
| Velachery 3 | 689 / 768 | 79 | 597 | 92 | 36 | 79 |

### Velachery final results

Positive delivery differences favour the first planner. Each split column averages five pairs, and W/T/L counts wins, ties and losses across 15 pairs.

| Comparison | Cap (m) | Split 1 | Split 2 | Split 3 | Mean deliveries | W/T/L |
|---|---:|---:|---:|---:|---:|---:|
| Flood-aware vs Conventional | 8,750 | -5.0 | +0.0 | -6.8 | -3.9 | 3/0/12 |
| Flood-aware vs Conventional | 10,500 | -3.6 | +11.8 | +1.2 | +3.1 | 9/3/3 |
| Flood-aware vs Conventional | 12,250 | +0.0 | +20.6 | +1.0 | +7.2 | 10/5/0 |
| Flood-aware vs Dry | 8,750 | +0.0 | +11.0 | +6.2 | +5.7 | 9/5/1 |
| Flood-aware vs Dry | 10,500 | -3.6 | +10.8 | -0.8 | +2.1 | 5/7/3 |
| Flood-aware vs Dry | 12,250 | +1.2 | +11.0 | -1.8 | +3.5 | 7/4/4 |
| Dry vs Conventional | 8,750 | -5.0 | -11.0 | -13.0 | -9.7 | 0/0/15 |
| Dry vs Conventional | 10,500 | +0.0 | +1.0 | +2.0 | +1.0 | 10/5/0 |
| Dry vs Conventional | 12,250 | -1.2 | +9.6 | +2.8 | +3.7 | 10/3/2 |
| Revised flood-aware vs Flood-aware | 8,750 | +15.2 | +15.6 | +7.6 | +12.8 | 14/1/0 |
| Revised flood-aware vs Flood-aware | 10,500 | +4.2 | +4.4 | -1.2 | +2.5 | 9/2/4 |
| Revised flood-aware vs Flood-aware | 12,250 | +0.0 | -1.2 | +2.0 | +0.3 | 6/7/2 |
| Revised flood-aware vs Dry | 8,750 | +15.2 | +26.6 | +13.8 | +18.5 | 14/1/0 |
| Revised flood-aware vs Dry | 10,500 | +0.6 | +15.2 | -2.0 | +4.6 | 6/4/5 |
| Revised flood-aware vs Dry | 12,250 | +1.2 | +9.8 | +0.2 | +3.7 | 9/3/3 |
| Revised flood-aware vs Conventional | 8,750 | +10.2 | +15.6 | +0.8 | +8.9 | 11/0/4 |
| Revised flood-aware vs Conventional | 10,500 | +0.6 | +16.2 | +0.0 | +5.6 | 6/9/0 |
| Revised flood-aware vs Conventional | 12,250 | +0.0 | +19.4 | +3.0 | +7.5 | 10/5/0 |
| Revised flood-aware vs Revised dry | 8,750 | -3.8 | +11.6 | +0.8 | +2.9 | 7/4/4 |
| Revised flood-aware vs Revised dry | 10,500 | +0.0 | +16.2 | -0.2 | +5.3 | 6/7/2 |
| Revised flood-aware vs Revised dry | 12,250 | -1.2 | +18.6 | -0.8 | +5.5 | 5/5/5 |
| Revised dry vs Dry | 8,750 | +19.0 | +15.0 | +13.0 | +15.7 | 15/0/0 |
| Revised dry vs Dry | 10,500 | +0.6 | -1.0 | -1.8 | -0.7 | 1/4/10 |
| Revised dry vs Dry | 12,250 | +2.4 | -8.8 | +1.0 | -1.8 | 7/2/6 |
| Revised dry vs Conventional | 8,750 | +14.0 | +4.0 | +0.0 | +6.0 | 10/5/0 |
| Revised dry vs Conventional | 10,500 | +0.6 | +0.0 | +0.2 | +0.3 | 2/13/0 |
| Revised dry vs Conventional | 12,250 | +1.2 | +0.8 | +3.8 | +1.9 | 8/7/0 |

- At 8,750 m, revised flood-aware changed the attainable-delivery rate by +1.93 percentage points on average. The three split effects were +2.38, +2.31, +1.10 points.
- At 10,500 m, revised flood-aware changed the attainable-delivery rate by +0.38 percentage points on average. The three split effects were +0.66, +0.65, -0.17 points.
- At 12,250 m, revised flood-aware changed the attainable-delivery rate by +0.04 percentage points on average. The three split effects were +0.00, -0.18, +0.29 points.

Deliveries and misses are five-seed means except for conventional's single result. Prepared metres give the actual length or the range across seeds.

| Split | Cap (m) | Planner | Deliveries | Attainable misses | Prepared metres |
|---:|---:|---|---:|---:|---:|
| 1 | 8,750 | Conventional | 582 | 56 | 8,750 |
| 1 | 8,750 | Dry | 577 | 61 | 8,675 |
| 1 | 8,750 | Flood-aware | 577 | 61 | 8,675 |
| 1 | 8,750 | Revised dry | 596 | 42 | 8,711 |
| 1 | 8,750 | Revised flood-aware | 592.2 | 45.8 | 8,737–8,744 |
| 1 | 10,500 | Conventional | 607 | 31 | 10,430 |
| 1 | 10,500 | Dry | 607 | 31 | 10,440–10,482 |
| 1 | 10,500 | Flood-aware | 603.4 | 34.6 | 10,434–10,481 |
| 1 | 10,500 | Revised dry | 607.6 | 30.4 | 10,424–10,498 |
| 1 | 10,500 | Revised flood-aware | 607.6 | 30.4 | 10,419–10,483 |
| 1 | 12,250 | Conventional | 610 | 28 | 12,184 |
| 1 | 12,250 | Dry | 608.8 | 29.2 | 12,179–12,242 |
| 1 | 12,250 | Flood-aware | 610 | 28 | 12,204–12,247 |
| 1 | 12,250 | Revised dry | 611.2 | 26.8 | 12,192–12,226 |
| 1 | 12,250 | Revised flood-aware | 610 | 28 | 12,205–12,247 |
| 2 | 8,750 | Conventional | 618 | 58 | 8,669 |
| 2 | 8,750 | Dry | 607 | 69 | 8,675 |
| 2 | 8,750 | Flood-aware | 618 | 58 | 8,676–8,744 |
| 2 | 8,750 | Revised dry | 622 | 54 | 8,711 |
| 2 | 8,750 | Revised flood-aware | 633.6 | 42.4 | 8,671–8,702 |
| 2 | 10,500 | Conventional | 634 | 42 | 10,461 |
| 2 | 10,500 | Dry | 635 | 41 | 10,440–10,482 |
| 2 | 10,500 | Flood-aware | 645.8 | 30.2 | 10,417–10,476 |
| 2 | 10,500 | Revised dry | 634 | 42 | 10,458–10,493 |
| 2 | 10,500 | Revised flood-aware | 650.2 | 25.8 | 10,448–10,491 |
| 2 | 12,250 | Conventional | 634 | 42 | 12,121 |
| 2 | 12,250 | Dry | 643.6 | 32.4 | 12,179–12,242 |
| 2 | 12,250 | Flood-aware | 654.6 | 21.4 | 12,222–12,246 |
| 2 | 12,250 | Revised dry | 634.8 | 41.2 | 12,171–12,234 |
| 2 | 12,250 | Revised flood-aware | 653.4 | 22.6 | 12,177–12,179 |
| 3 | 8,750 | Conventional | 648 | 41 | 8,705 |
| 3 | 8,750 | Dry | 635 | 54 | 8,675 |
| 3 | 8,750 | Flood-aware | 641.2 | 47.8 | 8,675–8,720 |
| 3 | 8,750 | Revised dry | 648 | 41 | 8,711 |
| 3 | 8,750 | Revised flood-aware | 648.8 | 40.2 | 8,704–8,732 |
| 3 | 10,500 | Conventional | 659 | 30 | 10,465 |
| 3 | 10,500 | Dry | 661 | 28 | 10,440–10,482 |
| 3 | 10,500 | Flood-aware | 660.2 | 28.8 | 10,420–10,486 |
| 3 | 10,500 | Revised dry | 659.2 | 29.8 | 10,429–10,491 |
| 3 | 10,500 | Revised flood-aware | 659 | 30 | 10,455–10,500 |
| 3 | 12,250 | Conventional | 660 | 29 | 12,243 |
| 3 | 12,250 | Dry | 662.8 | 26.2 | 12,179–12,242 |
| 3 | 12,250 | Flood-aware | 661 | 28 | 12,196–12,244 |
| 3 | 12,250 | Revised dry | 663.8 | 25.2 | 12,182–12,244 |
| 3 | 12,250 | Revised flood-aware | 663 | 26 | 12,211–12,249 |

Across the paired runs, revised flood-aware gained 271 deliveries and lost 38 compared with original flood-aware. Among the 28,318 deliveries made by both, the revised trip averaged +1.9 m relative to the original. The revised trip was shorter in 161 cases and longer in 493. Each run's common-case trip mean and median are in the paired records.

### Jayanagar final results

Positive delivery differences favour the first planner. Each split column averages five pairs, and W/T/L counts wins, ties and losses across 15 pairs.

| Comparison | Cap (m) | Split 1 | Split 2 | Split 3 | Mean deliveries | W/T/L |
|---|---:|---:|---:|---:|---:|---:|
| Flood-aware vs Conventional | 9,340 | -43.0 | -22.8 | -23.0 | -29.6 | 0/0/15 |
| Flood-aware vs Conventional | 11,210 | +11.0 | +12.8 | +16.8 | +13.5 | 13/1/1 |
| Flood-aware vs Conventional | 13,070 | +24.0 | +35.2 | +50.0 | +36.4 | 15/0/0 |
| Flood-aware vs Dry | 9,340 | -15.6 | -12.2 | -12.4 | -13.4 | 0/6/9 |
| Flood-aware vs Dry | 11,210 | -1.6 | -10.2 | -16.8 | -9.5 | 4/2/9 |
| Flood-aware vs Dry | 13,070 | -1.0 | -0.8 | -1.0 | -0.9 | 0/1/14 |
| Dry vs Conventional | 9,340 | -27.4 | -10.6 | -10.6 | -16.2 | 0/0/15 |
| Dry vs Conventional | 11,210 | +12.6 | +23.0 | +33.6 | +23.1 | 14/0/1 |
| Dry vs Conventional | 13,070 | +25.0 | +36.0 | +51.0 | +37.3 | 15/0/0 |
| Revised flood-aware vs Flood-aware | 9,340 | +2.6 | +11.8 | +4.4 | +6.3 | 15/0/0 |
| Revised flood-aware vs Flood-aware | 11,210 | -11.6 | -1.0 | +2.0 | -3.5 | 5/1/9 |
| Revised flood-aware vs Flood-aware | 13,070 | -4.0 | -14.8 | -2.0 | -6.9 | 0/1/14 |
| Revised flood-aware vs Dry | 9,340 | -13.0 | -0.4 | -8.0 | -7.1 | 7/0/8 |
| Revised flood-aware vs Dry | 11,210 | -13.2 | -11.2 | -14.8 | -13.1 | 4/0/11 |
| Revised flood-aware vs Dry | 13,070 | -5.0 | -15.6 | -3.0 | -7.9 | 0/0/15 |
| Revised flood-aware vs Conventional | 9,340 | -40.4 | -11.0 | -18.6 | -23.3 | 0/0/15 |
| Revised flood-aware vs Conventional | 11,210 | -0.6 | +11.8 | +18.8 | +10.0 | 5/9/1 |
| Revised flood-aware vs Conventional | 13,070 | +20.0 | +20.4 | +48.0 | +29.5 | 15/0/0 |
| Revised flood-aware vs Revised dry | 9,340 | -0.4 | -2.6 | +0.2 | -0.9 | 3/7/5 |
| Revised flood-aware vs Revised dry | 11,210 | -0.6 | +11.0 | +18.6 | +9.7 | 4/9/2 |
| Revised flood-aware vs Revised dry | 13,070 | -1.8 | +11.4 | +0.8 | +3.5 | 5/6/4 |
| Revised dry vs Dry | 9,340 | -12.6 | +2.2 | -8.2 | -6.2 | 8/0/7 |
| Revised dry vs Dry | 11,210 | -12.6 | -22.2 | -33.4 | -22.7 | 1/0/14 |
| Revised dry vs Dry | 13,070 | -3.2 | -27.0 | -3.8 | -11.3 | 0/0/15 |
| Revised dry vs Conventional | 9,340 | -40.0 | -8.4 | -18.8 | -22.4 | 0/0/15 |
| Revised dry vs Conventional | 11,210 | +0.0 | +0.8 | +0.2 | +0.3 | 5/10/0 |
| Revised dry vs Conventional | 13,070 | +21.8 | +9.0 | +47.2 | +26.0 | 15/0/0 |

- At 9,340 m, revised flood-aware changed the attainable-delivery rate by +0.92 percentage points on average. The three split effects were +0.39, +1.75, +0.64 points.
- At 11,210 m, revised flood-aware changed the attainable-delivery rate by -0.53 percentage points on average. The three split effects were -1.73, -0.15, +0.29 points.
- At 13,070 m, revised flood-aware changed the attainable-delivery rate by -1.03 percentage points on average. The three split effects were -0.60, -2.19, -0.29 points.

Deliveries and misses are five-seed means except for conventional's single result. Prepared metres give the actual length or the range across seeds.

| Split | Cap (m) | Planner | Deliveries | Attainable misses | Prepared metres |
|---:|---:|---|---:|---:|---:|
| 1 | 9,340 | Conventional | 639 | 31 | 9,339 |
| 1 | 9,340 | Dry | 611.6 | 58.4 | 9,302–9,331 |
| 1 | 9,340 | Flood-aware | 596 | 74 | 9,331 |
| 1 | 9,340 | Revised dry | 599 | 71 | 9,325–9,330 |
| 1 | 9,340 | Revised flood-aware | 598.6 | 71.4 | 9,323–9,326 |
| 1 | 11,210 | Conventional | 640 | 30 | 11,126 |
| 1 | 11,210 | Dry | 652.6 | 17.4 | 11,161–11,208 |
| 1 | 11,210 | Flood-aware | 651 | 19 | 11,161–11,180 |
| 1 | 11,210 | Revised dry | 640 | 30 | 11,189–11,201 |
| 1 | 11,210 | Revised flood-aware | 639.4 | 30.6 | 11,183–11,194 |
| 1 | 13,070 | Conventional | 641 | 29 | 12,926 |
| 1 | 13,070 | Dry | 666 | 4 | 13,020–13,068 |
| 1 | 13,070 | Flood-aware | 665 | 5 | 13,032–13,067 |
| 1 | 13,070 | Revised dry | 662.8 | 7.2 | 13,015–13,066 |
| 1 | 13,070 | Revised flood-aware | 661 | 9 | 13,025–13,070 |
| 2 | 9,340 | Conventional | 634 | 42 | 9,292 |
| 2 | 9,340 | Dry | 623.4 | 52.6 | 9,302–9,331 |
| 2 | 9,340 | Flood-aware | 611.2 | 64.8 | 9,293–9,331 |
| 2 | 9,340 | Revised dry | 625.6 | 50.4 | 9,309–9,340 |
| 2 | 9,340 | Revised flood-aware | 623 | 53 | 9,326–9,340 |
| 2 | 11,210 | Conventional | 635 | 41 | 11,149 |
| 2 | 11,210 | Dry | 658 | 18 | 11,161–11,208 |
| 2 | 11,210 | Flood-aware | 647.8 | 28.2 | 11,161–11,207 |
| 2 | 11,210 | Revised dry | 635.8 | 40.2 | 11,187–11,209 |
| 2 | 11,210 | Revised flood-aware | 646.8 | 29.2 | 11,169–11,194 |
| 2 | 13,070 | Conventional | 635 | 41 | 12,969 |
| 2 | 13,070 | Dry | 671 | 5 | 13,020–13,068 |
| 2 | 13,070 | Flood-aware | 670.2 | 5.8 | 13,039–13,069 |
| 2 | 13,070 | Revised dry | 644 | 32 | 13,034–13,062 |
| 2 | 13,070 | Revised flood-aware | 655.4 | 20.6 | 13,023–13,064 |
| 3 | 9,340 | Conventional | 633 | 57 | 9,294 |
| 3 | 9,340 | Dry | 622.4 | 67.6 | 9,302–9,331 |
| 3 | 9,340 | Flood-aware | 610 | 80 | 9,293–9,331 |
| 3 | 9,340 | Revised dry | 614.2 | 75.8 | 9,296–9,334 |
| 3 | 9,340 | Revised flood-aware | 614.4 | 75.6 | 9,296–9,322 |
| 3 | 11,210 | Conventional | 635 | 55 | 11,117 |
| 3 | 11,210 | Dry | 668.6 | 21.4 | 11,161–11,208 |
| 3 | 11,210 | Flood-aware | 651.8 | 38.2 | 11,164–11,205 |
| 3 | 11,210 | Revised dry | 635.2 | 54.8 | 11,204–11,210 |
| 3 | 11,210 | Revised flood-aware | 653.8 | 36.2 | 11,163–11,185 |
| 3 | 13,070 | Conventional | 635 | 55 | 13,011 |
| 3 | 13,070 | Dry | 686 | 4 | 13,020–13,068 |
| 3 | 13,070 | Flood-aware | 685 | 5 | 13,039–13,069 |
| 3 | 13,070 | Revised dry | 682.2 | 7.8 | 13,026–13,064 |
| 3 | 13,070 | Revised flood-aware | 683 | 7 | 13,025–13,058 |

Across the paired runs, revised flood-aware gained 205 deliveries and lost 268 compared with original flood-aware. Among the 28,672 deliveries made by both, the revised trip averaged -4.6 m relative to the original. The revised trip was shorter in 737 cases and longer in 653. Each run's common-case trip mean and median are in the paired records.

## Sampling and verification

Radii were 90, 150 or 210 m. A circle closes each road whose polyline it touches. There were 960 fresh Velachery closure sets, excluding the 192 archive sets, and 864 fresh Jayanagar closure sets. Distinct masks give distinct patterns more representation. Sites and street geometry affect which closures are accepted.

| City and panel | Median maximum Jaccard range | Median geographic overlap range |
|---|---:|---:|
| Velachery initial | 50.0%–56.1% | 13.5%–15.6% |
| Jayanagar initial | 53.0%–54.1% | 10.4%–12.5% |
| Velachery validation | 54.7%–56.5% | 15.1%–15.6% |
| Velachery final | 53.7%–55.6% | 15.1%–15.6% |
| Jayanagar final | 50.0%–51.6% | 9.4%–11.5% |

Jaccard is the share of closed roads two floods have in common out of their combined closed roads. Geographic overlap counts practice circles that touch the test circle. Similar floods remain possible across different roles.

The new interface reproduced all 33 historical plans in road order, along with their lengths, missed deliveries and ten growth sequence hashes. A separate NetworkX route solver checked the final shortest routes. Offline repeat regenerated the masks, retrained and rescored the first split in each city and verified the selection steps of all 378 fresh plans.

### Reproduce from the archived snapshots

- [Per-seed and case results](results/) hold each outcome, trip distance and paired comparison. Each case array is ordered by flood ID, then by shelter, with null for unreachable trips.
- [Practice traces and the release lock](diagnostics/) contain the recorded bypass decisions.
- [Source and design files](maps/) and [split manifests](splits/) record inputs and checksums.

Run the following from the repository root in PowerShell.

```powershell
python -B experiments/run_flood_study.py prepare
python -B experiments/run_flood_study.py freeze
python -B experiments/run_flood_study.py fit-controls
python -B experiments/run_flood_study.py compare
python -B experiments/run_flood_study.py diagnose
python -B experiments/run_flood_study.py fit-variant
python -B experiments/run_flood_study.py validate
python -B experiments/run_flood_study.py final
python -B experiments/run_flood_study.py repeat
python -B experiments/run_flood_study.py report
node demo/verify.cjs --velachery
node demo/verify.cjs
python -B district/audit.py
python -B district/study.py --check-repeat
```
