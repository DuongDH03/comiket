"""Build data/venue/tokyo-big-sight.context.json: the quiet basemap around the venue.

The venue file (build_venue.py) holds the halls; this file holds what is *around*
them so people can orient themselves: land and water (Tokyo Bay, the canals),
parks, roads by class, the walking decks, the elevated Yurikamome line, the
stations with their entrances, faint surrounding buildings and a few landmark
labels (Ariake Garden, TFT, the Ariake Park Building, ...).

Usage (from repo root; raw downloads stay OUTSIDE the repo, never commit them):
    python -I tools/venue/build_context.py fetch <raw-dir>
        downloads TILES from https://api.openstreetmap.org/api/0.6/map.json
        (generic User-Agent, one request per tile, well under the 50,000-node limit)
    python -I tools/venue/build_context.py build <raw-dir> \\
        data/venue/tokyo-big-sight.venue.json data/venue/tokyo-big-sight.context.json

Coordinates use the venue file's local metric frame (x = metres east, y = metres
south, origin and scale read from the venue JSON), so the app never sees lat/lng.

What it does:
  * land  = OSM place=island polygons (Ariake and its neighbours are landfill
            islands, so their outlines ARE the coastline, complete and closed);
            water = the data rectangle minus land, plus natural=water polygons
            (有明西運河, 有明南運河) drawn on top. Tokyo Bay itself is a huge
            multipolygon we can't (and needn't) assemble.
  * roads   classed major / minor / service / foot / deck (elevated or bridged
            footways: the decks people actually walk from the stations);
            sidewalks are dropped (the road line already says "street here").
  * rail    only the elevated Yurikamome main line (bridge=viaduct or layer >= 1,
            no service=yard depot spurs). The
            Rinkai line is underground here: its station is shown, not its track.
  * stations railway=station nodes in the rectangle, with railway=*entrance
            nodes within 140 m attached to the nearest one.
  * every polygon is clipped to the rectangle (Sutherland-Hodgman), every line
            split at it (Liang-Barsky), simplified with Douglas-Peucker
            (SIMPLIFY_M) and rounded to 0.1 m. Rings/lines are flat [x, y, x, y...].

Pure stdlib on purpose. Data (c) OpenStreetMap contributors, ODbL 1.0.
"""

from __future__ import annotations

import json
import math
import os
import sys
import time
import urllib.request
from datetime import date

# Download tiles (west, south, east, north). A 3x3 grid over Ariake: Kokusai-Tenjijo
# and Ariake stations, Ariake Garden to the north, the Yurikamome to the west, the
# bay to the south and east. Each tile is ~2-4k nodes.
_LON = (139.7830, 139.7917, 139.8003, 139.8090)
_LAT = (35.6195, 35.6275, 35.6355, 35.6435)
TILES = [(_LON[i], _LAT[j], _LON[i + 1], _LAT[j + 1]) for j in range(3) for i in range(3)]
API = "https://api.openstreetmap.org/api/0.6/map.json?bbox={:.4f},{:.4f},{:.4f},{:.4f}"
USER_AGENT = "osm-context-builder/0.1 (stdlib urllib)"

# The data rectangle in local metres (x0, y0, x1, y1): a little inside the tile
# union so every way that enters it was downloaded. The app keeps its viewport
# inside this rectangle, so the edges of the data are never on screen.
RECT = (-1060.0, -1470.0, 1240.0, 1130.0)

# Douglas-Peucker tolerance per layer, metres.
SIMPLIFY_M = {"land": 2.0, "water": 2.0, "green": 1.5, "plaza": 1.0, "building": 1.0, "line": 1.2}
MIN_AREA_M2 = {"green": 120.0, "plaza": 150.0, "building": 40.0}

MAJOR = {"motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link", "secondary_link"}
MINOR = {"tertiary", "tertiary_link", "unclassified", "residential", "living_street"}
SERVICE = {"service"}
FOOT = {"footway", "pedestrian", "path", "steps", "cycleway"}
GREEN_TAGS = {
    "leisure": {"park", "garden", "playground", "dog_park"},
    "landuse": {"grass", "forest", "meadow", "recreation_ground", "village_green", "flowerbed"},
    "natural": {"wood", "grassland", "heath", "scrub"},
}

# Landmark labels: (osm "type/id", ja, en, rank). Rank 1 shows at every zoom,
# 2 from a moderate zoom, 3 only when zoomed in. The anchor is computed from the
# geometry (a point well inside the polygon). Names as tagged in OSM; English
# where OSM has name:en or the place's own English name.
LANDMARKS = [
    ("relation/18658794", "有明ガーデン", "Ariake Garden", 1),
    ("relation/10303252", "TFTビル", "TFT Building", 1),
    ("way/149133446", "有明パークビル", "Ariake Park Bldg", 2),
    ("way/1357127331", "東京ガーデンシアター", "Tokyo Garden Theater", 3),
    ("way/1357127326", "ヴィラフォンテーヌ", "Villa Fontaine", 3),
    ("way/184604678", "相鉄フレッサ", "Sotetsu Fresa Inn", 3),
    ("way/184604667", "有明フロンティアビル", "Ariake Frontier Bldg", 3),
    ("way/188074636", "有明セントラルタワー", "Ariake Central Tower", 3),
    ("way/149133451", "がん研有明病院", "Cancer Institute Hosp.", 2),
    ("way/149130179", "有明コロシアム", "Ariake Coliseum", 2),
    ("way/454867861", "臨海広域防災公園", "Disaster Reduction Park", 2),
    ("way/541648366", "有明テニスの森", "Ariake Tennis Park", 2),
    ("way/577631884", "有明西ふ頭公園", "Ariake Nishi Port Park", 3),
    ("relation/19617540", "シンボルプロムナード公園", "Symbol Promenade Park", 3),
    ("way/1313249018", "TOC有明", "TOC Ariake", 3),
]
# The bay is placed by hand (open water has no good automatic anchor; the build
# checks it is not on land). Named natural=water polygons (the canals) are labelled
# automatically at a point well inside them.
WATER_LABELS = [
    ("water-bay", "東京湾", "Tokyo Bay", 1, (0.0, 720.0)),
]
# Station display names (OSM name + 駅) and the line they belong to.
STATIONS = {
    3349961080: ("東京ビッグサイト駅", "Tokyo Big Sight", "ゆりかもめ", "Yurikamome"),
    3349961077: ("有明駅", "Ariake", "ゆりかもめ", "Yurikamome"),
    6214783969: ("国際展示場駅", "Kokusai-Tenjijo", "りんかい線", "Rinkai Line"),
}


# ---------------------------------------------------------------- fetch


def fetch(raw_dir: str) -> None:
    os.makedirs(raw_dir, exist_ok=True)
    for i, bb in enumerate(TILES):
        url = API.format(*bb)
        out = os.path.join(raw_dir, f"ctx-{i}.json")
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=120) as r, open(out, "wb") as fh:
            fh.write(r.read())
        print(f"{out}  <- {url}")
        time.sleep(1.0)  # be polite to the API


# ---------------------------------------------------------------- geometry helpers


def dp(points: list[tuple[float, float]], tol: float) -> list[tuple[float, float]]:
    """Douglas-Peucker on an open polyline (iterative)."""
    n = len(points)
    if n < 3:
        return points[:]
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best, bi = -1.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L if L > 1e-9 else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack.append((a, bi))
            stack.append((bi, b))
    return [p for p, k in zip(points, keep) if k]


def dp_ring(ring: list[tuple[float, float]], tol: float) -> list[tuple[float, float]]:
    if len(ring) < 4:
        return ring
    # Split at the point farthest from the first so a closed ring keeps its shape.
    far = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
    a = dp(ring[: far + 1], tol)
    b = dp(ring[far:] + [ring[0]], tol)
    return a[:-1] + b[:-1]


def ring_area(r: list[tuple[float, float]]) -> float:
    return sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1])) / 2


def clip_ring(ring: list[tuple[float, float]], rect) -> list[tuple[float, float]]:
    """Sutherland-Hodgman against an axis-aligned rectangle."""
    x0, y0, x1, y1 = rect
    edges = [
        (lambda p: p[0] >= x0, lambda p, q: (x0, p[1] + (q[1] - p[1]) * (x0 - p[0]) / (q[0] - p[0]))),
        (lambda p: p[0] <= x1, lambda p, q: (x1, p[1] + (q[1] - p[1]) * (x1 - p[0]) / (q[0] - p[0]))),
        (lambda p: p[1] >= y0, lambda p, q: (p[0] + (q[0] - p[0]) * (y0 - p[1]) / (q[1] - p[1]), y0)),
        (lambda p: p[1] <= y1, lambda p, q: (p[0] + (q[0] - p[0]) * (y1 - p[1]) / (q[1] - p[1]), y1)),
    ]
    out = ring
    for inside, cut in edges:
        if not out:
            break
        src, out = out, []
        prev = src[-1]
        for cur in src:
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
            prev = cur
    return out


def clip_line(line: list[tuple[float, float]], rect) -> list[list[tuple[float, float]]]:
    """Split a polyline at the rectangle (Liang-Barsky per segment)."""
    x0, y0, x1, y1 = rect
    runs: list[list[tuple[float, float]]] = []
    cur: list[tuple[float, float]] = []
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        dx, dy = bx - ax, by - ay
        t0, t1 = 0.0, 1.0
        ok = True
        for p, q in ((-dx, ax - x0), (dx, x1 - ax), (-dy, ay - y0), (dy, y1 - ay)):
            if p == 0:
                if q < 0:
                    ok = False
                    break
                continue
            t = q / p
            if p < 0:
                t0 = max(t0, t)
            else:
                t1 = min(t1, t)
            if t0 > t1:
                ok = False
                break
        if not ok:
            if len(cur) > 1:
                runs.append(cur)
            cur = []
            continue
        A = (ax + t0 * dx, ay + t0 * dy)
        B = (ax + t1 * dx, ay + t1 * dy)
        if cur and cur[-1] == A:
            cur.append(B)
        else:
            if len(cur) > 1:
                runs.append(cur)
            cur = [A, B]
        if t1 < 1.0:
            runs.append(cur)
            cur = []
    if len(cur) > 1:
        runs.append(cur)
    return runs


def point_in_ring(p, ring) -> bool:
    x, y = p
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_ring(p, ring) -> float:
    best = math.inf
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        vx, vy = bx - ax, by - ay
        L2 = vx * vx + vy * vy or 1.0
        t = max(0.0, min(1.0, ((p[0] - ax) * vx + (p[1] - ay) * vy) / L2))
        best = min(best, math.hypot(p[0] - ax - t * vx, p[1] - ay - t * vy))
    return best


def label_point(rings: list[list[tuple[float, float]]]) -> tuple[float, float]:
    """A point well inside the largest ring (grid search for max distance to the edge)."""
    ring = max(rings, key=lambda r: abs(ring_area(r)))
    xs = [x for x, _ in ring]
    ys = [y for _, y in ring]
    best, bd = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2), -1.0
    N = 28
    for i in range(1, N):
        for j in range(1, N):
            p = (min(xs) + (max(xs) - min(xs)) * i / N, min(ys) + (max(ys) - min(ys)) * j / N)
            if not point_in_ring(p, ring):
                continue
            d = dist_to_ring(p, ring)
            if d > bd:
                best, bd = p, d
    return best


def flat(pts) -> list[float]:
    out: list[float] = []
    for x, y in pts:
        out.append(round(x, 1))
        out.append(round(y, 1))
    return out


def chain(lines: list[list[tuple[float, float]]]) -> list[list[tuple[float, float]]]:
    """Join lines that share an endpoint (fewer, longer paths: smaller file, cleaner joins)."""
    ends: dict[tuple[float, float], list[int]] = {}
    for i, l in enumerate(lines):
        for e in (l[0], l[-1]):
            ends.setdefault(e, []).append(i)
    used = [False] * len(lines)
    out = []
    for i in range(len(lines)):
        if used[i]:
            continue
        used[i] = True
        cur = list(lines[i])
        for forward in (True, False):
            while True:
                tip = cur[-1] if forward else cur[0]
                nxt = next((j for j in ends.get(tip, []) if not used[j]), None)
                if nxt is None:
                    break
                used[nxt] = True
                seg = lines[nxt]
                if forward:
                    cur += (seg if seg[0] == tip else seg[::-1])[1:]
                else:
                    cur = (seg if seg[-1] == tip else seg[::-1])[:-1] + cur
                if cur[0] == cur[-1]:
                    break
        out.append(cur)
    return out


# ---------------------------------------------------------------- build


def build(raw_dir: str, venue_path: str, dst: str) -> None:
    venue = json.load(open(venue_path, encoding="utf-8"))
    fr = venue["frame"]
    olat, olng = fr["origin"]["lat"], fr["origin"]["lng"]
    mlat, mlng = fr["mPerDegLat"], fr["mPerDegLng"]

    def local(n) -> tuple[float, float]:
        return ((n["lon"] - olng) * mlng, (olat - n["lat"]) * mlat)

    els: dict[tuple[str, int], dict] = {}
    files = sorted(f for f in os.listdir(raw_dir) if f.endswith(".json"))
    if not files:
        raise SystemExit(f"no .json tiles in {raw_dir}")
    for f in files:
        for e in json.load(open(os.path.join(raw_dir, f), encoding="utf-8"))["elements"]:
            k = (e["type"], e["id"])
            if k not in els or e.get("version", 0) > els[k].get("version", 0):
                els[k] = e
    nodes = {i: local(e) for (t, i), e in els.items() if t == "node"}
    ways = {i: e for (t, i), e in els.items() if t == "way"}
    rels = {i: e for (t, i), e in els.items() if t == "relation"}

    def way_pts(w) -> list[tuple[float, float]] | None:
        try:
            return [nodes[n] for n in w["nodes"]]
        except KeyError:
            return None

    def assemble(member_ways: list[list[int]]) -> list[list[int]]:
        """Join member ways (node-id lists) into closed rings; drop what can't close."""
        segs = [list(w) for w in member_ways if len(w) > 1]
        rings = []
        while segs:
            cur = segs.pop()
            while cur[0] != cur[-1]:
                for i, s in enumerate(segs):
                    if s[0] == cur[-1]:
                        cur = cur + s[1:]
                    elif s[-1] == cur[-1]:
                        cur = cur + s[::-1][1:]
                    elif s[-1] == cur[0]:
                        cur = s + cur[1:]
                    elif s[0] == cur[0]:
                        cur = s[::-1] + cur[1:]
                    else:
                        continue
                    segs.pop(i)
                    break
                else:
                    break
            if cur[0] == cur[-1] and len(cur) > 3:
                rings.append(cur)
        return rings

    def polygon_of(kind: str, eid: int) -> list[list[tuple[float, float]]] | None:
        """Rings (outer first) in local metres, unclipped; None when incomplete."""
        if kind == "way":
            w = ways.get(eid)
            if not w or w["nodes"][0] != w["nodes"][-1]:
                return None
            pts = way_pts(w)
            return [pts[:-1]] if pts else None
        r = rels.get(eid)
        if not r:
            return None
        outer, inner = [], []
        for m in r["members"]:
            if m["type"] != "way" or m["ref"] not in ways:
                continue
            (inner if m["role"] == "inner" else outer).append(ways[m["ref"]]["nodes"])
        rings = []
        for role_rings in (assemble(outer), assemble(inner)):
            for ids in role_rings:
                try:
                    rings.append([nodes[n] for n in ids][:-1])
                except KeyError:
                    pass
        return rings or None

    def emit_poly(rings, layer: str, clip=True) -> list[list[float]] | None:
        out = []
        for i, r in enumerate(rings):
            r = clip_ring(r, RECT) if clip else r
            r = dp_ring(r, SIMPLIFY_M[layer]) if len(r) > 3 else r
            if len(r) < 3:
                continue
            if i == 0 and abs(ring_area(r)) < MIN_AREA_M2.get(layer, 0):
                return None
            out.append(flat(r))
        return out or None

    # Venue footprint: its own buildings are drawn by the venue layer, so skip them here.
    venue_osm = {f["osm"] for f in venue["features"] if f.get("osm")}
    venue_polys = [[tuple(p) for p in f["polygon"]] for f in venue["features"] if f.get("polygon") and f["kind"] in ("building", "hall")]

    def in_venue(rings) -> bool:
        c = label_point(rings)
        return any(point_in_ring(c, vp) for vp in venue_polys)

    land, water, green, plaza, buildings = [], [], [], [], []
    water_named: list[tuple[str, str, str, tuple[float, float]]] = []
    for key, e in list(ways.items()) + [(i, r) for i, r in rels.items()]:
        tg = e.get("tags", {})
        etype = "way" if "nodes" in e else "relation"
        if etype == "relation" and tg.get("type") != "multipolygon":
            continue
        is_island = tg.get("place") in ("island", "islet")
        is_water = tg.get("natural") == "water" or tg.get("waterway") == "riverbank"
        is_green = any(tg.get(k) in v for k, v in GREEN_TAGS.items())
        is_plaza = tg.get("highway") == "pedestrian" and (tg.get("area") == "yes" or etype == "relation")
        is_plaza = is_plaza or "area:highway" in tg and tg["area:highway"] in ("pedestrian", "footway")
        is_building = "building" in tg and tg["building"] not in ("no", "roof") and f"{etype}/{key}" not in venue_osm
        if not (is_island or is_water or is_green or is_plaza or is_building):
            continue
        rings = polygon_of(etype, key)
        if not rings:
            continue
        xs = [x for r in rings for x, _ in r]
        ys = [y for r in rings for _, y in r]
        if max(xs) < RECT[0] or min(xs) > RECT[2] or max(ys) < RECT[1] or min(ys) > RECT[3]:
            continue
        if is_island:
            p = emit_poly(rings, "land")
            if p:
                land.append(p)
        elif is_water:
            p = emit_poly(rings, "water")
            if p:
                water.append(p)
                if tg.get("name"):
                    outer = clip_ring(rings[0], RECT)
                    if len(outer) >= 3:
                        water_named.append((f"{etype}/{key}", tg["name"], tg.get("name:en", tg["name"]), label_point([outer])))
        elif is_building:
            if in_venue(rings):
                continue
            p = emit_poly(rings, "building")
            if p:
                buildings.append(p)
        elif is_plaza:
            p = emit_poly(rings, "plaza")
            if p:
                plaza.append(p)
        elif is_green:
            p = emit_poly(rings, "green")
            if p:
                green.append(p)

    # ---- lines
    roads: dict[str, list] = {"major": [], "minor": [], "service": [], "foot": [], "deck": []}
    rail: list = []
    for w in ways.values():
        tg = w.get("tags", {})
        h = tg.get("highway")
        closed = w["nodes"][0] == w["nodes"][-1]
        layer = int(tg.get("layer", "0") or 0) if tg.get("layer", "0").lstrip("-").isdigit() else 0
        cls = None
        if h in MAJOR:
            cls = "major"
        elif h in MINOR:
            cls = "minor"
        elif h in SERVICE and tg.get("service") not in ("parking_aisle", "drive-through"):
            cls = "service"
        elif h in FOOT and tg.get("footway") not in ("sidewalk", "crossing") and not (closed and tg.get("area") == "yes"):
            if tg.get("indoor") == "yes" or tg.get("tunnel") in ("yes", "building_passage") or layer < 0:
                continue
            cls = "deck" if (tg.get("bridge") not in (None, "no") or layer >= 1) else "foot"
        is_rail = tg.get("railway") == "light_rail" and (tg.get("bridge") == "viaduct" or layer >= 1) and "service" not in tg
        if not cls and not is_rail:
            continue
        pts = way_pts(w)
        if not pts:
            continue
        for run in clip_line(pts, RECT):
            if cls in ("foot", "deck") and any(point_in_ring(run[len(run) // 2], vp) for vp in venue_polys):
                continue  # walkways inside the halls: hidden under the venue anyway
            (rail if is_rail else roads[cls]).append(run)

    def emit_lines(ls):
        out = []
        for l in chain(ls):
            l = dp(l, SIMPLIFY_M["line"])
            if len(l) > 1 and sum(math.dist(a, b) for a, b in zip(l, l[1:])) > 3:
                out.append(flat(l))
        return out

    roads_out = {k: emit_lines(v) for k, v in roads.items()}
    rail_out = emit_lines(rail)

    # ---- stations + entrances
    stations = []
    for nid, (ja, en, line_ja, line_en) in STATIONS.items():
        if nid not in nodes:
            raise SystemExit(f"station node {nid} ({ja}) missing from the extract")
        e = els[("node", nid)]
        stations.append({
            "id": f"node/{nid}", "name": {"ja": ja, "en": en}, "line": {"ja": line_ja, "en": line_en},
            "ref": e.get("tags", {}).get("ref"), "at": flat([nodes[nid]]), "entrances": [],
        })
    for (t, i), e in els.items():
        if t != "node" or e.get("tags", {}).get("railway") not in ("train_station_entrance", "subway_entrance"):
            continue
        p = nodes[i]
        near = min(stations, key=lambda s: math.dist(p, s["at"]))
        if math.dist(p, near["at"]) <= 140:
            near["entrances"].append(flat([p]))
    for s in stations:
        s["entrances"].sort()

    # ---- labels
    labels = []
    for ref, ja, en, rank in LANDMARKS:
        kind, eid = ref.split("/")
        rings = polygon_of(kind, int(eid))
        if not rings:
            raise SystemExit(f"landmark {ref} ({ja}) missing or incomplete in the extract")
        tags = (ways if kind == "way" else rels)[int(eid)].get("tags", {})
        lk = "park" if tags.get("leisure") == "park" else "landmark"
        labels.append({"id": ref, "kind": lk, "name": {"ja": ja, "en": en}, "rank": rank, "at": flat([label_point(rings)])})
    land_rings = [[(r[i], r[i + 1]) for i in range(0, len(r), 2)] for poly in land for r in poly[:1]]
    for lid, ja, en, rank, at in WATER_LABELS:
        if any(point_in_ring(at, r) for r in land_rings):
            raise SystemExit(f"water label {lid} at {at} is on land; move it")
        labels.append({"id": lid, "kind": "water", "name": {"ja": ja, "en": en}, "rank": rank, "at": flat([at])})
    for ref, ja, en, at in water_named:
        labels.append({"id": ref, "kind": "water", "name": {"ja": ja, "en": en}, "rank": 3, "at": flat([at])})

    out = {
        "schema": "venue-context/1",
        "venue": venue["id"],
        "attribution": "Map data (c) OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright",
        "generated": {"by": "tools/venue/build_context.py", "on": date.today().isoformat()},
        "origin": {"lat": olat, "lng": olng},
        "rect": list(RECT),
        "land": land,
        "water": water,
        "green": green,
        "plaza": plaza,
        "buildings": buildings,
        "roads": roads_out,
        "rail": rail_out,
        "stations": stations,
        "labels": labels,
    }
    with open(dst, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write("\n")
    n_pts = sum(len(r) // 2 for layer in (land, water, green, plaza, buildings) for p in layer for r in p)
    n_pts += sum(len(l) // 2 for ls in list(roads_out.values()) + [rail_out] for l in ls)
    print(
        f"wrote {dst}: {os.path.getsize(dst)} bytes, {n_pts} points; land {len(land)}, water {len(water)}, "
        f"green {len(green)}, plaza {len(plaza)}, buildings {len(buildings)}, "
        + ", ".join(f"{k} {len(v)}" for k, v in roads_out.items())
        + f", rail {len(rail_out)}, stations {len(stations)}, labels {len(labels)}"
    )


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "fetch":
        fetch(sys.argv[2])
    elif len(sys.argv) == 5 and sys.argv[1] == "build":
        build(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        raise SystemExit(__doc__)
