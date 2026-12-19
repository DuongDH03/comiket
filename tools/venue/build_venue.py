"""Build data/venue/tokyo-big-sight.venue.json from an OpenStreetMap extract.

Usage (from repo root):
    curl -s -A "venue-planner-dev/0.1" \
      "https://api.openstreetmap.org/api/0.6/map.json?bbox=139.7880,35.6255,139.7990,35.6335" \
      -o <somewhere-outside-repo>/bigsight-osm.json
    python -I tools/venue/build_venue.py <that-file> data/venue/tokyo-big-sight.venue.json

Pure stdlib on purpose (no shapely). Data (c) OpenStreetMap contributors, ODbL 1.0.
See docs/VENUE.md for what each feature means and what is still missing.
"""

from __future__ import annotations

import json
import math
import sys
from datetime import date

# Local metric frame: x = metres east, y = metres SOUTH (so it matches SVG, y grows downward).
ORIGIN = (35.6300, 139.7950)  # lat, lng - roughly the middle of the venue
M_PER_DEG_LAT = 110_574.0
M_PER_DEG_LNG = 111_320.0 * math.cos(math.radians(ORIGIN[0]))

# (id, kind, osm_way_id, name_ja, name_en, zone, level, note)
# zone: "east" | "west-south" | "other"  (Comiket runs the venue as 東地区 / 西南地区)
WAY_FEATURES = [
    ("E1", "hall", 154080998, "東1ホール", "East Hall 1", "east", 1, None),
    ("E2", "hall", 154080992, "東2ホール", "East Hall 2", "east", 1, None),
    ("E3", "hall", 154080997, "東3ホール", "East Hall 3", "east", 1, None),
    ("E4", "hall", 154081000, "東4ホール", "East Hall 4", "east", 1, "Closed for renovation during C109"),
    ("E5", "hall", 154080990, "東5ホール", "East Hall 5", "east", 1, "Closed for renovation during C109"),
    ("E6", "hall", 154080999, "東6ホール", "East Hall 6", "east", 1, "Closed for renovation during C109"),
    ("E7", "hall", 577366025, "東7ホール", "East Hall 7", "east", 1, None),
    ("W1", "hall", 543043569, "西1ホール", "West Hall 1", "west-south", 1, None),
    ("W2", "hall", 543043570, "西2ホール", "West Hall 2", "west-south", 1, None),
    ("W3", "hall", 543043572, "西3ホール", "West Hall 3", "west-south", 4, None),
    ("W4", "hall", 438218052, "西4ホール", "West Hall 4", "west-south", 4, None),
    ("east-building", "building", 543048841, "東展示棟", "East Halls (E1-E6)", "east", None, None),
    ("east-new-building", "building", 577366022, "東新展示棟", "New East Halls (E7-E8)", "east", None,
     "E8 has no separate OSM polygon; it is the part of this building not covered by E7"),
    ("east-galleria", "corridor", 543048844, "東展示棟 1F通路(ガレリア)", "East Halls 1F corridor (Galleria)", "east", 1, None),
    ("east-bridge", "corridor", 154080996, "連絡ブリッジ", "Connecting Bridge", "east", 2, None),
    ("west-building", "building", 154080995, "西展示棟", "West Halls", "west-south", None, None),
    ("west-atrium", "corridor", 543043571, "西アトリウム", "West Atrium", "west-south", 1, None),
    ("west-rooftop", "area", 543046085, "屋上展示場", "West rooftop exhibition area", "west-south", 4,
     "C109 cosplay area"),
    ("south-building", "building", 740163677, "南展示棟", "South Halls", "west-south", None,
     "S1/S2 on 1F, concourse on 2F, S3/S4 on 4F. No per-hall OSM polygons yet"),
    ("conference-tower", "building", 154080988, "会議棟", "Conference Tower", "west-south", None,
     "C109 changing rooms (men 6F, women 1F); garden north of 1F is a cosplay area"),
    ("entrance-plaza", "corridor", 543039412, "エントランスプラザ", "Entrance Plaza", "west-south", 2, None),
]

# Halls that exist but have no polygon in OSM yet. Traced in P2 (see docs/PLAN.md).
MISSING_HALLS = [
    ("E8", "東8ホール", "East Hall 8", "east", 1, "No OSM polygon; inside east-new-building"),
    ("S1", "南1ホール", "South Hall 1", "west-south", 1, "No OSM polygon; inside south-building (1F)"),
    ("S2", "南2ホール", "South Hall 2", "west-south", 1, "No OSM polygon; inside south-building (1F)"),
    ("S3", "南3ホール", "South Hall 3", "west-south", 4, "No OSM polygon; inside south-building (4F)"),
    ("S4", "南4ホール", "South Hall 4", "west-south", 4, "No OSM polygon; inside south-building (4F)"),
]

# (id, kind, osm_node_id or None, lat, lng, name_ja, name_en, note)
POINTS = [
    ("stn-yurikamome", "station", 3349961080, None, None, "東京ビッグサイト駅 (ゆりかもめ U11)",
     "Tokyo Big Sight Stn (Yurikamome)", "About 3 min walk (official)"),
    ("stn-rinkai", "station", None, 35.63444, 139.79175, "国際展示場駅 (りんかい線)",
     "Kokusai-Tenjijo Stn (Rinkai Line)", "About 7 min walk (official). Coordinate from OSM via Overpass, outside the extract bbox"),
]


def to_local(lat: float, lng: float) -> tuple[float, float]:
    return ((lng - ORIGIN[1]) * M_PER_DEG_LNG, (ORIGIN[0] - lat) * M_PER_DEG_LAT)


def ring(way, nodes) -> list[tuple[float, float]]:
    pts = [nodes[n] for n in way["nodes"]]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    return pts


def area_centroid(poly: list[tuple[float, float]]) -> tuple[float, float, float]:
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        c = x0 * y1 - x1 * y0
        a += c
        cx += (x0 + x1) * c
        cy += (y0 + y1) * c
    a /= 2
    if abs(a) < 1e-9:
        xs, ys = zip(*poly)
        return 0.0, sum(xs) / len(xs), sum(ys) / len(ys)
    return abs(a), cx / (6 * a), cy / (6 * a)


def convex_hull(pts):
    pts = sorted(set(pts))
    if len(pts) <= 2:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def min_area_rect(poly):
    """Minimum-area bounding rectangle. Returns frame with u = long axis.

    frame.origin is the rectangle corner that becomes (u=0, v=0); a point is
    origin + u*w*U + v*h*V where U is the long-axis unit vector and V is U
    rotated +90deg in the (x east, y south) frame. angleDeg = atan2(U.y, U.x).
    """
    hull = convex_hull(poly)
    best = None
    for (x0, y0), (x1, y1) in zip(hull, hull[1:] + hull[:1]):
        ang = math.atan2(y1 - y0, x1 - x0)
        c, s = math.cos(ang), math.sin(ang)
        us = [x * c + y * s for x, y in hull]
        vs = [-x * s + y * c for x, y in hull]
        a = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or a < best[0]:
            best = (a, ang, min(us), max(us), min(vs), max(vs))
    _, ang, u0, u1, v0, v1 = best
    w, h = u1 - u0, v1 - v0
    if h > w:  # make u the long axis
        ang += math.pi / 2
        c, s = math.cos(ang), math.sin(ang)
        us = [x * c + y * s for x, y in hull]
        vs = [-x * s + y * c for x, y in hull]
        u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
        w, h = u1 - u0, v1 - v0
    # normalise angle into (-90, 90]
    while ang <= -math.pi / 2:
        ang += math.pi
        u0, u1 = -u1, -u0
        v0, v1 = -v1, -v0
    while ang > math.pi / 2:
        ang -= math.pi
        u0, u1 = -u1, -u0
        v0, v1 = -v1, -v0
    c, s = math.cos(ang), math.sin(ang)
    ox, oy = u0 * c - v0 * s, u0 * s + v0 * c
    return {
        "origin": [round(ox, 2), round(oy, 2)],
        "angleDeg": round(math.degrees(ang), 3),
        "w": round(w, 2),
        "h": round(h, 2),
    }


def main(src: str, dst: str) -> None:
    d = json.load(open(src, encoding="utf-8"))
    nodes = {e["id"]: (e["lat"], e["lon"]) for e in d["elements"] if e["type"] == "node"}
    ways = {e["id"]: e for e in d["elements"] if e["type"] == "way"}

    features = []
    for fid, kind, wid, ja, en, zone, level, note in WAY_FEATURES:
        if wid not in ways:
            raise SystemExit(f"OSM way {wid} ({fid}) missing from extract - wrong bbox or OSM changed")
        geo = ring(ways[wid], nodes)
        loc = [to_local(lat, lng) for lat, lng in geo]
        area, cx, cy = area_centroid(loc)
        f = {
            "id": fid,
            "kind": kind,
            "name": {"ja": ja, "en": en},
            "zone": zone,
            "level": level,
            "osm": f"way/{wid}",
            "polygonLatLng": [[round(lat, 7), round(lng, 7)] for lat, lng in geo],
            "polygon": [[round(x, 2), round(y, 2)] for x, y in loc],
            "centroid": [round(cx, 2), round(cy, 2)],
            "areaM2": round(area),
        }
        if kind == "hall":
            f["frame"] = min_area_rect(loc)
        if note:
            f["note"] = note
        features.append(f)

    for fid, ja, en, zone, level, note in MISSING_HALLS:
        features.append({
            "id": fid, "kind": "hall", "name": {"ja": ja, "en": en}, "zone": zone,
            "level": level, "osm": None, "polygonLatLng": None, "polygon": None,
            "centroid": None, "areaM2": None, "frame": None, "note": note,
        })

    for pid, kind, nid, lat, lng, ja, en, note in POINTS:
        if nid is not None:
            if nid not in nodes:
                raise SystemExit(f"OSM node {nid} ({pid}) missing from extract")
            lat, lng = nodes[nid]
        x, y = to_local(lat, lng)
        features.append({
            "id": pid, "kind": kind, "name": {"ja": ja, "en": en}, "zone": "other",
            "osm": f"node/{nid}" if nid else None,
            "pointLatLng": [round(lat, 7), round(lng, 7)],
            "point": [round(x, 2), round(y, 2)],
            "note": note,
        })

    out = {
        "schema": "venue/1",
        "id": "tokyo-big-sight",
        "name": {"ja": "東京ビッグサイト", "en": "Tokyo Big Sight"},
        "attribution": "Geometry (c) OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright",
        "generated": {"by": "tools/venue/build_venue.py", "on": date.today().isoformat()},
        "frame": {
            "origin": {"lat": ORIGIN[0], "lng": ORIGIN[1]},
            "axes": "x = metres east, y = metres south (SVG-style)",
            "mPerDegLat": M_PER_DEG_LAT,
            "mPerDegLng": round(M_PER_DEG_LNG, 3),
        },
        "features": features,
    }
    with open(dst, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"wrote {dst}: {len(features)} features")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
