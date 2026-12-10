# Ablation: overgrow-and-prune on the original dry mould (`dry-gp`)

`dry-gp` = 2012-style dry slime-mould growth (no floods while growing) + the same overgrow-and-prune selection as `flood-gp`. Pruning still tests roads against each split's practice floods.

Run after the main results were locked (tag `v2.0-results-locked`); it does not change any earlier result.

## Velachery

### practice floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 8,750 | 88.6% | 90.3% | 93.5% | 93.3% | 93.2% |
| 10,500 | 94.8% | 94.9% | 96.4% | 96.5% | 95.9% |
| 12,250 | 95.5% | 96.4% | 96.9% | 96.9% | 96.8% |

Mean attainable deliveries per panel: 673.0

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | +1.9 | 29 / 10 / 6 |
| `dry-gp` vs `dry` | +15.8 | 45 / 0 / 0 |
| `flood-gp` vs `dry` | +17.7 | 45 / 0 / 0 |
| `flood-v1-gp` vs `dry-gp` | +1.7 | 25 / 14 / 6 |

### final floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 8,750 | 90.8% | 91.6% | 92.9% | 93.3% | 92.6% |
| 10,500 | 95.0% | 95.3% | 96.0% | 96.2% | 95.7% |
| 12,250 | 95.6% | 96.1% | 96.4% | 96.3% | 96.3% |

Mean attainable deliveries per panel: 667.7

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | +1.5 | 20 / 5 / 20 |
| `dry-gp` vs `dry` | +7.1 | 33 / 12 / 0 |
| `flood-gp` vs `dry` | +8.6 | 35 / 4 / 6 |
| `flood-v1-gp` vs `dry-gp` | +2.7 | 17 / 17 / 11 |

### fresh-test floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 8,750 | 91.6% | 90.4% | 92.6% | 92.5% | 92.0% |
| 10,500 | 94.7% | 94.6% | 95.5% | 95.6% | 95.2% |
| 12,250 | 95.4% | 95.5% | 96.0% | 95.8% | 96.0% |

Mean attainable deliveries per panel: 693.7

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | +2.0 | 32 / 2 / 11 |
| `dry-gp` vs `dry` | +3.5 | 37 / 6 / 2 |
| `flood-gp` vs `dry` | +5.5 | 43 / 1 / 1 |
| `flood-v1-gp` vs `dry-gp` | +1.6 | 25 / 6 / 14 |

## Jayanagar

### practice floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 9,340 | 92.5% | 90.6% | 94.4% | 94.5% | 94.8% |
| 11,210 | 97.1% | 95.8% | 98.7% | 98.7% | 98.7% |
| 13,070 | 98.7% | 98.7% | 99.3% | 99.3% | 99.3% |

Mean attainable deliveries per panel: 711.3

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | -0.9 | 5 / 31 / 9 |
| `dry-gp` vs `dry` | +10.6 | 40 / 5 / 0 |
| `flood-gp` vs `dry` | +9.7 | 40 / 5 / 0 |
| `flood-v1-gp` vs `dry-gp` | -0.7 | 5 / 31 / 9 |

### final floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 9,340 | 91.2% | 89.3% | 92.9% | 93.0% | 93.7% |
| 11,210 | 97.2% | 95.8% | 99.0% | 98.9% | 99.0% |
| 13,070 | 99.4% | 99.2% | 99.2% | 99.2% | 99.3% |

Mean attainable deliveries per panel: 678.7

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | -2.3 | 1 / 20 / 24 |
| `dry-gp` vs `dry` | +9.6 | 30 / 10 / 5 |
| `flood-gp` vs `dry` | +7.3 | 30 / 0 / 15 |
| `flood-v1-gp` vs `dry-gp` | -2.2 | 3 / 18 / 24 |

### fresh-test floods: attainable-delivery rate (mean of 5 seeds x 3 splits)

| Cap (m) | `dry` | `flood` | `flood-gp` | `flood-v1-gp` | `dry-gp` |
|---:|---:|---:|---:|---:|---:|
| 9,340 | 90.8% | 89.5% | 92.1% | 92.2% | 92.8% |
| 11,210 | 96.5% | 95.0% | 98.2% | 98.5% | 98.6% |
| 13,070 | 99.1% | 99.0% | 98.7% | 98.7% | 99.0% |

Mean attainable deliveries per panel: 703.3

| Comparison | Mean delivery Δ per run | W / T / L (45 pairs) |
|---|---:|---:|
| `flood-gp` vs `dry-gp` | -3.1 | 7 / 14 / 24 |
| `dry-gp` vs `dry` | +9.2 | 28 / 8 / 9 |
| `flood-gp` vs `dry` | +6.1 | 28 / 5 / 12 |
| `flood-v1-gp` vs `dry-gp` | -2.4 | 9 / 19 / 17 |

