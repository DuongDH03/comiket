"""Extract C109 corporate booth rectangles (West 3/4, South 3/4) from the official
corporate booth pamphlet, into data/events/c109/c109.layout.json -> "booths".

Usage (from repo root; the PDF stays outside the repo, see D4/D11):
    python -I tools/layout/extract_c109_corporate.py <C109_Kigyou_Booth_Pamphlet.pdf> [--check] [--dry-run]

Source: https://www.comiket.co.jp/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf
(linked from https://www.comiket.co.jp/info-a/C109/C109kigyou/). Dependencies: stdlib + pdfplumber.

How it works
------------
* Booth numbers are real text (fake-bold, so chars are deduped). Each booth is a filled
  rect/curve that contains its number. Tiny booths labelled outside their box (19xx)
  take the nearest small box under/over the label's leader line.
* Page -> venue: the maps are schematic, so one affine transform per floor plan is fitted
  (least squares) from wall corners of the drawn hall floor to the OSM hall polygons
  (WALL_PAIRS, read from the drawing's floor outline and the venue JSON). The residuals
  are printed with --check; a few metres is expected.
* Hall: the OSM hall polygon that contains the booth's centre (the pamphlet doesn't draw
  the W3/W4 boundary). The rect is stored in that hall's frame as [u, v, w, h].
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

import pdfplumber

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I drops the script dir
from layout_io import dump_layout  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
LAYOUT = REPO / "data" / "events" / "c109" / "c109.layout.json"
VENUE = REPO / "data" / "venue" / "tokyo-big-sight.venue.json"

# --------------------------------------------------------------------------------------
# Plans: pages (with x offsets, pages 10-11 of the print are one spread), the map area,
# and wall-corner correspondences page (pt) -> venue (m, x east / y south).
#
# West 3/4 (4F), pdf pages 9+10 (printed p.10-11). Orientation evidence:
#  - the overview inset on p.11 draws W3 as a strip and W4 as a band joined at a corner;
#  - in OSM, W3's south edge [69,108]-[36,130] lies on W4's north-west side at its
#    east-north-east end, so the band's left end (over W3) is W4's ENE end and page "up"
#    is south-south-east; W4 continues to the WSW (page right) ✓; band length 815 pt vs
#    W4 128 m and W3 width 293 pt vs 40 m agree (0.14-0.16 m/pt).
# Floor outline corners (main walls, door alcoves ignored) -> OSM vertices:
WEST = {
    "pages": [(9, 0.0), (10, 595.0)],
    "area": (0.0, 0.0, 900.0, 330.0 + 500.0),  # x0, top, x1, bottom in spread coords
    "map_bottom": {10: 330.0},  # p.11 below y=330 is the exhibitor list
    "halls": ["W3", "W4"],
    "pairs": [
        ((68, 40), (98, 151)),  # band top-left      = W4 ENE/SSE corner
        ((883, 40), (-8, 221)),  # band top-right     = W4 WSW/SSE corner
        ((883, 317), (-37, 178)),  # band bottom-right  = W4 WSW/NNW corner
        ((68, 317), (69, 108)),  # junction left      = W3 S-end east corner
        ((361, 317), (36, 130)),  # junction right     = W3 S-end west corner
        ((68, 792), (18, 30)),  # W3 bottom-left     = W3 N-end east corner
        ((361, 792), (-16, 52)),  # W3 bottom-right    = W3 N-end west corner
    ],
}

# South 3/4 (4F), pdf page 11 (printed p.12). OSM has no per-hall polygons in the South
# building, so the hall frames come from its main body: an oriented box at 56.4° (the
# venue's hall axis), u along the long side from the NNW end (towards West) to the SSE
# end, v towards WSW. In that frame (metres, u/v projected from the polygon's body
# vertices) the body is u 196..421, v 85..195 (the SSE-WSW corner is cut off in OSM).
# Orientation: the p.13 overview inset (same orientation as the West spread, where page
# up = SSE was checked against OSM) draws 南4 at the far end from West and 南3 nearer;
# p.12 draws S4 on top and S3 below, entrance arrow + booth info desk at the bottom
# (NNW, the side facing West). Scale check: 388 x 746 pt vs 110 x 225 m (0.28/0.30 m/pt).
# The two halls split at the drawing's waist (y = 420 pt).
SOUTH_ANGLE = 56.4
SOUTH_U = (196.0, 421.0)
SOUTH_V = (85.0, 195.0)
S_TOP, S_BOTTOM, S_LEFT, S_RIGHT, S_SPLIT = 47.0, 793.0, 52.0, 440.0, 420.0


def _suv(u, v):
    a = math.radians(SOUTH_ANGLE)
    return (u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a))


def _south_frame(u0, u1):
    o = _suv(u0, SOUTH_V[0])
    return {"origin": [round(o[0], 2), round(o[1], 2)], "angleDeg": SOUTH_ANGLE, "w": round(u1 - u0, 2), "h": round(SOUTH_V[1] - SOUTH_V[0], 2)}


_su_split = SOUTH_U[0] + (SOUTH_U[1] - SOUTH_U[0]) * (S_BOTTOM - S_SPLIT) / (S_BOTTOM - S_TOP)
SOUTH_FRAMES = {"S3": _south_frame(SOUTH_U[0], _su_split), "S4": _south_frame(_su_split, SOUTH_U[1])}
SOUTH = {
    "pages": [(11, 0.0)],
    "map_bottom": {},
    "halls": ["S3", "S4"],
    "pairs": [
        ((S_LEFT, S_BOTTOM), _suv(SOUTH_U[0], SOUTH_V[0])),
        ((S_RIGHT, S_BOTTOM), _suv(SOUTH_U[0], SOUTH_V[1])),
        ((S_LEFT, S_TOP), _suv(SOUTH_U[1], SOUTH_V[0])),
        ((S_RIGHT, S_TOP), _suv(SOUTH_U[1], SOUTH_V[1])),
    ],
}
PLANS = {"west": WEST, "south": SOUTH}
# Booths smaller than this (m) are leader-line markers, not booths.
MIN_BOOTH_M = 1.5


def fit_affine(pairs):
    """Least-squares [x', y'] = A [x, y, 1] (two independent 3-param fits)."""
    rows = [(px, py, 1.0) for (px, py), _ in pairs]

    def solve(target):
        # normal equations, 3x3
        m = [[sum(r[i] * r[j] for r in rows) for j in range(3)] for i in range(3)]
        b = [sum(r[i] * t for r, t in zip(rows, target)) for i in range(3)]
        # gaussian elimination
        for c in range(3):
            p = max(range(c, 3), key=lambda k: abs(m[k][c]))
            m[c], m[p] = m[p], m[c]
            b[c], b[p] = b[p], b[c]
            for k in range(3):
                if k != c:
                    f = m[k][c] / m[c][c]
                    m[k] = [a - f * d for a, d in zip(m[k], m[c])]
                    b[k] -= f * b[c]
        return [b[i] / m[i][i] for i in range(3)]

    ax = solve([w[0] for _, w in pairs])
    ay = solve([w[1] for _, w in pairs])
    return lambda x, y: (ax[0] * x + ax[1] * y + ax[2], ay[0] * x + ay[1] * y + ay[2])


def point_in_poly(p, poly):
    x, y = p
    inside = False
    for i in range(len(poly)):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def to_uv(frame, p):
    a = math.radians(frame["angleDeg"])
    dx, dy = p[0] - frame["origin"][0], p[1] - frame["origin"][1]
    return (
        (dx * math.cos(a) + dy * math.sin(a)) / frame["w"],
        (-dx * math.sin(a) + dy * math.cos(a)) / frame["h"],
    )


def booths_on(pdf, plan):
    """[(no, (x0, top, x1, bottom) in spread coords)]"""
    out = {}
    for pi, off in plan["pages"]:
        page = pdf.pages[pi].dedupe_chars()
        bottom = plan.get("map_bottom", {}).get(pi, 1e9)
        words = [
            w
            for w in page.extract_words()
            if re.fullmatch(r"[1-9]\d{2,3}", w["text"]) and (w["top"] + w["bottom"]) / 2 < bottom
        ]
        shapes = [
            o
            for o in page.rects + page.curves
            if o.get("fill") and (o["x1"] - o["x0"]) * (o["bottom"] - o["top"]) < 20000 and o["bottom"] < bottom
        ]
        for w in words:
            cx, cy = (w["x0"] + w["x1"]) / 2, (w["top"] + w["bottom"]) / 2
            ww = w["x1"] - w["x0"]
            inside = [s for s in shapes if s["x0"] <= cx <= s["x1"] and s["top"] <= cy <= s["bottom"] and s["x1"] - s["x0"] > ww]
            if inside:
                s = min(inside, key=lambda s: (s["x1"] - s["x0"]) * (s["bottom"] - s["top"]))
            else:
                # Small booth labelled outside: the nearest tiny box straight above/below.
                tiny = [
                    s
                    for s in shapes
                    if (s["x1"] - s["x0"]) < 14 and (s["bottom"] - s["top"]) < 14 and abs((s["x0"] + s["x1"]) / 2 - cx) < 6
                ]
                if not tiny:
                    print(f"  ! {w['text']}: no box found", file=sys.stderr)
                    continue
                s = min(tiny, key=lambda s: abs((s["top"] + s["bottom"]) / 2 - cy))
                if abs((s["top"] + s["bottom"]) / 2 - cy) > 24:
                    print(f"  ! {w['text']}: nearest tiny box too far", file=sys.stderr)
                    continue
            box = (s["x0"] + off, s["top"], s["x1"] + off, s["bottom"])
            if w["text"] in out and out[w["text"]] != box:
                print(f"  ! {w['text']}: two boxes, keeping the first", file=sys.stderr)
                continue
            out[w["text"]] = box
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    venue = json.loads(VENUE.read_text(encoding="utf-8"))
    halls = {f["id"]: f for f in venue["features"] if f.get("kind") == "hall"}
    layout = json.loads(LAYOUT.read_text(encoding="utf-8"))
    layout.setdefault("hallFrames", {}).update(SOUTH_FRAMES)
    frames = {**{k: v["frame"] for k, v in halls.items() if v.get("frame")}, **layout["hallFrames"]}

    def contains(h, p):
        if halls.get(h, {}).get("polygon"):
            return point_in_poly(p, halls[h]["polygon"])
        u, v = to_uv(frames[h], p)
        return 0 <= u <= 1 and 0 <= v <= 1
    event = json.loads((REPO / "data" / "events" / "c109" / "event.json").read_text(encoding="utf-8"))
    known = {b["no"]: b for b in event["corporateBooths"]}

    pdf = pdfplumber.open(args.pdf)
    booths = []
    for name, plan in PLANS.items():
        f = fit_affine(plan["pairs"])
        if args.check:
            res = [math.dist(f(*p), w) for p, w in plan["pairs"]]
            print(f"{name}: corner residuals (m) " + ", ".join(f"{r:.1f}" for r in res))
        for no, (x0, t, x1, b) in sorted(booths_on(pdf, plan).items(), key=lambda kv: int(kv[0])):
            corners = [f(x0, t), f(x1, t), f(x1, b), f(x0, b)]
            c = f((x0 + x1) / 2, (t + b) / 2)
            hall = next((h for h in plan["halls"] if contains(h, c)), None)
            if hall is None:
                # just outside the OSM outline (schematic drawing): nearest hall frame centre
                def d(h):
                    fr = frames[h]
                    u, v = to_uv(fr, c)
                    return math.hypot(max(0, abs(u - 0.5) - 0.5) * fr["w"], max(0, abs(v - 0.5) - 0.5) * fr["h"])

                hall = min(plan["halls"], key=d)
                print(f"  ~ {no}: outside the OSM halls by {d(hall):.1f} m, using {hall}", file=sys.stderr)
            uvs = [to_uv(frames[hall], p) for p in corners]
            u0, u1 = min(u for u, _ in uvs), max(u for u, _ in uvs)
            v0, v1 = min(v for _, v in uvs), max(v for _, v in uvs)
            clamp = lambda z: min(1.0, max(0.0, z))
            u0, u1, v0, v1 = clamp(u0), clamp(u1), clamp(v0), clamp(v1)
            if min((u1 - u0) * frames[hall]["w"], (v1 - v0) * frames[hall]["h"]) < MIN_BOOTH_M:
                print(f"  - {no}: marker, not a booth (skipped)", file=sys.stderr)
                continue
            rect = [round(u0, 4), round(v0, 4), round(u1 - u0, 4), round(v1 - v0, 4)]
            booths.append({"no": no, "hall": hall, "rect": rect})
            if args.check:
                k = known.get(no)
                note = ""
                if k and k.get("hall") and k["hall"] != hall:
                    note = f"  !! event.json says {k['hall']}"
                elif k:
                    note = f"  (event.json: {k.get('hall') or k.get('hallHint')})"
                w_m = (u1 - u0) * frames[hall]["w"]
                h_m = (v1 - v0) * frames[hall]["h"]
                print(f"  {no:>5} {hall}  centre ({c[0]:6.1f},{c[1]:6.1f})  {w_m:4.1f}x{h_m:4.1f} m{note}")

    print(f"{len(booths)} booths")
    if args.dry_run:
        return
    layout["booths"] = sorted(booths, key=lambda b: int(b["no"]))
    LAYOUT.write_text(dump_layout(layout), encoding="utf-8", newline="\n")
    print("wrote", LAYOUT.relative_to(REPO))


if __name__ == "__main__":
    main()
