"""Check street geometry, simulated flood footprints, facility access and edge effects."""
import json
import math
import xml.etree.ElementTree as ET

import networkx as nx

from prepare import CORE, HERE, eligible, meters, tags, xy
from study import digest


def read(name):
    return json.loads((HERE/name).read_text(encoding="utf-8"))


def intersects(line, center, radius):
    x,y = center
    for (a,b),(c,d) in zip(line,line[1:]):
        dx,dy = c-a,d-b
        fraction = max(0, min(1, ((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
        if math.hypot(x-a-fraction*dx,y-b-fraction*dy) <= radius:
            return True
    return False


def verify():
    p, net, cfg = read("provenance.json"), read("network.json"), read("design.json")
    data, features = read("experiment.json"), read("roads.geojson")["features"]
    assert digest("velachery.osm") == p["sha256"]
    assert digest("design.json") == data["locality"]["designSHA256"]
    assert digest("network.json") == cfg["networkSHA256"] and digest("roads.geojson") == cfg["geometrySHA256"]
    for k,v in net.items():
        assert data[k] == v
    assert len(net["shelters"]) == len(set(net["shelters"])) == 8 and net["depot"] not in net["shelters"]
    root = ET.parse(HERE/"velachery.osm").getroot()
    coords = {int(n.get("id")):(float(n.get("lon")),float(n.get("lat"))) for n in root.findall("node")}
    source_segments = {}
    for w in root.findall("way"):
        if eligible(tags(w)):
            pts = [coords[int(n.get("ref"))] for n in w.findall("nd")]
            source_segments[int(w.get("id"))] = set(zip(pts,pts[1:])) | set(zip(pts[1:],pts))
    lines = []
    core_edges = set()
    assert len(features) == len(net["roads"]) == len(data["locality"]["geometry"])
    for i, (road, feature) in enumerate(zip(net["roads"], features)):
        u,v = road["u"],road["v"]
        line = feature["geometry"]["coordinates"]
        assert feature["id"] == i and data["locality"]["geometry"][i] == line
        assert all(feature["properties"][k] == v for k,v in road.items())
        assert line[0] == net["coordinates"][u] and line[-1] == net["coordinates"][v]
        assert tuple(line[0]) == coords[p["osmNodeIds"][u]] and tuple(line[-1]) == coords[p["osmNodeIds"][v]]
        assert round(sum(meters(a,b) for a,b in zip(line,line[1:]))) == road["length"]
        ways = feature["properties"]["osmWays"]
        assert all(any((tuple(a),tuple(b)) in source_segments[w] for w in ways) for a,b in zip(line,line[1:]))
        lines.append([xy(pt) for pt in line])
        if all(max(map(abs, pt)) <= CORE for pt in lines[-1]):
            core_edges.add(i)
    assert set(map(tuple,data["practice"])).isdisjoint(map(tuple,data["test"]))
    for split in ("practice","test"):
        assert len(cfg[split]) == len(set(map(tuple, data[split]))) == 96
        for record, mask, circle in zip(cfg[split], data[split], data["locality"]["footprints"][split], strict=True):
            assert circle == {k:record[k] for k in ("center","radiusM")}
            center = xy(record["center"])
            expected = [i for i,line in enumerate(lines) if intersects(line, center, record["radiusM"])]
            assert mask == record["closed"] == expected
    def distances(ids, mask):
        g = nx.MultiGraph()
        g.add_nodes_from(range(len(net["coordinates"])))
        for i in ids.difference(mask):
            road = net["roads"][i]
            g.add_edge(road["u"],road["v"],weight=road["length"])
        d = nx.single_source_dijkstra_path_length(g, net["depot"])
        return [d.get(s,math.inf) for s in net["shelters"]]
    all_ids = set(range(len(lines)))
    assert all(math.isfinite(d) for d in distances(all_ids,[]))
    rescued = shorter = attainable = 0
    for mask in data["test"]:
        full, core = distances(all_ids,mask), distances(core_edges,mask)
        attainable += sum(map(math.isfinite,full))
        for a,b in zip(full,core):
            assert a <= b
            rescued += math.isfinite(a) and math.isinf(b)
            shorter += a < b < math.inf
    assert attainable == data["attainable"]
    for seed in data["seeds"]:
        for s in net["shelters"]:
            frames = data["replay"][str(seed)][str(s)]
            assert len(frames)==11 and all(a["round"]<b["round"] for a,b in zip(frames,frames[1:]))
            for f in frames:
                assert f["shelter"] == s and len(f["before"]) == len(f["after"]) == len(lines)
                if f["flow"] is None:
                    assert f["before"] == f["after"]
                elif f["practice"] >= 0:
                    assert all(f["flow"][e] == 0 for e in data["practice"][f["practice"]])
    print(f"{len(lines)} road geometries matched OSM segments and rounded lengths. "
          f"192 footprint masks and 440 replay frames passed. Full map attained {attainable}/768.")
    print(f"Buffer compared with core alone: {rescued} additional reachable cases, "
          f"{shorter} shorter trips among cases reachable on both.")


if __name__ == "__main__":
    verify()
