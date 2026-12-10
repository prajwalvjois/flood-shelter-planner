"""Prepare and freeze input data for the two-city experiment."""

import hashlib
import json
import math
import os
import sys
import tempfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DISTRICT = ROOT / "district"
OUT = ROOT / "experiments" / "flood-splits-v1"
sys.path.insert(0, str(DISTRICT))

from prepare import CENTER, CORE, DEG, HALO, SOURCE, eligible, meters, prepare_map, projection, tags
from study import Footprints, LocalNetwork, MAX_BYPASS_M, scenarios
from audit import intersects
from benchmark import Random, ROUNDS, SEEDS

CITIES = ("velachery", "jayanagar")
SPLITS = (1, 2, 3)
RATIOS = (1.25, 1.50, 1.75)
RADII = (90, 150, 210)
JAYANAGAR_CENTER = (77.5840, 12.9290)
BBOX = [77.5721, 12.9174, 77.5959, 12.9406]
MAP_URL = "https://api.openstreetmap.org/api/0.6/map?bbox=77.5721,12.9174,77.5959,12.9406"
OVERPASS_URL = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
SNAPSHOT_AT = "2026-12-03T18:00:00Z"
OVERPASS_QUERY = (
    f'[out:xml][timeout:45][date:"{SNAPSHOT_AT}"];'
    'way["highway"](12.9174,77.5721,12.9406,77.5959);(._;>;);out body;'
)
RANKING = "max((immediatePracticeGain > 0, lengthWeightedMeanStrength, -addedMetres))"


def encode(value):
    return json.dumps(value, separators=(",", ":"), allow_nan=False).encode("utf-8")


def fingerprint(value):
    return hashlib.sha256(encode(value)).hexdigest()


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def save(path, value):
    save_bytes(path, encode(value))


def save_bytes(path, content):
    if path.exists() and path.read_bytes() == content:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(content)
    staged = Path(temp.name)
    try:
        os.replace(staged, path)
    finally:
        staged.unlink(missing_ok=True)


def map_dir(city):
    return DISTRICT if city == "velachery" else OUT / "maps" / city


def load_map(city):
    directory = map_dir(city)
    summary = OUT / "maps" / f"{city}.json"
    if summary.exists():
        assert sha(directory / "network.json") == read(summary)["hashes"]["network.json"]
    return LocalNetwork.load(directory / "network.json")


def lines(city):
    return [f["geometry"]["coordinates"] for f in read(map_dir(city) / "roads.geojson")["features"]]


def audit_geometry(source, data, geometry, provenance):
    root = ET.parse(source).getroot()
    nodes = {int(n.get("id")): (float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node")}
    segments = {}
    for way in root.findall("way"):
        if eligible(tags(way)):
            way_points = [nodes[int(n.get("ref"))] for n in way.findall("nd")]
            segments[int(way.get("id"))] = set(zip(way_points, way_points[1:]))
    features = geometry["features"]
    assert len(features) == len(data["roads"])
    for i, (road, feature) in enumerate(zip(data["roads"], features, strict=True)):
        points = list(map(tuple, feature["geometry"]["coordinates"]))
        assert feature["id"] == i
        assert all(feature["properties"][field] == value for field, value in road.items())
        for point, endpoint in ((points[0], road["u"]), (points[-1], road["v"])):
            assert point == tuple(data["coordinates"][endpoint]) == nodes[provenance["osmNodeIds"][endpoint]]
        assert road["length"] == max(1, round(sum(meters(a, b) for a, b in zip(points, points[1:]))))
        ways = feature["properties"]["osmWays"]
        assert all(any((a, b) in segments[w] or (b, a) in segments[w] for w in ways)
                   for a, b in zip(points, points[1:]))


def prepare():
    archived = read(DISTRICT / "design.json")
    legacy, geometry, provenance = prepare_map(DISTRICT / "velachery.osm", CENTER, SOURCE, "2026-12-03")
    for name, value in (("network.json", legacy), ("roads.geojson", geometry), ("provenance.json", provenance)):
        assert encode(value) == (DISTRICT / name).read_bytes(), name
    practice, test = scenarios(lines("velachery"))
    assert encode([practice, test]) == encode([archived["practice"], archived["test"]])
    audit_geometry(DISTRICT / "velachery.osm", legacy, geometry, provenance)

    directory = map_dir("jayanagar")
    snapshot, source = directory / "snapshot.osm", MAP_URL
    if not snapshot.is_file():
        snapshot, source = directory / "roads-snapshot.osm", OVERPASS_URL
    meta = ET.parse(snapshot).getroot().find("meta")
    retrieval = datetime.fromtimestamp(snapshot.stat().st_mtime, timezone.utc)
    old_provenance = directory / "provenance.json"
    if old_provenance.exists():
        saved = read(old_provenance)
        if saved["sha256"] == sha(snapshot):
            retrieval = datetime.fromisoformat(saved["retrievedUTC"])
    local_date = str(retrieval.astimezone(timezone(timedelta(hours=5, minutes=30))).date())
    data, geometry, provenance = prepare_map(snapshot, JAYANAGAR_CENTER, source, local_date)
    provenance.update(retrievedUTC=retrieval.isoformat(), boundingBoxWestSouthEastNorth=BBOX,
                      upstreamTimestamp=meta.get("osm_base") if meta is not None else None,
                      sourceFile=snapshot.name)
    if source == OVERPASS_URL:
        provenance.update(query=OVERPASS_QUERY, queryDateUTC=SNAPSHOT_AT,
                          sourceDecision="The main API response exceeded its 50,000-node limit. "
                          "The dated Overpass query retains highway ways in the same box and all their nodes.")
    audit_geometry(snapshot, data, geometry, provenance)
    for name, value in (("network.json", data), ("roads.geojson", geometry), ("provenance.json", provenance)):
        save(directory / name, value)

    for city in CITIES:
        directory = map_dir(city)
        net = LocalNetwork.load(directory / "network.json")
        base = net.base()
        source = read(directory / "provenance.json")
        base_m = net.used(base)
        caps = [10 * round(base_m * ratio / 10) for ratio in RATIOS]
        if city == "velachery":
            assert (base_m, caps) == (archived["baseM"], archived["capsM"])
        facilities = [net.depot, *net.shelters]
        center = source["centerLonLat"]
        distances, _ = net.routes(set(base))
        assert len(set(facilities)) == 9 and all(math.isfinite(distances[i]) for i in facilities)
        project = projection(center)
        assert all(max(map(abs, project(net.map["coordinates"][i]))) <= CORE for i in facilities)
        summary = dict(city=city, nodes=net.n, roads=len(net.all), center=center, baseM=base_m, caps=caps,
                       ratios=RATIOS, base=base, depot=net.depot, shelters=net.shelters,
                       facilitySourceIds=[source["osmNodeIds"][i] for i in facilities],
                       dryShelterDistancesM=[distances[i] for i in net.shelters],
                       initialBypassCount=[sum(1 for _ in net.bypasses(set(base), cap - base_m)) for cap in caps],
                       hashes={name: sha(directory / name)
                               for name in ("network.json", "roads.geojson", "provenance.json")})
        save(OUT / "maps" / f"{city}.json", summary)
        print(city, net.n, len(net.all), base_m, caps, flush=True)


def shuffle(items, seed):
    rng = Random(seed)
    for i in range(len(items) - 1, 0, -1):
        j = int(rng.draw() * (i + 1))
        items[i], items[j] = items[j], items[i]


def freeze_city(city, target):
    summary = read(OUT / "maps" / f"{city}.json")
    for name, expected in summary["hashes"].items():
        assert sha(map_dir(city) / name) == expected
    center = summary["center"]
    project = projection(center)
    mx = DEG * math.cos(math.radians(center[1]))
    geometry = lines(city)
    footprints = Footprints(geometry, project)
    projected = [[project(point) for point in line] for line in geometry]
    historical = city == "velachery"
    seen = set()
    if historical:
        archived = read(DISTRICT / "design.json")
        seen.update(tuple(event["closed"]) for role in ("practice", "test") for event in archived[role])
        assert len(seen) == 192
    limit = 320 if historical else 288
    streams = [Random(20261210 + number) for number in SPLITS]
    accepted = [[] for _ in SPLITS]
    counters = [dict(attempted=0, empty=0, duplicate=0) for _ in SPLITS]
    while any(len(group) < limit for group in accepted):
        for rng, group, count in zip(streams, accepted, counters, strict=True):
            if len(group) == limit:
                continue
            count["attempted"] += 1
            if count["attempted"] == 20000:
                print(f"{city} flood stream reached 20,000 proposals. Continuing with the same seed.", flush=True)
            if count["attempted"] >= 1_000_000:
                raise ValueError(f"Insufficient unique flood patterns for {city}")
            x, y = (2 * rng.draw() - 1) * CORE, (2 * rng.draw() - 1) * CORE
            radius = RADII[int(rng.draw() * len(RADII))]
            mask = footprints.mask(x, y, radius)
            if not mask:
                count["empty"] += 1
            elif mask in seen:
                count["duplicate"] += 1
            else:
                seen.add(mask)
                group.append(dict(proposalIndex=count["attempted"], center=[center[0] + x / mx, center[1] + y / DEG],
                                  radiusM=radius, closed=mask))
    entries = {}
    for number, group in zip(SPLITS, accepted, strict=True):
        shuffle(group, 20261220 + number)
        slices = [("practice", 96), ("comparison", 96)]
        if historical:
            slices.append(("validation", 32))
        slices.append(("final", 96))
        offset = 0
        for role, size in slices:
            events = group[offset:offset + size]
            for i, event in enumerate(events, start=1):
                event.update(id=f"{city}-{number}-{role}-{i:03d}", split=number, role=role,
                             mapSHA256=summary["hashes"]["network.json"])
                rebuilt = tuple(j for j, line in enumerate(projected)
                                if intersects(line, project(event["center"]), event["radiusM"]))
                assert rebuilt == event["closed"], event["id"]
            name = f"{number}-{role}.json"
            save(target / name, events)
            entries[name] = dict(count=len(events), sha256=sha(target / name))
            offset += size
        assert offset == limit
    assert len(seen) == len(SPLITS) * limit + (192 if historical else 0)
    save(target / "manifest.json", dict(mapHashes=summary["hashes"], roles=entries, counters=counters,
                                       proposalSeeds=[20261210 + i for i in SPLITS],
                                       shuffleSeeds=[20261220 + i for i in SPLITS]))
    print(city, len(SPLITS) * limit, "fresh audited masks", counters, flush=True)


def panel(city, split, role):
    directory = OUT / "splits" / city
    name = f"{split}-{role}.json"
    record = read(directory / "manifest.json")["roles"][name]
    assert sha(directory / name) == record["sha256"]
    events = read(directory / name)
    assert len(events) == record["count"]
    return events


def masks(events):
    return tuple(frozenset(event["closed"]) for event in events)


def frozen_rules():
    return dict(startingCommit="705cc235daa73fa9d366963eaee653ad30118860", cities=CITIES,
                jayanagarCenter=JAYANAGAR_CENTER, coreHalfWidthM=CORE, routingHalfWidthM=HALO,
                radiiM=RADII, maximumBypassM=MAX_BYPASS_M, capsAsBaseMultiples=RATIOS,
                growthSeeds=list(SEEDS), growthRounds=ROUNDS, ranking=RANKING,
                rankSHA256=fingerprint(RANKING))
