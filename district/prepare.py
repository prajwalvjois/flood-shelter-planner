"""Prepare the walk-free, two-way Velachery road graph from the saved OSM XML."""
import hashlib
import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path

import networkx as nx

HERE = Path(__file__).resolve().parent
CENTER = (80.221, 12.976)
R = 6371008.8
DEG = math.pi / 180 * R
MX = DEG * math.cos(math.radians(CENTER[1]))
CORE = 1000  # half-width in metres
HALO = 1280
SOURCE = "https://api.openstreetmap.org/api/0.6/map?bbox=80.2090,12.9643,80.2330,12.9877"
STREETS = {"primary", "secondary", "tertiary", "unclassified", "residential", "living_street",
           "primary_link", "secondary_link", "tertiary_link"}
PUBLIC = {"yes", "designated", "permissive"}


def projection(center):
    mx = DEG * math.cos(math.radians(center[1]))

    def project(point):
        return (point[0] - center[0]) * mx, (point[1] - center[1]) * DEG

    return project


xy = projection(CENTER)


def meters(a, b):
    lon, lat = map(math.radians, a)
    end_lon, end_lat = map(math.radians, b)
    h = math.sin((end_lat-lat)/2)**2 + math.cos(lat)*math.cos(end_lat)*math.sin((end_lon-lon)/2)**2
    return 2 * R * math.asin(math.sqrt(h))


def tags(el):
    return {t.get("k"): t.get("v") for t in el.findall("tag")}


def permitted(t):
    if any(k.endswith(":conditional") or k in {"vehicle:forward", "vehicle:backward",
           "motor_vehicle:forward", "motor_vehicle:backward", "motorcar:forward", "motorcar:backward"}
           for k in t):
        return False
    return all(t.get(k, "yes") in PUBLIC for k in ("access", "vehicle", "motor_vehicle", "motorcar"))


def eligible(t):
    return (t.get("highway") in STREETS and permitted(t) and t.get("area") != "yes"
            and all(v in {"no", "false", "0"} for k, v in t.items()
                    if k in {"oneway", "oneway:vehicle", "oneway:motor_vehicle", "oneway:motorcar"})
            and t.get("junction") not in {"roundabout", "circular"})


def write(name, data):
    (HERE / name).write_text(json.dumps(data, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def prepare_map(source, center, source_url, retrieved_date):
    project = projection(center)
    root = ET.parse(source).getroot()
    if root.tag != "osm":
        raise ValueError("Expected an OSM XML snapshot")
    points, blocked = {}, set()
    source_nodes = set()
    for n in root.findall("node"):
        u = int(n.get("id"))
        source_nodes.add(u)
        p = float(n.get("lon")), float(n.get("lat"))
        if max(map(abs, project(p))) > HALO:
            continue
        points[u] = p
        t = tags(n)
        if not permitted(t) or t.get("barrier") not in {None, "no", "cattle_grid", "entrance"}:
            blocked.add(u)
    graph = nx.Graph()
    eligible_ways = 0
    for way in root.findall("way"):
        t = tags(way)
        if not eligible(t):
            continue
        eligible_ways += 1
        nodes = [int(n.get("ref")) for n in way.findall("nd")]
        if any(node not in source_nodes for node in nodes):
            raise ValueError(f"Missing node referenced by eligible OSM way {way.get('id')}")
        for a, b in zip(nodes, nodes[1:]):
            if (a in points and b in points and a not in blocked and b not in blocked
                    and a != b and points[a] != points[b]):
                graph.add_edge(a, b, way=int(way.get("id")), length=meters(points[a], points[b]))
    components = sorted(nx.connected_components(graph), key=lambda c: (-len(c), min(c)))
    if not components:
        raise ValueError("No eligible two-way street component")
    connected = graph.subgraph(components[0])
    junctions = sorted(u for u, degree in connected.degree if degree != 2)
    interior = [u for u in junctions if connected.degree[u] >= 3 and max(map(abs, project(points[u]))) <= CORE]
    if len(interior) < 9:
        raise ValueError("The eligible component needs at least nine interior junctions")
    # Distribute facilities within the actual eligible component before generating floods.
    depot = min(interior, key=lambda u: (math.hypot(*project(points[u])), u))
    facilities = [depot]
    separation = []
    nearest = dict.fromkeys(interior, math.inf)
    for _ in range(8):
        d = nx.single_source_dijkstra_path_length(connected, facilities[-1], weight="length")
        nearest = {u:min(dist, d[u]) for u,dist in nearest.items()}
        shelter = max(interior, key=lambda u: (nearest[u], -u))
        separation.append(round(nearest[shelter]))
        facilities.append(shelter)
    indices = {u:i for i, u in enumerate(junctions)}
    seen, roads, features = set(), [], []
    for a in junctions:
        for b in sorted(connected[a]):
            if (a,b) in seen:
                continue
            chain = [a, b]
            while chain[-1] not in indices:
                current = chain[-1]
                chain.append(next(u for u in connected[current] if u != chain[-2]))
            for u, v in zip(chain, chain[1:]):
                seen.update(((u,v), (v,u)))
            if chain[0] == chain[-1]:
                continue  # positive-length loop returning to the very same junction
            edges = [connected[u][v] for u, v in zip(chain, chain[1:])]
            length = max(1, round(sum(e["length"] for e in edges)))
            road = dict(u=indices[a], v=indices[chain[-1]], length=length)
            features.append(dict(type="Feature", id=len(roads), properties=dict(**road,
                osmWays=list(dict.fromkeys(e["way"] for e in edges))),
                geometry=dict(type="LineString", coordinates=[points[u] for u in chain])))
            roads.append(road)
    net = dict(coordinates=[points[u] for u in junctions], roads=roads,
               depot=indices[facilities[0]], shelters=[indices[s] for s in facilities[1:]])
    # Compare buffered and unbuffered dry routes on the source segments.
    core = connected.subgraph(u for u in connected if max(map(abs, project(points[u]))) <= CORE)
    def distances(g):
        d = nx.single_source_dijkstra_path_length(g, facilities[0], weight="length")
        return [round(d[s]) if s in d else None for s in facilities[1:]]
    manifest = dict(source=source_url, retrievedLocalDate=retrieved_date,
        attribution="© OpenStreetMap contributors", license="https://www.openstreetmap.org/copyright",
        sha256=hashlib.sha256(source.read_bytes()).hexdigest(), centerLonLat=center,
        coreHalfWidthM=CORE, routingHalfWidthM=HALO, eligibleSourceWays=eligible_ways,
        eligibleRawSegments=graph.number_of_edges(), components=len(components),
        largestComponentSegments=connected.number_of_edges(), eligibleRawNodes=len(graph),
        largestComponentRawNodes=len(connected), modelNodes=len(junctions), modelRoads=len(roads),
        osmNodeIds=junctions, depotSnapM=round(math.hypot(*project(points[depot]))),
        facilitySeparationAtSelectionM=separation, coreOnlyTripsM=distances(core),
        bufferedTripsM=distances(connected), totalMappedLengthM=sum(r["length"] for r in roads))
    return net, dict(type="FeatureCollection", features=features), manifest


def prepare():
    net, geometry, manifest = prepare_map(HERE / "velachery.osm", CENTER, SOURCE, "2026-12-03")
    write("network.json", net)
    write("roads.geojson", geometry)
    write("provenance.json", manifest)
    print({k:v for k,v in manifest.items() if k not in {"osmNodeIds", "source"}})


if __name__ == "__main__":
    prepare()
