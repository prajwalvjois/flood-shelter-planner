# Jayanagar Grow-and-Prune Flood-Aware Study

Compares **`flood-gp`** (75% practice-flood slime-mould growth + biomimetic overgrow-and-prune selection) and its two ablations (**`flood-wet75`**, **`flood-v1-gp`**) against **`dry`** (original dry slime-mould planner), **`dry-revised`**, **`flood`** (original 40%-wet flood-aware), **`flood-revised`**, and **`conventional`** on Jayanagar.

## 1. Practice floods (diagnostic sanity check)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,340 | 711.3 | 657.5 | 644.5 | 654.9 | 677.0 | **671.6** | 644.8 | 672.1 |
| 11,210 | 711.3 | 690.7 | 680.9 | 685.9 | 682.3 | **702.0** | 681.3 | 702.0 |
| 13,070 | 711.3 | 702.3 | 702.3 | 699.6 | 683.0 | **706.0** | 702.2 | 706.0 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 9,340 | +11.4 | +18.8 | +12.0 | +14.1 | +1.97 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 11,210 | +8.8 | +11.8 | +13.2 | +11.3 | +1.58 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 13,070 | +0.0 | +8.0 | +3.0 | +3.7 | +0.51 | 10 / 5 / 0 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+9.7** | **+1.35** | **40 / 5 / 0** |
| `flood-gp` vs `flood` | 9,340 | +24.6 | +30.6 | +26.2 | +27.1 | +3.81 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 11,210 | +10.4 | +29.4 | +23.4 | +21.1 | +2.94 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 13,070 | +0.0 | +8.0 | +3.0 | +3.7 | +0.51 | 10 / 5 / 0 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+17.3** | **+2.42** | **40 / 5 / 0** |
| `flood-gp` vs `flood-revised` | 9,340 | +19.0 | +11.6 | +19.4 | +16.7 | +2.35 | 14 / 0 / 1 |
| `flood-gp` vs `flood-revised` | 11,210 | +15.0 | +18.0 | +15.2 | +16.1 | +2.26 | 15 / 0 / 0 |
| `flood-gp` vs `flood-revised` | 13,070 | +4.0 | +13.4 | +1.8 | +6.4 | +0.90 | 15 / 0 / 0 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **+13.0** | **+1.83** | **44 / 0 / 1** |
| `flood-gp` vs `conventional` | 9,340 | -4.4 | -6.0 | -5.8 | -5.4 | -0.76 | 0 / 0 / 15 |
| `flood-gp` vs `conventional` | 11,210 | +15.0 | +21.0 | +23.0 | +19.7 | +2.76 | 15 / 0 / 0 |
| `flood-gp` vs `conventional` | 13,070 | +16.0 | +29.0 | +24.0 | +23.0 | +3.22 | 15 / 0 / 0 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+12.4** | **+1.74** | **30 / 0 / 15** |
| `flood-wet75` vs `dry` | 9,340 | -13.2 | -10.8 | -14.2 | -12.7 | -1.79 | 0 / 5 / 10 |
| `flood-wet75` vs `dry` | 11,210 | -5.8 | -16.6 | -6.0 | -9.5 | -1.32 | 1 / 1 / 13 |
| `flood-wet75` vs `dry` | 13,070 | +0.0 | +0.0 | -0.4 | -0.1 | -0.02 | 0 / 14 / 1 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **-7.4** | **-1.04** | **1 / 20 / 24** |
| `flood-v1-gp` vs `dry` | 9,340 | +11.4 | +19.6 | +12.6 | +14.5 | +2.04 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 11,210 | +8.8 | +11.8 | +13.2 | +11.3 | +1.58 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 13,070 | +0.0 | +8.0 | +3.0 | +3.7 | +0.51 | 10 / 5 / 0 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+9.8** | **+1.38** | **40 / 5 / 0** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 9,340 m:** `flood-gp` used 9,308–9,339 m vs `dry` 9,302–9,331 m; gained **221** deliveries and lost **10**; common-case trip delta averaged **+5.1 m** (`flood-gp` shorter 22×, longer 133×).
- **Cap 11,210 m:** `flood-gp` used 11,170–11,206 m vs `dry` 11,161–11,208 m; gained **175** deliveries and lost **6**; common-case trip delta averaged **+8.5 m** (`flood-gp` shorter 94×, longer 392×).
- **Cap 13,070 m:** `flood-gp` used 13,024–13,066 m vs `dry` 13,020–13,068 m; gained **55** deliveries and lost **0**; common-case trip delta averaged **-3.5 m** (`flood-gp` shorter 197×, longer 66×).

## 2. Existing locked Jayanagar final floods (direct comparison with REPORT.md)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,340 | 678.7 | 619.1 | 605.7 | 612.0 | 635.3 | **630.3** | 606.0 | 630.9 |
| 11,210 | 678.7 | 659.7 | 650.2 | 646.7 | 636.7 | **671.7** | 647.3 | 671.5 |
| 13,070 | 678.7 | 674.3 | 673.4 | 666.5 | 637.0 | **672.9** | 673.2 | 673.0 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 9,340 | +12.0 | +12.2 | +9.4 | +11.2 | +1.65 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 11,210 | +10.4 | +11.0 | +14.6 | +12.0 | +1.77 | 15 / 0 / 0 |
| `flood-gp` vs `dry` | 13,070 | -1.2 | -1.0 | -2.0 | -1.4 | -0.21 | 0 / 0 / 15 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+7.3** | **+1.07** | **30 / 0 / 15** |
| `flood-gp` vs `flood` | 9,340 | +27.6 | +24.4 | +21.8 | +24.6 | +3.63 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 11,210 | +12.0 | +21.2 | +31.4 | +21.5 | +3.16 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 13,070 | -0.2 | -0.2 | -1.0 | -0.5 | -0.07 | 0 / 8 / 7 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+15.2** | **+2.24** | **30 / 8 / 7** |
| `flood-gp` vs `flood-revised` | 9,340 | +25.0 | +12.6 | +17.4 | +18.3 | +2.71 | 15 / 0 / 0 |
| `flood-gp` vs `flood-revised` | 11,210 | +23.6 | +22.2 | +29.4 | +25.1 | +3.69 | 14 / 0 / 1 |
| `flood-gp` vs `flood-revised` | 13,070 | +3.8 | +14.6 | +1.0 | +6.5 | +0.96 | 13 / 1 / 1 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **+16.6** | **+2.45** | **42 / 1 / 2** |
| `flood-gp` vs `conventional` | 9,340 | -15.4 | +1.6 | -1.2 | -5.0 | -0.75 | 2 / 5 / 8 |
| `flood-gp` vs `conventional` | 11,210 | +23.0 | +34.0 | +48.2 | +35.1 | +5.15 | 15 / 0 / 0 |
| `flood-gp` vs `conventional` | 13,070 | +23.8 | +35.0 | +49.0 | +35.9 | +5.28 | 15 / 0 / 0 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+22.0** | **+3.23** | **32 / 5 / 8** |
| `flood-wet75` vs `dry` | 9,340 | -15.6 | -11.4 | -12.4 | -13.1 | -1.94 | 0 / 6 / 9 |
| `flood-wet75` vs `dry` | 11,210 | -13.8 | -15.0 | -8.6 | -12.5 | -1.84 | 1 / 2 / 12 |
| `flood-wet75` vs `dry` | 13,070 | -1.2 | -1.0 | -1.2 | -1.1 | -0.17 | 0 / 0 / 15 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **-8.9** | **-1.32** | **1 / 8 / 36** |
| `flood-v1-gp` vs `dry` | 9,340 | +12.2 | +12.8 | +10.2 | +11.7 | +1.73 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 11,210 | +10.4 | +11.0 | +13.8 | +11.7 | +1.73 | 14 / 0 / 1 |
| `flood-v1-gp` vs `dry` | 13,070 | -1.0 | -1.0 | -2.0 | -1.3 | -0.20 | 0 / 0 / 15 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+7.4** | **+1.09** | **29 / 0 / 16** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 9,340 m:** `flood-gp` used 9,308–9,339 m vs `dry` 9,302–9,331 m; gained **188** deliveries and lost **20**; common-case trip delta averaged **+4.5 m** (`flood-gp` shorter 30×, longer 166×).
- **Cap 11,210 m:** `flood-gp` used 11,170–11,206 m vs `dry` 11,161–11,208 m; gained **195** deliveries and lost **15**; common-case trip delta averaged **+7.8 m** (`flood-gp` shorter 91×, longer 523×).
- **Cap 13,070 m:** `flood-gp` used 13,024–13,066 m vs `dry` 13,020–13,068 m; gained **0** deliveries and lost **21**; common-case trip delta averaged **+0.5 m** (`flood-gp` shorter 110×, longer 101×).

## 3. Fresh unseen Jayanagar test floods (288 new disjoint masks)

### Mean deliveries per 96-flood panel (5 seeds, averaged over 3 splits)

| Cap (m) | Attainable | `dry` | `flood` | `flood-revised` | `conventional` | **`flood-gp`** | `flood-wet75` | `flood-v1-gp` |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,340 | 703.3 | 638.7 | 629.3 | 632.6 | 657.3 | **647.7** | 629.7 | 648.2 |
| 11,210 | 703.3 | 678.9 | 668.3 | 664.2 | 658.0 | **690.9** | 668.5 | 692.5 |
| 13,070 | 703.3 | 697.0 | 696.4 | 689.5 | 659.7 | **694.3** | 696.1 | 694.2 |

### Paired comparisons across all 15 `(split, seed)` pairs per cap (and 45 total)

| Comparison | Cap (m) | Split 1 Δ | Split 2 Δ | Split 3 Δ | Mean Δ | Rate Δ (pp) | W / T / L |
|---|---:|---:|---:|---:|---:|---:|---:|
| `flood-gp` vs `dry` | 9,340 | +10.0 | +7.4 | +9.6 | +9.0 | +1.28 | 14 / 0 / 1 |
| `flood-gp` vs `dry` | 11,210 | +12.6 | +8.2 | +15.2 | +12.0 | +1.71 | 14 / 0 / 1 |
| `flood-gp` vs `dry` | 13,070 | +0.0 | -1.0 | -7.0 | -2.7 | -0.38 | 0 / 5 / 10 |
| **`flood-gp` vs `dry` (All caps)** | **All** | — | — | — | **+6.1** | **+0.87** | **28 / 5 / 12** |
| `flood-gp` vs `flood` | 9,340 | +17.8 | +17.6 | +19.8 | +18.4 | +2.62 | 15 / 0 / 0 |
| `flood-gp` vs `flood` | 11,210 | +14.4 | +17.8 | +35.6 | +22.6 | +3.21 | 14 / 0 / 1 |
| `flood-gp` vs `flood` | 13,070 | +0.0 | -0.2 | -6.0 | -2.1 | -0.29 | 0 / 9 / 6 |
| **`flood-gp` vs `flood` (All caps)** | **All** | — | — | — | **+13.0** | **+1.84** | **29 / 9 / 7** |
| `flood-gp` vs `flood-revised` | 9,340 | +12.2 | +13.0 | +20.2 | +15.1 | +2.15 | 14 / 0 / 1 |
| `flood-gp` vs `flood-revised` | 11,210 | +28.4 | +19.0 | +32.8 | +26.7 | +3.80 | 15 / 0 / 0 |
| `flood-gp` vs `flood-revised` | 13,070 | +4.8 | +12.0 | -2.4 | +4.8 | +0.68 | 8 / 5 / 2 |
| **`flood-gp` vs `flood-revised` (All caps)** | **All** | — | — | — | **+15.6** | **+2.21** | **37 / 5 / 3** |
| `flood-gp` vs `conventional` | 9,340 | -4.2 | -10.6 | -14.0 | -9.6 | -1.36 | 0 / 0 / 15 |
| `flood-gp` vs `conventional` | 11,210 | +31.0 | +24.6 | +43.2 | +32.9 | +4.68 | 15 / 0 / 0 |
| `flood-gp` vs `conventional` | 13,070 | +29.0 | +31.0 | +44.0 | +34.7 | +4.93 | 15 / 0 / 0 |
| **`flood-gp` vs `conventional` (All caps)** | **All** | — | — | — | **+19.3** | **+2.75** | **30 / 0 / 15** |
| `flood-wet75` vs `dry` | 9,340 | -7.8 | -9.2 | -10.2 | -9.1 | -1.29 | 0 / 5 / 10 |
| `flood-wet75` vs `dry` | 11,210 | -11.6 | -8.6 | -11.0 | -10.4 | -1.48 | 1 / 1 / 13 |
| `flood-wet75` vs `dry` | 13,070 | -0.6 | -1.0 | -1.0 | -0.9 | -0.12 | 0 / 3 / 12 |
| **`flood-wet75` vs `dry` (All caps)** | **All** | — | — | — | **-6.8** | **-0.96** | **1 / 9 / 35** |
| `flood-v1-gp` vs `dry` | 9,340 | +8.8 | +8.2 | +11.4 | +9.5 | +1.35 | 14 / 0 / 1 |
| `flood-v1-gp` vs `dry` | 11,210 | +13.2 | +11.4 | +16.0 | +13.5 | +1.92 | 15 / 0 / 0 |
| `flood-v1-gp` vs `dry` | 13,070 | +0.0 | -1.0 | -7.4 | -2.8 | -0.40 | 0 / 5 / 10 |
| **`flood-v1-gp` vs `dry` (All caps)** | **All** | — | — | — | **+6.7** | **+0.96** | **29 / 5 / 11** |

### `flood-gp` vs `dry` details (prepared metres & common-case trip lengths)

- **Cap 9,340 m:** `flood-gp` used 9,308–9,339 m vs `dry` 9,302–9,331 m; gained **178** deliveries and lost **43**; common-case trip delta averaged **+9.4 m** (`flood-gp` shorter 16×, longer 231×).
- **Cap 11,210 m:** `flood-gp` used 11,170–11,206 m vs `dry` 11,161–11,208 m; gained **227** deliveries and lost **47**; common-case trip delta averaged **+12.8 m** (`flood-gp` shorter 98×, longer 591×).
- **Cap 13,070 m:** `flood-gp` used 13,024–13,066 m vs `dry` 13,020–13,068 m; gained **0** deliveries and lost **40**; common-case trip delta averaged **-0.2 m** (`flood-gp` shorter 120×, longer 127×).

