# Research paper (LaTeX, IEEE two-column)

**Overgrow and Prune: Flood-Aware *Physarum*-Inspired Planning of Relief Routes on Real Street Networks**

## Get the PDF on Overleaf

1. Go to overleaf.com, then choose **New Project → Upload Project**.
2. Upload `overleaf-upload.zip` from this folder.
3. Overleaf compiles `main.tex` with pdfLaTeX automatically, and the PDF appears on the right.

## Files

| File | What it is |
|---|---|
| `main.tex` | The paper |
| `refs.bib` | References (IEEE style) |
| `figures/*.pdf` | Vector figures, generated from the verified demo data |
| `figures/make_figures.py` | Regenerates the figures: `python -B paper/figures/make_figures.py` from the workspace root |

Every number in the paper comes from the locked results in `experiments/flood-splits-v1/` and `experiments/{velachery,jayanagar}-grow-prune-v1/`, through `final/data.json`. The figure script checks that every route it draws has the saved length.
