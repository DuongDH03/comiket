"""Build data/venue/tokyo-big-sight.access.json: the venue in 3D, and the walk in.

The venue file (build_venue.py) holds the halls as flat floors; the context file
(build_context.py) the flat streets around them. This file adds height:
  * volumes  the Big Sight buildings as extruded footprints (z0..z1 metres): the
             Conference Tower's inverted pyramids, columns and roof exactly as
             tagged in OSM (min_height / height), the entrance plaza podium, the
             bridges and the hall buildings (heights from OSM, or estimated from
             building:levels and flagged `est`);
  * a walking network (nodes with x, y, z; ways by kind) from the Yurikamome
    and Rinkai stations to the halls: footways, decks, steps, escalators, lifts,
    and the streets between them, with a height for every node;
  * starts (station exits) and goals (the hall buildings' network nodes).

Usage (from repo root; raw downloads stay OUTSIDE the repo, never commit them):
    python -I tools/venue/build_access.py fetch <raw-dir>
        downloads TILES from https://api.openstreetmap.org/api/0.6/map.json
        (generic User-Agent, one request per tile, well under the 50,000-node limit)
    python -I tools/venue/build_access.py build <raw-dir> \\
        data/venue/tokyo-big-sight.venue.json data/venue/tokyo-big-sight.access.json [debug.svg]

Coordinates use the venue file's local metric frame (x = metres east, y = metres
south); z is metres above the street.

Heights of the walking network (OSM `layer` is only an order, not a height, and
around Big Sight it is relative: the bus roads UNDER the entrance plaza are
layer=-1 tunnels while the plaza on top is untagged):
  1. Ground anchors: every node shared with a car road that is not a bridge, a
     tunnel or covered is at z = 0 (Ariake is flat landfill), as are sidewalks
     and crossings. The covered bus roads under the entrance plaza are left out:
     what they touch is ambiguous.
  2. Deck anchors: footways with bridge=* or layer >= 1 are at DECK_M, and so are
     the footways inside DECK_AREAS (areas OSM tags as the 2F level).
  3. Ways on different layers that share a node in the middle of one of them (a
     bridge "touching" the sidewalk it crosses) don't really meet: the node is
     split per layer class. Shared end nodes are real landings and stay joined.
  4. Flat ways carry the height of the nearest anchor along the network
     (multi-source Dijkstra); a way whose ends end up at different heights is a
     ramp and is interpolated along its length.
  5. Steps and escalators at least MIN_STOREY_RUN_M long change one storey
     (DECK_M). The direction comes from the `layer` of the ways at their two ends
     when that differs, else "down from a deck, up from the street". Both ends
     become anchors (flagged inferred) and 4 runs again, until nothing changes.
     Shorter flights are a few steps: they keep the height of their ends.
  6. A lift mapped as one node is joined to the nearest node a storey away
     within 12 m (flagged inferred).
`level` tags are ignored: they are 0-based on some ways and 1-based on others here.

Pure stdlib on purpose. Data (c) OpenStreetMap contributors, ODbL 1.0.
"""

from __future__ import annotations

import heapq
import json
import math
import os
import sys
import time
import urllib.request
from datetime import date

# Download tiles (west, south, east, north): Big Sight, Tokyo Big Sight station
# (U11) and Kokusai-Tenjijo (R03), 2x2.
_W, _S, _E, _N = 139.787, 35.626, 139.800, 35.637
TILES = [
    (_W + (_E - _W) * i / 2, _S + (_N - _S) * j / 2, _W + (_E - _W) * (i + 1) / 2, _S + (_N - _S) * (j + 1) / 2)
    for i in range(2)
    for j in range(2)
]
API = "https://api.openstreetmap.org/api/0.6/map.json?bbox={:.4f},{:.4f},{:.4f},{:.4f}"
USER_AGENT = "osm-context-builder/0.1 (stdlib urllib)"

# The walking network is cut to this rectangle (x0, y0, x1, y1, local metres):
# both stations and every hall building.
NET_RECT = (-430.0, -720.0, 470.0, 470.0)

# One storey of the pedestrian decks, metres. Evidence (OSM): the 連絡ブリッジ
# (way 154080996, level=2) and the deck roof 154080987 (layer=2) have
# min_height=6; the entrance plaza (way 543039412) is level=2 with height=8.
DECK_M = 6.0
# Areas whose footways are on the deck: the entrance plaza under the Conference
# Tower (way 543039412: indoor=corridor, level=2, height=8), where the untagged
# footways are the plaza and the layer=-1 tunnels under it the bus terminal.
DECK_AREAS = [543039412]
# A flight shorter than this (horizontal metres) can't climb a storey (16 cm
# risers on 30 cm treads need ~11 m plus a landing for 6 m): it's a few steps.
MIN_STOREY_RUN_M = 7.0
# Metres per building:level, for volumes with levels but no height (estimate).
LEVEL_M = 6.0
# The 4F exhibition floor's height above the street: the West Hall 1F part
# (way 543043565) has height=15, the 4F part (way 543043568) min_height=15. The
# app maps real metres onto its 4F diagram height with this.
FLOOR4_M = 15.0
# Hall roofs with no height in OSM (estimate: a single-storey exhibition hall).
HALL_ROOF_M = 20.0

# Ways people walk. Roads count (there is a pavement beside them) but cost a
# little more, so mapped footways win.
FOOT = {"footway", "pedestrian", "path", "corridor", "steps", "elevator", "platform"}
ROADS = {
    "primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "service",
    "primary_link", "secondary_link", "tertiary_link", "road",
}
NO_WALK = {"motorway", "trunk", "motorway_link", "trunk_link", "construction", "proposed", "bus_guideway"}

# Station starts: (OSM station node, id, ja, en). Exits are the railway entrances
# within 140 m (same operator, if tagged) that are on (or within SNAP_M of) the network.
STATIONS = [
    (3349961080, "u11", "東京ビッグサイト駅", "Tokyo Big Sight Stn"),
    (6214783969, "r03", "国際展示場駅", "Kokusai-Tenjijo Stn"),
]
SNAP_M = 25.0
# Goals: venue features (by id in the venue file) whose network nodes are the way
# in: its mapped entrances (entrance=* nodes on the outline) and/or the network
# nodes inside it. The South building's outline also wraps the covered walkway
# along the West halls, so only its entrances count.
GOALS = [
    ("east", "東展示棟", "East halls", ["east-building", "east-new-building"], ("entrances", "inside")),
    ("west", "西展示棟", "West halls", ["west-building"], ("entrances", "inside")),
    ("south", "南展示棟", "South halls", ["south-building"], ("entrances",)),
]
# The Conference Tower: OSM building relation (its parts are the landmark).
TOWER_REL = 7762977

SIMPLIFY_M = 0.8


# ---------------------------------------------------------------- fetch


def fetch(raw_dir: str) -> None:
    os.makedirs(raw_dir, exist_ok=True)
    for i, bb in enumerate(TILES):
        url = API.format(*bb)
        out = os.path.join(raw_dir, f"tile{i}.json")
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=120) as r, open(out, "wb") as fh:
            fh.write(r.read())
        print(f"{out}  <- {url}")
        time.sleep(1.0)  # be polite to the API


# ---------------------------------------------------------------- helpers


def num(s: str | None) -> float | None:
    """'12', '12.5', '12 m', '115,9' -> float; None when absent or unreadable."""
    if s is None:
        return None
    s = s.replace(",", ".").replace("m", "").strip()
    try:
        return float(s)
    except ValueError:
        return None


def layer_of(t: dict) -> int:
    v = t.get("layer", "0")
    return int(v) if v.lstrip("-").isdigit() else 0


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
    for (ax, ay), (bx, by) in zip(ring, list(ring[1:]) + list(ring[:1])):
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy or 1e-9
        t = max(0.0, min(1.0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L2))
        best = min(best, math.dist(p, (ax + t * dx, ay + t * dy)))
    return best


def dp(points, tol):
    """Douglas-Peucker on (x, y, z) points (z counts like the plane distance)."""
    if len(points) < 3:
        return list(points)
    a, b = points[0], points[-1]

    def dist(p):
        ax, ay, az = a
        dx, dy, dz = b[0] - ax, b[1] - ay, b[2] - az
        L2 = dx * dx + dy * dy + dz * dz
        if L2 == 0:
            return math.dist(p, a)
        t = max(0.0, min(1.0, ((p[0] - ax) * dx + (p[1] - ay) * dy + (p[2] - az) * dz) / L2))
        return math.dist(p, (ax + t * dx, ay + t * dy, az + t * dz))

    i, dmax = max(((i, dist(points[i])) for i in range(1, len(points) - 1)), key=lambda x: x[1])
    if dmax <= tol:
        return [a, b]
    return dp(points[: i + 1], tol)[:-1] + dp(points[i:], tol)


def r1(v: float) -> float:
    return round(v, 1)


# ---------------------------------------------------------------- build


def build(raw_dir: str, venue_path: str, dst: str, debug_svg: str | None = None) -> None:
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
    xy = {i: local(e) for (t, i), e in els.items() if t == "node"}
    ways = {i: e for (t, i), e in els.items() if t == "way"}
    rels = {i: e for (t, i), e in els.items() if t == "relation"}
    vf = {f["id"]: f for f in venue["features"]}

    # ================================================================ volumes
    tower = rels.get(TOWER_REL)
    if not tower:
        raise SystemExit(f"Conference Tower relation {TOWER_REL} missing from the extract")
    tower_parts = {m["ref"] for m in tower["members"] if m["type"] == "way" and m["role"] == "part"}
    tower_outline = next((m["ref"] for m in tower["members"] if m["role"] == "outline"), None)
    hall_polys = [f["polygon"] for f in venue["features"] if f["kind"] in ("building",) and f.get("polygon") and f["id"] != "conference-tower"]
    tower_poly = vf["conference-tower"]["polygon"]
    venue_polys = [f["polygon"] for f in venue["features"] if f.get("polygon")]

    def ring_of(w):
        if w["nodes"][0] != w["nodes"][-1] or not all(n in xy for n in w["nodes"]):
            return None
        return [xy[n] for n in w["nodes"][:-1]]

    def centroid(ring):
        return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))

    # Simple 3D buildings: an outline (no height of its own) with building:part
    # ways inside it is drawn by its parts.
    part_cs = [centroid(r) for w in ways.values() if "building:part" in w.get("tags", {}) and (r := ring_of(w))]

    volumes = []
    for wid, w in sorted(ways.items()):
        t = w.get("tags", {})
        if not ("building" in t or "building:part" in t) or t.get("building") in ("no", "roof"):
            continue
        ring = ring_of(w)
        if not ring or wid == tower_outline:
            continue
        cx, cy = centroid(ring)
        # The venue only (on or within 60 m of its outlines); the surroundings stay flat.
        if not any(point_in_ring((cx, cy), p) or dist_to_ring((cx, cy), p) <= 60 for p in venue_polys):
            continue
        if "building:part" not in t and "height" not in t and any(point_in_ring(c, ring) for c in part_cs):
            continue
        in_tower = wid in tower_parts or point_in_ring((cx, cy), tower_poly)
        in_hall = any(point_in_ring((cx, cy), p) for p in hall_polys)
        h, mh = num(t.get("height")), num(t.get("min_height"))
        lv, mlv = num(t.get("building:levels")), num(t.get("building:min_level"))
        est = False
        bridge = t.get("man_made") == "bridge" or (mh is not None and h is not None and mh >= 4 and h - mh <= 3)
        if h is None and lv is None and not (in_tower or in_hall or bridge):
            continue  # surroundings: the context layer draws them flat
        if h is None:
            if in_hall and not mlv:
                h = HALL_ROOF_M
            elif lv is not None:
                h = (lv + num(t.get("roof:levels") or "0")) * LEVEL_M if not in_hall else max(HALL_ROOF_M, lv * LEVEL_M)
            else:
                continue
            est = True
        if mh is None:
            mh = mlv * LEVEL_M if mlv else 0.0
            est = est or bool(mlv)
        if h <= mh:
            continue
        name = t.get("name") or t.get("name:ja") or ""
        role = "tower" if in_tower else "deck" if bridge else "hall" if in_hall else "building"
        if role == "tower":
            low = name.lower()
            part = "pyramid" if "pyramid" in low else "column" if "column" in low else "glass" if t.get("building:material") == "glass" else "podium" if h <= 9 else "roof"
        else:
            part = None
        v = {"id": f"way/{wid}", "role": role, "z0": r1(mh), "z1": r1(h)}
        if part:
            v["part"] = part
        if name:
            v["name"] = name
        if est:
            v["est"] = True
        v["poly"] = [c for p in ring for c in (r1(p[0]), r1(p[1]))]
        volumes.append(v)
    # A stable order, low to high (the app works out the painter's order itself).
    volumes.sort(key=lambda v: (v["z0"], v["z1"], v["id"]))

    # ================================================================ walking network
    x0, y0, x1, y1 = NET_RECT

    def in_rect(p) -> bool:
        return x0 <= p[0] <= x1 and y0 <= p[1] <= y1

    walk: dict[int, dict] = {}
    for wid, w in ways.items():
        t = w.get("tags", {})
        hw = t.get("highway")
        conveying = t.get("conveying") not in (None, "no")
        if hw is None or hw in NO_WALK:
            continue
        if not (hw in FOOT or hw in ROADS or conveying):
            continue
        if t.get("foot") in ("no", "private") or (t.get("access") in ("no", "private") and t.get("foot") not in ("yes", "designated", "permissive")):
            continue
        if hw in ROADS and t.get("service") in ("parking_aisle", "drive-through", "emergency_access"):
            continue
        if not all(n in xy for n in w["nodes"]):
            continue
        if not any(in_rect(xy[n]) for n in w["nodes"]):
            continue
        if hw == "elevator" or t.get("highway") == "elevator":
            kind = "lift"
        elif conveying or hw == "escalator":
            kind = "esc"
        elif hw == "steps":
            kind = "steps"
        elif hw in ROADS:
            kind = "road"
        else:
            kind = "foot"
        walk[wid] = {"t": t, "kind": kind, "nodes": list(w["nodes"]), "layer": layer_of(t)}

    # Ways on different layers that share a node in the middle of one of them
    # (a bridge "touching" the sidewalk it crosses, a plaza footway snapped to the
    # bus road under it) don't really meet: give each layer class its own copy of
    # the node. Where they share only end nodes, that's a real transition (a
    # bridge landing) and stays joined. Steps keep the original node.
    def lclass(w) -> int:
        t = w["t"]
        if t.get("bridge") not in (None, "no") or w["layer"] >= 1:
            return 1
        if t.get("tunnel") not in (None, "no") or t.get("covered") not in (None, "no") or w["layer"] < 0:
            return -1
        return 0

    inc: dict[int, list[dict]] = {}
    for w in walk.values():
        if w["kind"] not in ("steps", "esc", "lift"):
            for n in w["nodes"]:
                inc.setdefault(n, []).append(w)
    n_split = 0
    for n, ws in inc.items():
        classes = {lclass(w) for w in ws}
        mids = [w for w in ws if n not in (w["nodes"][0], w["nodes"][-1])]
        if len(classes) < 2 or not mids:
            continue
        keep = max((lclass(w) for w in mids), key=lambda c: (c == 1, c == -1))
        for c in classes - {keep}:
            clone = -(n * 4 + c + 2)  # a unique negative id per (node, class)
            xy[clone] = xy[n]
            for w in ws:
                if lclass(w) == c:
                    w["nodes"] = [clone if m == n else m for m in w["nodes"]]
            n_split += 1

    # Lift nodes (highway=elevator on a node) are vertical links at a point: they
    # join whatever ways pass through them, so they are handled as connectors below.
    lift_nodes = {i for (ty, i), e in els.items() if ty == "node" and e.get("tags", {}).get("highway") == "elevator" and i in xy and in_rect(xy[i])}

    def length(ids) -> float:
        return sum(math.dist(xy[a], xy[b]) for a, b in zip(ids, ids[1:]))

    # ---- anchors
    z: dict[int, float] = {}
    inferred: set[int] = set()
    ground: set[int] = set()
    deck: set[int] = set()
    for wid, w in walk.items():
        t = w["t"]
        if w["kind"] == "road" and t.get("bridge") in (None, "no") and t.get("tunnel") in (None, "no") and t.get("covered") in (None, "no"):
            ground.update(w["nodes"])
        elif w["kind"] == "foot" and t.get("footway") in ("sidewalk", "crossing"):
            ground.update(w["nodes"])
        elif w["kind"] == "foot" and (t.get("bridge") not in (None, "no") or w["layer"] >= 1) and t.get("tunnel") in (None, "no"):
            deck.update(w["nodes"])
    deck -= ground  # a deck that touches a street at grade lands there
    for aid in DECK_AREAS:
        area = ways.get(aid)
        if not area:
            raise SystemExit(f"deck area way/{aid} missing from the extract")
        ring = [xy[n] for n in area["nodes"]]
        for w in walk.values():
            if w["kind"] == "foot" and w["layer"] >= 0 and w["t"].get("tunnel") in (None, "no"):
                deck.update(n for n in w["nodes"] if point_in_ring(xy[n], ring) and n not in ground)

    # adjacency over flat ways (not steps / escalators / lifts), with lengths
    flat_adj: dict[int, list[tuple[int, float]]] = {}
    for w in walk.values():
        if w["kind"] in ("steps", "esc", "lift"):
            continue
        ns = w["nodes"]
        for a, b in zip(ns, ns[1:]):
            d = math.dist(xy[a], xy[b])
            flat_adj.setdefault(a, []).append((b, d))
            flat_adj.setdefault(b, []).append((a, d))

    def spread(seeds: dict[int, tuple[float, bool]]) -> None:
        """Every node takes the height of its nearest seed along flat ways (z is rebuilt)."""
        z.clear()
        inferred.clear()
        dist: dict[int, float] = {}
        pq = []
        for n, (h, inf) in seeds.items():
            dist[n] = 0.0
            heapq.heappush(pq, (0.0, n, h, inf))
        while pq:
            d, n, h, inf = heapq.heappop(pq)
            if n in z or d > dist.get(n, math.inf):
                continue
            z[n] = h
            if inf:
                inferred.add(n)
            for m, dd in flat_adj.get(n, []):
                nd = d + dd
                if m not in z and nd < dist.get(m, math.inf):
                    dist[m] = nd
                    heapq.heappush(pq, (nd, m, h, inf))

    base: dict[int, tuple[float, bool]] = {n: (0.0, False) for n in ground}
    base.update({n: (DECK_M, False) for n in deck})

    # ---- vertical connectors: storey-long steps / escalators become anchors at
    # both ends (rule 4), then everything spreads again, until nothing changes.
    connectors = [w for w in walk.values() if w["kind"] in ("steps", "esc") and length(w["nodes"]) >= MIN_STOREY_RUN_M]

    ways_at: dict[int, list[dict]] = {}
    for w in walk.values():
        if w["kind"] not in ("steps", "esc", "lift"):
            for n in w["nodes"]:
                ways_at.setdefault(n, []).append(w)

    def end_layer(n: int) -> int | None:
        """Layer of the flat ways at node n (None when there are none, or they disagree)."""
        ls = {w["layer"] for w in ways_at.get(n, [])}
        return ls.pop() if len(ls) == 1 else None

    extra: dict[int, tuple[float, bool]] = {}
    for _ in range(12):
        spread({**base, **extra})
        changed = False
        for w in connectors:
            a, b = w["nodes"][0], w["nodes"][-1]
            za, zb = z.get(a), z.get(b)
            la, lb = end_layer(a), end_layer(b)
            b_up = None if la is None or lb is None or la == lb else lb > la
            if za is None and zb is None:
                continue
            if za is None or zb is None:
                known, other, other_up = (a, b, b_up) if za is not None else (b, a, None if b_up is None else not b_up)
                up = other_up if other_up is not None else z[known] < DECK_M / 2
                fix = {other: max(0.0, z[known] + (DECK_M if up else -DECK_M))}
            elif abs(za - zb) < 0.5 and b_up is not None:
                # Both ends came out level (a ramp leaked a deck into the street,
                # or the other way round): the layers say which end is the other storey.
                lo, hi = (a, b) if b_up else (b, a)
                fix = {lo: za - DECK_M} if za >= DECK_M / 2 else {hi: za + DECK_M}
            else:
                continue
            for n, h in fix.items():
                if n not in extra:
                    extra[n] = (h, True)
                    changed = True
        if not changed:
            break
    # lift nodes and anything left: ground (flagged)
    for w in walk.values():
        for n in w["nodes"]:
            if n not in z:
                z[n] = 0.0
                inferred.add(n)

    # ---- per-way heights along the way: ramps interpolate between differing ends
    def way_z(w) -> list[float]:
        ns = w["nodes"]
        za, zb = z[ns[0]], z[ns[-1]]
        if w["kind"] in ("steps", "esc") or (w["kind"] in ("foot", "road") and abs(za - zb) > 0.01 and all(abs(z[n] - za) < 0.01 or abs(z[n] - zb) < 0.01 for n in ns)):
            L = length(ns) or 1.0
            acc, out = 0.0, [za]
            for p, q in zip(ns, ns[1:]):
                acc += math.dist(xy[p], xy[q])
                out.append(za + (zb - za) * acc / L)
            return out
        return [z[n] for n in ns]

    # ---- emit: shared node table (junctions keep one index), simplified ways
    use: dict[int, int] = {}
    for w in walk.values():
        for n in w["nodes"]:
            use[n] = use.get(n, 0) + 1
    keep_ids = {n for n, c in use.items() if c > 1} | lift_nodes
    for w in walk.values():
        keep_ids.add(w["nodes"][0])
        keep_ids.add(w["nodes"][-1])

    node_index: dict[tuple, int] = {}
    node_flat: list[float] = []
    node_inf: list[int] = []

    def idx(n: int | None, p) -> int:
        key = ("n", n) if n is not None else ("p", p)
        if key not in node_index:
            node_index[key] = len(node_flat) // 3
            node_flat.extend((r1(p[0]), r1(p[1]), r1(p[2])))
            if n is not None and n in inferred:
                node_inf.append(node_index[key])
        return node_index[key]

    out_ways = []
    for wid in sorted(walk):
        w = walk[wid]
        ns = w["nodes"]
        zs = way_z(w)
        pts = [(xy[n][0], xy[n][1], zz, n) for n, zz in zip(ns, zs)]
        # Simplify between kept nodes (junctions, ends) only, so the graph stays joined.
        ids: list[int] = []
        run = [pts[0]]

        def emit(p) -> None:
            i = idx(p[3], p[:3]) if p[3] in keep_ids else idx(None, p[:3])
            if not ids or ids[-1] != i:
                ids.append(i)

        emit(pts[0])
        for p in pts[1:]:
            run.append(p)
            if p[3] in keep_ids or p is pts[-1]:
                simp = dp([q[:3] for q in run], SIMPLIFY_M)
                for q in run[1:-1]:
                    if q[:3] in simp:
                        emit(q)
                emit(p)
                run = [p]
        if len(ids) < 2:
            continue
        ow = {"k": w["kind"], "n": ids}
        if w["kind"] in ("steps", "esc") and (ns[0] in inferred or ns[-1] in inferred):
            ow["inf"] = 1
        if w["kind"] == "esc" and w["t"].get("incline") in ("up", "down"):
            ow["dir"] = w["t"]["incline"]
        out_ways.append(ow)

    # lifts on nodes: a short vertical way from the street to the deck above it,
    # when a deck node is within 12 m (OSM maps the lift as one node).
    nodes_xyz = [(node_flat[i], node_flat[i + 1], node_flat[i + 2]) for i in range(0, len(node_flat), 3)]
    for ln in sorted(lift_nodes):
        if ("n", ln) not in node_index:
            continue
        li = node_index[("n", ln)]
        p = nodes_xyz[li]
        best = None
        for j, q in enumerate(nodes_xyz):
            if abs(q[2] - p[2]) >= DECK_M - 0.5:
                d = math.dist(p[:2], q[:2])
                if d <= 12 and (best is None or d < best[0]):
                    best = (d, j)
        if best:
            out_ways.append({"k": "lift", "n": [li, best[1]], "inf": 1})

    # ---- starts: station exits on the network
    def nearest_node(p, max_d=SNAP_M):
        best = None
        for j, q in enumerate(nodes_xyz):
            d = math.dist(p, q[:2])
            if d <= max_d and (best is None or d < best[0]):
                best = (d, j)
        return best[1] if best else None

    starts = []
    for nid, sid, ja, en in STATIONS:
        if nid not in xy:
            raise SystemExit(f"station node {nid} ({ja}) missing from the extract")
        exits = []
        op = els[("node", nid)].get("tags", {}).get("operator")
        for (ty, i), e in els.items():
            tt = e.get("tags", {})
            if ty != "node" or not (tt.get("railway") in ("train_station_entrance", "subway_entrance") or ("entrance" in tt and math.dist(xy[i], xy[nid]) <= 60)):
                continue
            if math.dist(xy[i], xy[nid]) > 140 or tt.get("operator", op) != op:
                continue  # too far, or another line's station (Ariake's entrances are near R03)
            j = node_index.get(("n", i))
            if j is None:
                j = nearest_node(xy[i])
            if j is not None and j not in exits:
                exits.append(j)
        if not exits:
            raise SystemExit(f"no exits on the network for {ja}")
        starts.append({"id": sid, "name": {"ja": ja, "en": en}, "at": [r1(xy[nid][0]), r1(xy[nid][1])], "nodes": sorted(exits)})

    # ---- goals: the hall buildings' mapped entrances when OSM has them (the South
    # building's outline also wraps a covered walkway, so "inside" isn't "in"),
    # else the network nodes inside the building.
    entrances = [i for (ty, i), e in els.items() if ty == "node" and "entrance" in e.get("tags", {}) and i in xy]
    goals = []
    for gid, ja, en, fids, how in GOALS:
        polys = [vf[f]["polygon"] for f in fids if f in vf and vf[f].get("polygon")]
        ns = []
        for i in entrances if "entrances" in how else []:
            if any(dist_to_ring(xy[i], p) <= 4 for p in polys):
                j = node_index.get(("n", i))
                j = j if j is not None else nearest_node(xy[i], 8)
                if j is not None and j not in ns:
                    ns.append(j)
        if "inside" in how:
            ns += [j for j, q in enumerate(nodes_xyz) if j not in ns and any(point_in_ring(q[:2], p) for p in polys)]
        ns.sort()
        if not ns:
            # no footway reaches inside: the nearest nodes to the outline
            for p in polys:
                for v in p:
                    j = nearest_node(v, 20)
                    if j is not None and j not in ns:
                        ns.append(j)
            ns.sort()
        if not ns:
            print(f"warning: no network nodes for goal {gid}")
            continue
        goals.append({"id": gid, "name": {"ja": ja, "en": en}, "nodes": ns})

    out = {
        "schema": "access/1",
        "venue": venue["id"],
        "attribution": "Map data (c) OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright",
        "generated": {"by": "tools/venue/build_access.py", "on": date.today().isoformat()},
        "origin": {"lat": olat, "lng": olng},
        "floor4M": FLOOR4_M,
        "deckM": DECK_M,
        "volumes": volumes,
        "nodes": node_flat,
        "inferred": sorted(node_inf),
        "ways": out_ways,
        "starts": starts,
        "goals": goals,
    }
    with open(dst, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write("\n")
    kinds = {}
    for w in out_ways:
        kinds[w["k"]] = kinds.get(w["k"], 0) + 1
    print(
        f"wrote {dst}: {os.path.getsize(dst)} bytes; volumes {len(volumes)} "
        f"({sum(1 for v in volumes if v['role'] == 'tower')} tower, {sum(1 for v in volumes if v.get('est'))} estimated), "
        f"nodes {len(node_flat) // 3} ({len(node_inf)} inferred, {n_split} split), ways {len(out_ways)} {kinds}, "
        f"starts {[(s['id'], len(s['nodes'])) for s in starts]}, goals {[(g['id'], len(g['nodes'])) for g in goals]}"
    )
    if debug_svg:
        write_debug_svg(debug_svg, venue, out)


def write_debug_svg(path: str, venue: dict, out: dict) -> None:
    """A plan of the network coloured by height, for checking the inference by eye."""
    X0, Y0, X1, Y1 = NET_RECT
    nf = out["nodes"]
    P = lambda i: (nf[3 * i], nf[3 * i + 1], nf[3 * i + 2])
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} {Y0} {X1 - X0} {Y1 - Y0}" width="{(X1 - X0) * 2}" height="{(Y1 - Y0) * 2}" style="background:#fff">']
    for f in venue["features"]:
        if f.get("polygon"):
            s.append(f'<polygon points="{" ".join(f"{x},{y}" for x, y in f["polygon"])}" fill="#f2f2ee" stroke="#ccc" stroke-width="0.5"/>')
    col = lambda zz: "#999" if zz < 0.5 else "#2a6" if zz < DECK_M - 0.5 else "#06f" if zz < DECK_M + 0.5 else "#f0a"
    for w in out["ways"]:
        pts = [P(i) for i in w["n"]]
        if w["k"] in ("steps", "esc", "lift"):
            c = {"steps": "#e00", "esc": "#c0c", "lift": "#f80"}[w["k"]]
            s.append(f'<polyline points="{" ".join(f"{p[0]},{p[1]}" for p in pts)}" fill="none" stroke="{c}" stroke-width="2.2"' + (' stroke-dasharray="2 1"' if w.get("inf") else "") + "/>")
        else:
            for p, q in zip(pts, pts[1:]):
                s.append(f'<line x1="{p[0]}" y1="{p[1]}" x2="{q[0]}" y2="{q[1]}" stroke="{col((p[2] + q[2]) / 2)}" stroke-width="{0.9 if w["k"] == "road" else 1.3}"/>')
    for st in out["starts"]:
        for i in st["nodes"]:
            p = P(i)
            s.append(f'<circle cx="{p[0]}" cy="{p[1]}" r="3" fill="none" stroke="#000"/>')
    for g in out["goals"]:
        for i in g["nodes"]:
            p = P(i)
            s.append(f'<circle cx="{p[0]}" cy="{p[1]}" r="1.2" fill="#fa0"/>')
    s.append("</svg>")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(s))


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "fetch":
        fetch(sys.argv[2])
    elif len(sys.argv) in (5, 6) and sys.argv[1] == "build":
        build(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5] if len(sys.argv) == 6 else None)
    else:
        raise SystemExit(__doc__)
