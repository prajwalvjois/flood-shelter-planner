"""Generate the paper's figures from final/data.json (the verified demo bundle).

Run from the workspace root:  python -B paper/figures/make_figures.py
"""

import heapq
import json
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
from matplotlib.lines import Line2D
from matplotlib.patches import Circle

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
D = json.loads((ROOT / "final" / "data.json").read_text(encoding="utf-8"))

MOULD = "#d28e05"
BASE = "#2b3440"
NET = "#c9ced4"
BG = "#e9ecef"
OTHER = "#6a4ce2"
ROUTE = "#00a888"
CLOSED = "#d63b3c"
WATER = "#338ced"
GREY = "#8a96a3"
plt.rcParams.update({"font.family": "serif", "font.size": 8, "axes.titlesize": 8.5, "pdf.fonttype": 42})
LETTER = "ABCDEFGH"


def segs(flat):
    return [(flat[k], flat[k + 1]) for k in range(0, len(flat), 2)]


def draw_lines(ax, lines, **kw):
    ax.add_collection(LineCollection(lines, capstyle="round", joinstyle="round", **kw))


def base_map(ax, c, bg=True, net=True):
    if bg:
        draw_lines(ax, [segs(f) for f in c["background"]["streets"]], colors=BG, linewidths=0.35, zorder=0)
        draw_lines(ax, [segs(f) for f in c["background"]["major"]], colors="#dde1e5", linewidths=0.9, zorder=0)
    if net:
        draw_lines(ax, [segs(r[3]) for r in c["roads"]], colors=NET, linewidths=0.45, zorder=1)
    ax.set_aspect("equal")
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(False)


def roads(ax, c, ids, color, lw, z, **kw):
    draw_lines(ax, [segs(c["roads"][i][3]) for i in ids], colors=color, linewidths=lw, zorder=z, **kw)


def facilities(ax, c, size=1.0, labels=True, highlight=None, miss=None):
    for i, n in enumerate(c["shelters"]):
        x, y = c["nodes"][n]
        ec = CLOSED if miss == i else (ROUTE if highlight == i else BASE)
        ax.add_patch(Circle((x, y), 46 * size, facecolor="white", edgecolor=ec, lw=1.1 if ec != BASE else 0.8, zorder=6))
        if labels:
            ax.text(x, y, LETTER[i], ha="center", va="center", fontsize=4.6 * size, fontweight="bold", zorder=7, clip_on=True)
    x, y = c["nodes"][c["depot"]]
    ax.add_patch(plt.Rectangle((x - 30 * size, y - 30 * size), 60 * size, 60 * size, facecolor=BASE, edgecolor="white", lw=0.6, zorder=6))


def frame(ax, c, ids=None, pad=120, nodes=True):
    xs, ys = [], []
    for i in (ids if ids is not None else range(len(c["roads"]))):
        f = c["roads"][i][3]
        xs += f[0::2]; ys += f[1::2]
    if nodes:
        for n in [c["depot"], *c["shelters"]]:
            xs.append(c["nodes"][n][0]); ys.append(c["nodes"][n][1])
    ax.set_xlim(min(xs) - pad, max(xs) + pad); ax.set_ylim(min(ys) - pad, max(ys) + pad)


def scalebar(ax, metres=500):
    x0, x1 = ax.get_xlim(); y0, y1 = ax.get_ylim()
    x, y = x0 + 0.05 * (x1 - x0), y0 + 0.05 * (y1 - y0)
    ax.plot([x, x + metres], [y, y], color=BASE, lw=1.2, solid_capstyle="butt", zorder=8)
    ax.text(x + metres / 2, y + 0.018 * (y1 - y0), f"{metres} m", ha="center", va="bottom", fontsize=6, zorder=8)


def save(fig, name):
    fig.savefig(OUT / name, bbox_inches="tight", pad_inches=0.02)
    plt.close(fig)
    print("wrote", name)


def shortest(c, allowed):
    adj = [[] for _ in c["nodes"]]
    for i, (u, v, L, _) in enumerate(c["roads"]):
        if i in allowed:
            adj[u].append((v, i, L)); adj[v].append((u, i, L))
    dist, prev = {c["depot"]: 0}, {}
    q = [(0, c["depot"])]
    while q:
        d, u = heapq.heappop(q)
        if d != dist[u]:
            continue
        for v, e, L in adj[u]:
            if d + L < dist.get(v, math.inf):
                dist[v], prev[v] = d + L, (u, e)
                heapq.heappush(q, (d + L, v))
    return dist, prev


def path_to(c, prev, node):
    out = []
    while node != c["depot"]:
        node, e = prev[node]
        out.append(e)
    return out[::-1]


def fig_maps():
    fig, axes = plt.subplots(1, 2, figsize=(7.0, 3.3))
    for ax, key in zip(axes, ("velachery", "jayanagar")):
        c = D["cities"][key]
        base_map(ax, c)
        roads(ax, c, c["base"], BASE, 1.3, 3)
        facilities(ax, c)
        frame(ax, c, pad=60)
        ax.set_title(f"{c['label']}\n{len(c['nodes'])} junctions, {len(c['roads'])} road links, base {c['baseM']:,} m")
        scalebar(ax)
    handles = [Line2D([], [], color=NET, lw=1, label="Eligible street network"),
               Line2D([], [], color=BASE, lw=1.6, label="Base: shortest dry routes"),
               Line2D([], [], marker="s", color="w", markerfacecolor=BASE, ms=6, label="Depot"),
               Line2D([], [], marker="o", color="w", markeredgecolor=BASE, ms=6, label="Shelters A–H")]
    fig.legend(handles=handles, loc="lower center", ncol=4, frameon=False, bbox_to_anchor=(0.5, -0.04))
    save(fig, "fig_maps.pdf")


def tube_widths(strength, smax):
    return [0.15 + 2.6 * math.sqrt(min(1, s / smax)) for s in strength]


def fig_growth():
    c = D["cities"]["jayanagar"]
    fr = c["growth"]["frames"]
    last = sorted(fr[-1]["s"])
    smax = last[int(len(last) * 0.985)]
    picks = [next(f for f in fr if f["round"] >= 200), next(f for f in fr if f["round"] >= 2000 and f["flood"] >= 0), fr[-1]]
    fig, axes = plt.subplots(1, 3, figsize=(7.0, 2.6))
    for ax, f in zip(axes, picks):
        base_map(ax, c, net=False)
        lw = tube_widths(f["s"], smax)
        alpha = [min(1, 0.15 + 0.85 * math.sqrt(min(1, s / smax))) for s in f["s"]]
        cols = [matplotlib.colors.to_rgba(MOULD, a) for a in alpha]
        draw_lines(ax, [segs(r[3]) for r in c["roads"]], colors=cols, linewidths=lw, zorder=2)
        if f["flood"] >= 0:
            pf = c["growth"]["practiceFloods"][f["flood"]]
            ax.add_patch(Circle(pf["c"], pf["r"], facecolor=WATER, alpha=0.22, edgecolor=WATER, lw=0.8, ls="--", zorder=4))
        facilities(ax, c, size=0.9, labels=False)
        frame(ax, c, pad=40)
        state = "practice flood" if f["flood"] >= 0 else "dry round"
        ax.set_title(f"Round {f['round']:,} ({state})" if f is not fr[-1] else f"Round {f['round']:,} (final)")
    save(fig, "fig_growth.pdf")


def fig_prune():
    c = D["cities"]["jayanagar"]
    pd = c["prune"][1]
    flat = lambda bs: [e for b in bs for e in b]
    dead1 = set(flat(pd["pruned"]))
    dead2 = set(flat(pd["pruned"] + pd["repruned"] + pd["trimmed"]))
    over = flat(pd["overgrown"])
    after = [e for e in over if e not in dead1]
    kept = [e for e in over if e not in dead2]
    final = kept + flat(pd["refill"])
    used = lambda ids: sum(c["roads"][e][2] for e in ids)
    panels = [
        ("(a) Overgrow", [(over, MOULD, 1.4, None)], c["baseM"] + used(over)),
        ("(b) Withdraw dead tubes", [(after, MOULD, 1.4, None), (sorted(dead1), CLOSED, 1.2, (0, (1.5, 1.5)))], c["baseM"] + used(after)),
        ("(c) Trim + refill: final", [(kept, MOULD, 1.4, None), (flat(pd["refill"]), "#f2b53a", 1.8, None)], pd["finalM"]),
    ]
    fig, axes = plt.subplots(1, 3, figsize=(7.0, 2.75))
    for ax, (title, layers, metres) in zip(axes, panels):
        base_map(ax, c)
        roads(ax, c, c["base"], BASE, 1.0, 3)
        for ids, col, lw, ls in layers:
            roads(ax, c, ids, col, lw, 4, linestyles=ls or "solid")
        facilities(ax, c, size=0.9, labels=False)
        frame(ax, c, c["base"] + over, pad=60)
        ax.set_title(f"{title}: {metres:,} m", fontsize=7.5)
    save(fig, "fig_prune.pdf")
    return dict(overgrown=pd["overgrownM"], pruned=len(pd["pruned"]), prunedM=used(flat(pd["pruned"])),
                trimmed=len(pd["trimmed"]), final=pd["finalM"], nOver=len(pd["overgrown"]))


def fig_flood(city="velachery", cap_i=1, flood_i=33, shelter=2):
    c = D["cities"][city]
    cap = c["caps"][cap_i]
    fl = c["test"]["floods"][flood_i]
    closed = set(fl["closed"])
    allr = set(range(len(c["roads"])))
    node = c["shelters"][shelter]
    fig, axes = plt.subplots(1, 2, figsize=(7.0, 3.0))
    info = {}
    full_d, full_p = shortest(c, allr - closed)
    for ax, key, col, name in zip(axes, (f"dry@{cap}", f"flood-gp@{cap}"), (OTHER, MOULD), ("2012 slime-mould method", "Ours: flood-aware overgrow-and-prune")):
        plan = set(c["base"]) | set(c["plans"][key]["extra"])
        base_map(ax, c)
        roads(ax, c, c["base"], BASE, 1.1, 3)
        roads(ax, c, c["plans"][key]["extra"], col, 1.3, 3)
        ax.add_patch(Circle(fl["c"], fl["r"], facecolor=WATER, alpha=0.18, edgecolor=WATER, lw=0.8, zorder=4))
        roads(ax, c, sorted(closed), CLOSED, 1.0, 5)
        dist, prev = shortest(c, plan - closed)
        idx = flood_i * len(c["shelters"]) + shelter
        saved = c["test"]["metres"][key][idx]
        if node in dist:
            assert dist[node] == saved
            roads(ax, c, path_to(c, prev, node), ROUTE, 2.6, 6)
            status = f"reaches Shelter {LETTER[shelter]} in {dist[node]:,} m"
            miss = None
        else:
            assert saved is None
            roads(ax, c, path_to(c, full_p, node), "black", 1.0, 6, linestyles=(0, (3, 2)))
            status = f"misses Shelter {LETTER[shelter]} (open route of {full_d[node]:,} m existed)"
            miss = shelter
        info[key] = dist.get(node)
        facilities(ax, c, size=1.1, highlight=shelter, miss=miss)
        xs = [fl["c"][0] - fl["r"], fl["c"][0] + fl["r"], c["nodes"][node][0], c["nodes"][c["depot"]][0]]
        ys = [fl["c"][1] - fl["r"], fl["c"][1] + fl["r"], c["nodes"][node][1], c["nodes"][c["depot"]][1]]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        h = max(max(xs) - min(xs), max(ys) - min(ys)) * 0.75 + 220
        ax.set_xlim(cx - h, cx + h); ax.set_ylim(cy - h * 0.82, cy + h * 0.82)
        ax.set_title(f"{name}\n{status}")
        scalebar(ax, 200)
    handles = [Line2D([], [], color=BASE, lw=1.4, label="Base routes"), Line2D([], [], color=OTHER, lw=1.4, label="2012 backups"),
               Line2D([], [], color=MOULD, lw=1.4, label="Our backups"), Line2D([], [], color=CLOSED, lw=1.2, label="Flooded road"),
               Line2D([], [], color=ROUTE, lw=2.4, label="Truck route"), Line2D([], [], color="black", lw=1, ls=(0, (3, 2)), label="Open route the plan missed")]
    fig.legend(handles=handles, loc="lower center", ncol=6, frameon=False, bbox_to_anchor=(0.5, 0.06), fontsize=6.5)
    save(fig, "fig_flood.pdf")
    return dict(flood=flood_i + 1, radius=fl["r"], closed=len(closed), cap=cap, ours=info[f"flood-gp@{cap}"], missedRoute=full_d[node])


NAMES = {"flood-gp": "Ours (flood-aware overgrow-and-prune)", "dry": "2012 slime mould (Original dry)", "flood": "Flood-aware v1",
         "flood-revised": "Flood-aware v2 (revised)", "conventional": "Conventional greedy"}
MARK = {"dry": "o", "flood": "s", "flood-revised": "D", "conventional": "^", "flood-gp": "o"}


def fig_rates(role="fresh-test"):
    fig, axes = plt.subplots(1, 2, figsize=(7.0, 2.6))
    for ax, key in zip(axes, ("velachery", "jayanagar")):
        c = D["cities"][key]
        r = c["results"][role]
        xs = range(len(r["caps"]))
        for p in ("dry", "flood", "flood-revised", "conventional", "flood-gp"):
            ours = p == "flood-gp"
            ax.plot(xs, r["rates"][p], marker=MARK[p], ms=6 if ours else 4, lw=2.2 if ours else 0.9,
                    color=MOULD if ours else GREY, mfc=MOULD if ours else "white", mec=MOULD if ours else "#5b6672",
                    zorder=5 if ours else 3, label=NAMES[p])
            if ours:
                for x, v in zip(xs, r["rates"][p]):
                    ax.annotate(f"{v:.1f}%", (x, v), textcoords="offset points", xytext=(0, 6), ha="center", fontsize=6.5, color="#8a5d00", fontweight="bold")
        ax.set_xticks(list(xs), [f"{cap:,} m\n({m}× base)" for cap, m in zip(r["caps"], ("1.25", "1.5", "1.75"))])
        ax.set_ylabel("Attainable deliveries made (%)")
        ax.set_title(f"{NAMES_CITY[key]}: {r['floods']} unseen floods")
        ax.grid(axis="y", color="#e3e6ea", lw=0.6); ax.set_axisbelow(True)
        for s in ("top", "right"):
            ax.spines[s].set_visible(False)
        ax.set_xlim(-0.3, 2.3)
    h, l = axes[0].get_legend_handles_labels()
    order = [4, 0, 1, 2, 3]
    fig.legend([h[i] for i in order], [l[i] for i in order], loc="lower center", ncol=5, frameon=False, bbox_to_anchor=(0.5, -0.1), fontsize=6.5)
    save(fig, f"fig_rates_{role}.pdf")


NAMES_CITY = {"velachery": "Velachery, Chennai", "jayanagar": "Jayanagar, Bengaluru"}


def fig_wtl(role="fresh-test"):
    rows = []
    for key in ("velachery", "jayanagar"):
        h2h = D["cities"][key]["results"][role]["headToHead"]
        for opp in ("dry", "flood", "flood-revised", "conventional"):
            t = [sum(x[k] for x in h2h[opp]) for k in ("win", "tie", "loss")]
            delta = sum(x["delta"] for x in h2h[opp]) / 3
            rows.append((f"{NAMES_CITY[key].split(',')[0]} · vs {NAMES[opp].split(' (')[0]}", t, delta))
    fig, ax = plt.subplots(figsize=(3.45, 2.7))
    for i, (label, (w, t, l), delta) in enumerate(rows[::-1]):
        left = 0
        for v, col in ((w, ROUTE), (t, "#b9c0c8"), (l, CLOSED)):
            if v:
                ax.barh(i, v, left=left, color=col, height=0.66, edgecolor="white", lw=0.8)
                if v >= 4:
                    ax.text(left + v / 2, i, str(v), ha="center", va="center", fontsize=6, color="white" if col != "#b9c0c8" else BASE, fontweight="bold")
                left += v
        ax.text(46, i, f"{delta:+.1f}", va="center", fontsize=6.3)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows[::-1]], fontsize=6.3)
    ax.set_xlim(0, 51); ax.set_xticks([0, 15, 30, 45])
    ax.set_xlabel("Paired runs (of 45): ours won / tied / lost")
    ax.text(46, len(rows) - 0.35, "Δ/run", fontsize=6.3, fontweight="bold")
    for s in ("top", "right", "left"):
        ax.spines[s].set_visible(False)
    ax.tick_params(axis="y", length=0)
    save(fig, f"fig_wtl_{role}.pdf")


if __name__ == "__main__":
    fig_maps()
    fig_growth()
    print("prune facts:", fig_prune())
    print("flood facts:", fig_flood())
    fig_rates("fresh-test"); fig_rates("final")
    fig_wtl("fresh-test")
