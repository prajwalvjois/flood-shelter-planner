# Velachery Grow-and-Prune Flood-Aware Study

Compares **`flood-gp`** (75% practice-flood slime-mould growth + biomimetic overgrow-and-prune selection) and its two ablations (**`flood-wet75`**, **`flood-v1-gp`**) against **`dry`** (original dry slime-mould planner), **`dry-revised`**, **`flood`** (original 40%-wet flood-aware), **`flood-revised`**, and **`conventional`** on Velachery.

## 1. Practice floods (diagnostic sanity check)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8,750 | 673.0 | 596.0 | 607.4 | 619.1 | 631.0 | **629.2** | 614.3 | 628.1 |
| 10,500 | 673.0 | 638.1 | 638.8 | 646.3 | 647.0 | **648.7** | 638.5 | 649.3 |
| 12,250 | 673.0 | 642.7 | 648.5 | 650.9 | 649.7 | **652.0** | 649.5 | 651.8 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 8,750 | +18.4 | +33.2 | +48.0 | +33.2 | +4.94 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 10,500 | +12.4 | +9.4 | +10.2 | +10.7 | +1.58 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 12,250 | +9.2 | +11.4 | +7.2 | +9.3 | +1.38 | 15 / 0 / 0 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+17.7** | **+2.63** | **45 / 0 / 0** |
| `flood-gp` vs `flood` | 8,750 | +18.4 | +21.0 | +26.0 | +21.8 | +3.24 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 10,500 | +9.6 | +11.6 | +8.6 | +9.9 | +1.48 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 12,250 | +1.0 | +5.2 | +4.2 | +3.5 | +0.52 | 14 / 1 / 0 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+11.7** | **+1.75** | **44 / 1 / 0** |
| `flood-gp` vs `flood-revised` | 8,750 | +3.2 | +3.2 | +23.8 | +10.1 | +1.48 | 9 / 4 / 2 |
| `flood-gp` vs `flood-revised` | 10,500 | +5.4 | +1.6 | +0.2 | +2.4 | +0.35 | 9 / 6 / 0 |
| `flood-gp` vs `flood-revised` | 12,250 | +0.8 | +2.4 | +0.0 | +1.1 | +0.16 | 8 / 7 / 0 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **+4.5** | **+0.67** | **26 / 17 / 2** |
| `flood-gp` vs `conventional` | 8,750 | -3.6 | +1.2 | -3.0 | -1.8 | -0.26 | 5 / 0 / 10 |
| `flood-gp` vs `conventional` | 10,500 | +4.6 | +0.4 | +0.2 | +1.7 | +0.25 | 8 / 7 / 0 |
| `flood-gp` vs `conventional` | 12,250 | +0.8 | +4.2 | +2.0 | +2.3 | +0.35 | 14 / 1 / 0 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+0.8** | **+0.12** | **27 / 8 / 10** |
| `flood-wet75` vs `dry` | 8,750 | -0.8 | +14.6 | +41.0 | +18.3 | +2.71 | 10 / 4 / 1 |
| `flood-wet75` vs `dry` | 10,500 | -1.8 | +1.4 | +1.8 | +0.5 | +0.07 | 11 / 1 / 3 |
| `flood-wet75` vs `dry` | 12,250 | +8.4 | +7.6 | +4.2 | +6.7 | +1.00 | 14 / 0 / 1 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **+8.5** | **+1.26** | **35 / 5 / 5** |
| `flood-v1-gp` vs `dry` | 8,750 | +18.4 | +31.6 | +46.2 | +32.1 | +4.77 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 10,500 | +12.6 | +9.2 | +12.0 | +11.3 | +1.67 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 12,250 | +8.8 | +11.2 | +7.2 | +9.1 | +1.35 | 15 / 0 / 0 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+17.5** | **+2.60** | **45 / 0 / 0** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 8,750 m:** `flood-gp` used 8,674–8,750 m vs `dry` 8,675–8,675 m; gained **554** deliveries and lost **56**; common-case trip delta averaged **-1.3 m** (`flood-gp` shorter 92×, longer 8×).
- **Cap 10,500 m:** `flood-gp` used 10,423–10,499 m vs `dry` 10,440–10,482 m; gained **171** deliveries and lost **11**; common-case trip delta averaged **-2.1 m** (`flood-gp` shorter 335×, longer 344×).
- **Cap 12,250 m:** `flood-gp` used 12,179–12,248 m vs `dry` 12,179–12,242 m; gained **139** deliveries and lost **0**; common-case trip delta averaged **-8.3 m** (`flood-gp` shorter 491×, longer 249×).

## 2. Existing locked Velachery final floods (direct comparison with REPORT.md)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8,750 | 667.7 | 606.3 | 612.1 | 624.9 | 616.0 | **620.6** | 610.7 | 622.8 |
| 10,500 | 667.7 | 634.3 | 636.5 | 638.9 | 633.3 | **640.7** | 634.0 | 642.7 |
| 12,250 | 667.7 | 638.4 | 641.9 | 642.1 | 634.7 | **643.4** | 642.3 | 643.0 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 8,750 | +9.6 | +21.2 | +12.0 | +14.3 | +2.13 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 10,500 | +2.4 | +18.4 | -1.6 | +6.4 | +0.96 | 9 / 2 / 4 |
| `flood-gp` vs `dry` | 12,250 | +2.0 | +12.8 | +0.2 | +5.0 | +0.75 | 11 / 2 / 2 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+8.6** | **+1.28** | **35 / 4 / 6** |
| `flood-gp` vs `flood` | 8,750 | +9.6 | +10.2 | +5.8 | +8.5 | +1.29 | 14 / 0 / 1 |
| `flood-gp` vs `flood` | 10,500 | +6.0 | +7.6 | -0.8 | +4.3 | +0.65 | 10 / 1 / 4 |
| `flood-gp` vs `flood` | 12,250 | +0.8 | +1.8 | +2.0 | +1.5 | +0.23 | 11 / 3 / 1 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+4.8** | **+0.72** | **35 / 4 / 6** |
| `flood-gp` vs `flood-revised` | 8,750 | -5.6 | -5.4 | -1.8 | -4.3 | -0.65 | 3 / 4 / 8 |
| `flood-gp` vs `flood-revised` | 10,500 | +1.8 | +3.2 | +0.4 | +1.8 | +0.27 | 8 / 6 / 1 |
| `flood-gp` vs `flood-revised` | 12,250 | +0.8 | +3.0 | +0.0 | +1.3 | +0.19 | 8 / 7 / 0 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **-0.4** | **-0.06** | **19 / 17 / 9** |
| `flood-gp` vs `conventional` | 8,750 | +4.6 | +10.2 | -1.0 | +4.6 | +0.69 | 8 / 3 / 4 |
| `flood-gp` vs `conventional` | 10,500 | +2.4 | +19.4 | +0.4 | +7.4 | +1.10 | 10 / 5 / 0 |
| `flood-gp` vs `conventional` | 12,250 | +0.8 | +22.4 | +3.0 | +8.7 | +1.29 | 14 / 1 / 0 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+6.9** | **+1.03** | **32 / 9 / 4** |
| `flood-wet75` vs `dry` | 8,750 | -2.8 | +9.2 | +6.8 | +4.4 | +0.64 | 10 / 4 / 1 |
| `flood-wet75` vs `dry` | 10,500 | -10.4 | +13.4 | -4.0 | -0.3 | -0.08 | 5 / 1 / 9 |
| `flood-wet75` vs `dry` | 12,250 | +3.6 | +12.6 | -4.6 | +3.9 | +0.59 | 9 / 1 / 5 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **+2.6** | **+0.38** | **24 / 6 / 15** |
| `flood-v1-gp` vs `dry` | 8,750 | +10.4 | +25.6 | +13.4 | +16.5 | +2.45 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 10,500 | +3.0 | +20.0 | +2.0 | +8.3 | +1.24 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 12,250 | +2.2 | +11.4 | +0.2 | +4.6 | +0.69 | 11 / 2 / 2 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+9.8** | **+1.46** | **41 / 2 / 2** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 8,750 m:** `flood-gp` used 8,674–8,750 m vs `dry` 8,675–8,675 m; gained **316** deliveries and lost **102**; common-case trip delta averaged **-0.2 m** (`flood-gp` shorter 59×, longer 7×).
- **Cap 10,500 m:** `flood-gp` used 10,423–10,499 m vs `dry` 10,440–10,482 m; gained **118** deliveries and lost **22**; common-case trip delta averaged **+9.6 m** (`flood-gp` shorter 195×, longer 288×).
- **Cap 12,250 m:** `flood-gp` used 12,179–12,248 m vs `dry` 12,179–12,242 m; gained **90** deliveries and lost **15**; common-case trip delta averaged **+1.7 m** (`flood-gp` shorter 318×, longer 249×).

## 3. Fresh unseen Velachery test floods (288 new disjoint masks)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8,750 | 693.7 | 635.7 | 626.9 | 641.7 | 640.3 | **642.3** | 631.6 | 641.5 |
| 10,500 | 693.7 | 657.1 | 656.1 | 659.7 | 660.3 | **662.5** | 656.3 | 663.5 |
| 12,250 | 693.7 | 661.5 | 662.9 | 664.4 | 665.0 | **666.1** | 664.5 | 664.8 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 8,750 | +9.2 | +4.2 | +6.4 | +6.6 | +0.95 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 10,500 | +8.8 | +2.0 | +5.4 | +5.4 | +0.78 | 14 / 0 / 1 |
| `flood-gp` vs `dry` | 12,250 | +7.2 | +2.0 | +4.4 | +4.5 | +0.65 | 14 / 1 / 0 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+5.5** | **+0.79** | **43 / 1 / 1** |
| `flood-gp` vs `flood` | 8,750 | +9.2 | +18.6 | +18.4 | +15.4 | +2.22 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 10,500 | +7.4 | +7.0 | +4.8 | +6.4 | +0.92 | 14 / 0 / 1 |
| `flood-gp` vs `flood` | 12,250 | +1.2 | +4.0 | +4.4 | +3.2 | +0.46 | 14 / 1 / 0 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+8.3** | **+1.20** | **43 / 1 / 1** |
| `flood-gp` vs `flood-revised` | 8,750 | -5.4 | -0.8 | +8.0 | +0.6 | +0.08 | 4 / 3 / 8 |
| `flood-gp` vs `flood-revised` | 10,500 | +4.4 | +3.6 | +0.2 | +2.7 | +0.40 | 11 / 4 / 0 |
| `flood-gp` vs `flood-revised` | 12,250 | +1.4 | +2.4 | +1.2 | +1.7 | +0.24 | 10 / 4 / 1 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **+1.7** | **+0.24** | **25 / 11 / 9** |
| `flood-gp` vs `conventional` | 8,750 | +4.2 | +3.2 | -1.6 | +1.9 | +0.28 | 11 / 0 / 4 |
| `flood-gp` vs `conventional` | 10,500 | +1.8 | +4.2 | +0.4 | +2.1 | +0.31 | 11 / 3 / 1 |
| `flood-gp` vs `conventional` | 12,250 | +0.6 | +0.2 | +2.4 | +1.1 | +0.15 | 11 / 1 / 3 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+1.7** | **+0.25** | **33 / 4 / 8** |
| `flood-wet75` vs `dry` | 8,750 | -0.8 | -13.8 | +2.4 | -4.1 | -0.60 | 7 / 1 / 7 |
| `flood-wet75` vs `dry` | 10,500 | -1.4 | -2.8 | +1.8 | -0.8 | -0.12 | 8 / 0 / 7 |
| `flood-wet75` vs `dry` | 12,250 | +7.4 | +0.8 | +0.8 | +3.0 | +0.43 | 11 / 0 / 4 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **-0.6** | **-0.09** | **26 / 1 / 18** |
| `flood-v1-gp` vs `dry` | 8,750 | +6.6 | +6.0 | +5.0 | +5.9 | +0.85 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 10,500 | +9.8 | +1.4 | +8.0 | +6.4 | +0.92 | 14 / 1 / 0 |
| `flood-v1-gp` vs `dry` | 12,250 | +6.4 | +0.2 | +3.2 | +3.3 | +0.47 | 12 / 0 / 3 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+5.2** | **+0.74** | **41 / 1 / 3** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 8,750 m:** `flood-gp` used 8,674–8,750 m vs `dry` 8,675–8,675 m; gained **222** deliveries and lost **123**; common-case trip delta averaged **-0.5 m** (`flood-gp` shorter 89×, longer 11×).
- **Cap 10,500 m:** `flood-gp` used 10,423–10,499 m vs `dry` 10,440–10,482 m; gained **94** deliveries and lost **13**; common-case trip delta averaged **+4.1 m** (`flood-gp` shorter 224×, longer 227×).
- **Cap 12,250 m:** `flood-gp` used 12,179–12,248 m vs `dry` 12,179–12,242 m; gained **92** deliveries and lost **24**; common-case trip delta averaged **-2.5 m** (`flood-gp` shorter 404×, longer 154×).

