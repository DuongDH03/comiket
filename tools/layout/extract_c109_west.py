"""Extract C109 West hall (W1, W2) space positions from the official map PDF.

Usage (from repo root; the PDF stays outside the repo, see D4/D11):
    python -I tools/layout/extract_c109_west.py <C109Map_w12_B4.pdf> [--check] [--dry-run]

Source: https://www.comiket.co.jp/info-a/C109/C109Map_w12_B4.pdf (linked from the
official C109 map page). Dependencies: stdlib + pdfplumber.

Same drawing conventions as the East map (see extract_c109_east.py, whose helpers this
reuses): islands are two-column cell stacks cut into sections, numbered up the right
column from the bottom and back down the left column; digits are outlined glyphs, so
letters and wall numbering are hand-read constants below.

Reads/writes data/events/c109/c109.layout.json: replaces the W1/W2 blocks, keeps
everything else (East blocks, corporate booths, hall frames).
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import pdfplumber

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I drops the script dir
import extract_c109_east as E  # noqa: E402
from layout_io import dump_layout  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
LAYOUT = REPO / "data" / "events" / "c109" / "c109.layout.json"
VENUE = REPO / "data" / "venue" / "tokyo-big-sight.venue.json"
EVENT = REPO / "data" / "events" / "c109" / "event.json"

# --------------------------------------------------------------------------------------
# Hand-read facts (from 110-300 dpi renders of the PDF)
# --------------------------------------------------------------------------------------
# One page: 西1 on the left half, 西2 on the right (partition at x ~ 520 pt). Each hall
# is an L: a top band of 11 islands across the hall and a lower column of 5 islands on
# the outer side; the atrium side (page bottom middle) has no islands.
# Island letters in ascending page x, read from the letters printed in the cross aisle.
CFG = {"island_w": (23.5, 24.5), "wall_box": "rect"}
BAND_SPLIT_Y = 372.0  # top band sections end at 365, lower column starts at 385
PARTITION_X = 516.0
ISLANDS = {
    ("W1", "top"): "ふひはのねぬになとてつ",
    ("W1", "low"): "むみまほへ",
    ("W2", "top"): "ちたそせすしさこけくき",
    ("W2", "low"): "かおえうい",
}
# Wall blocks: め (W1) and あ (W2). Each group: (centre x, centre y, first, last, order),
# order = direction in which numbers ascend inside the group. Cells are spaced evenly
# along the drawn box (the separator detection miscounts a few boxes).
# W1 め: bottom wall 1-15 right->left; left wall bottom->top 16..39 (19-21 and 34-36 are
# single boxes, 20 is shaded); top wall left->right 40..57; middle wall 61|60|59|58;
# lower column's inner wall 66-69, 70-73 top->bottom. 62-65 are not drawn.
# W2 あ (mirror image): bottom wall 1-15 left->right; right wall 22..39 bottom->top (35
# shaded; 16-21 are not drawn, the restroom block is there); top wall right->left
# 40..57; middle 58|59|60|61; inner wall 66-69, 70-73 top->bottom.
WALL_BLOCK = {"W1": "め", "W2": "あ"}
WALL_GROUPS = {
    "W1": [
        (188, 672, 1, 15, "x-"),
        (84, 625, 16, 18, "y-"), (75, 586, 19, 19, ""), (75, 572, 20, 20, ""), (75, 558, 21, 21, ""),
        (84, 519, 22, 24, "y-"), (84, 425, 25, 27, "y-"), (84, 321, 28, 30, "y-"), (84, 229, 31, 33, "y-"),
        (75, 192, 34, 34, ""), (75, 177, 35, 35, ""), (75, 161, 36, 36, ""), (84, 124, 37, 39, "y-"),
        (130, 82, 40, 42, "x+"), (172, 75, 43, 43, ""), (188, 75, 44, 44, ""), (203, 75, 45, 45, ""),
        (244, 82, 46, 48, "x+"), (350, 82, 49, 51, "x+"),
        (392, 75, 52, 52, ""), (408, 75, 53, 53, ""), (424, 75, 54, 54, ""), (462, 82, 55, 57, "x+"),
        (351, 280, 58, 61, "x-"),
        (299, 523, 66, 69, "y+"), (299, 623, 70, 73, "y+"),
    ],
    "W2": [
        (855, 674, 1, 15, "x+"),
        (960, 519, 22, 24, "y-"), (960, 425, 25, 27, "y-"), (960, 321, 28, 30, "y-"), (960, 229, 31, 33, "y-"),
        (965, 192, 34, 34, ""), (965, 177, 35, 35, ""), (965, 161, 36, 36, ""), (959, 124, 37, 39, "y-"),
        (908, 82, 40, 42, "x-"), (868, 75, 43, 43, ""), (853, 75, 44, 44, ""), (837, 75, 45, 45, ""),
        (796, 82, 46, 48, "x-"), (691, 82, 49, 51, "x-"),
        (650, 75, 52, 52, ""), (635, 75, 53, 53, ""), (619, 75, 54, 54, ""), (577, 82, 55, 57, "x-"),
        (690, 280, 58, 61, "x+"),
        (742, 523, 66, 69, "y+"), (742, 623, 70, 73, "y+"),
    ],
}
# Printed note: 「き」ブロック2日目はありません (block き does not exist on day 2).
NOTES = ["w12: 「き」ブロック2日目はありません (block き does not exist on day 2).",
         "w12: め62-65 and あ16-21, 62-65 are not drawn."]

# Page -> hall frame. Orientation evidence:
#  * 西1 is drawn left of 西2; in the venue frame W2 lies WSW of W1 (+v of both frames),
#    so page right = +v. A map isn't mirrored, so page up = +u (SSE).
#  * Check: the atrium (no islands, page bottom middle between the two lower columns) is
#    at u 0.35 on W1's v = 1 edge and u 0.33 on W2's v = 0 edge in OSM, i.e. near the
#    NNW end (page bottom) on the W1/W2 side, as drawn. Same orientation as the
#    corporate pamphlet (D17).
#  * The halls are L-shaped in OSM too (W1: full width for u > 0.64, the outer column
#    v < 0.467 below that; W2: u > 0.63, column v > 0.472). The schematic's L has other
#    proportions, so each axis is piecewise linear through the L's inner corner: the
#    middle wall under 58-61 (y ~ 284) and the lower column's inner wall (x ~ 303 / 738,
#    just outside 66-73). Outer extents: the outermost drawn wall/pillar pieces of each
#    half (x 42-506 / 534-994, y 42-693). Scales then agree: 4.4 pt/m below the corner
#    and 4.65 pt/m above it along u.
XFORM = {
    "W1": {"u": [(693.0, 0.0), (284.0, 0.64), (42.0, 1.0)], "v": [(42.0, 0.0), (303.0, 0.467), (506.0, 1.0)]},
    "W2": {"u": [(691.0, 0.0), (284.0, 0.63), (42.6, 1.0)], "v": [(534.0, 0.0), (738.0, 0.472), (994.0, 1.0)]},
}


def _pw(pts: list[tuple[float, float]], p: float) -> float:
    """Piecewise-linear map through (page, frame) points; extrapolates at the ends."""
    pts = sorted(pts)
    for (p0, f0), (p1, f1) in zip(pts, pts[1:]):
        if p <= p1 or (p1, f1) == pts[-1]:
            if p >= p0 or (p0, f0) == pts[0]:
                return f0 + (p - p0) * (f1 - f0) / (p1 - p0)
    raise AssertionError


def to_uv(hall: str, x: float, y: float) -> tuple[float, float]:
    t = XFORM[hall]
    return _pw(t["u"], y), _pw(t["v"], x)


def wall_runs(page, hall: str, boxes: list[dict]) -> list[list[tuple[int, float, float]]]:
    runs = []
    for cx, cy, lo, hi, order in WALL_GROUPS[hall]:
        b = min(boxes, key=lambda b: math.dist((cx, cy), b["c"]))
        if math.dist((cx, cy), b["c"]) > 3:
            raise SystemExit(f"{hall} wall {lo}-{hi}: no box near ({cx}, {cy})")
        n = hi - lo + 1
        (ax, ay), (bx, by) = b["a"], b["b"]
        pts = [(ax + (bx - ax) * (i + 0.5) / n, ay + (by - ay) * (i + 0.5) / n) for i in range(n)]
        if order:
            pts.sort(key=E._sort_key(order))
        runs.append([(lo + i, x, y) for i, (x, y) in enumerate(pts)])
    return runs


def boxes_on(page) -> list[dict]:
    out = []
    raw = []
    for r in page.rects:
        if r["stroke"] and 7.0 <= min(r["width"], r["height"]) <= 9.5 and max(r["width"], r["height"]) >= 7.0:
            raw.append(E._box_from_pts([(r["x0"], r["top"]), (r["x1"], r["top"]), (r["x1"], r["bottom"]), (r["x0"], r["bottom"])]))
    for c in page.curves:
        if not c["fill"] and c["stroke"] and len(c["pts"]) in (4, 5):
            b = E._box_from_pts(c["pts"])
            if b and 7.0 < b["thick"] < 9.5 and b["len"] > 7:
                raw.append(b)
    for b in raw:
        if b is None:
            continue
        c = ((b["a"][0] + b["b"][0]) / 2, (b["a"][1] + b["b"][1]) / 2)
        if not any(math.dist(c, o["c"]) < 1 for o in out):
            out.append({**b, "c": c})
    return out


def extract(path: str) -> dict[tuple[str, str], list]:
    blocks: dict[tuple[str, str], list] = {}
    with pdfplumber.open(path) as pdf:
        page = pdf.pages[0]
        secs = E.find_sections(page, CFG)
        for (hall, band), letters in ISLANDS.items():
            mine = [
                s for s in secs
                if (s["xc"] < PARTITION_X) == (hall == "W1") and (s["top"] < BAND_SPLIT_Y) == (band == "top")
            ]
            islands = E.group_islands(mine)
            if len(islands) != len(letters):
                raise SystemExit(f"{hall} {band}: {len(islands)} islands found, {len(letters)} letters specified")
            for letter, isl in zip(letters, islands):
                blocks[(hall, letter)] = E.number_island(isl)
        boxes = boxes_on(page)
        for hall in ("W1", "W2"):
            blocks[(hall, WALL_BLOCK[hall])] = wall_runs(page, hall, boxes)
    return blocks


def build(blocks) -> tuple[list[dict], list[tuple]]:
    out, cells = [], []
    for (hall, letter), runs in blocks.items():
        out_runs = []
        for run in runs:
            run = sorted(run)
            uvs = [to_uv(hall, x, y) for _, x, y in run]
            for (n, _, _), (u, v) in zip(run, uvs):
                cells.append((hall, letter, n, u, v))
            out_runs.append({"from": run[0][0], "to": run[-1][0],
                             "a": [round(uvs[0][0], 4), round(uvs[0][1], 4)],
                             "b": [round(uvs[-1][0], 4), round(uvs[-1][1], 4)]})
        out_runs.sort(key=lambda r: r["from"])
        out.append({"hall": hall, "block": letter, "runs": out_runs})
    out.sort(key=lambda b: (b["hall"], b["block"] not in "めあ", b["block"]))
    return out, cells


def check(cells, out) -> bool:
    venue = json.loads(VENUE.read_text(encoding="utf-8"))
    event = json.loads(EVENT.read_text(encoding="utf-8"))
    halls = {f["id"]: f for f in venue["features"] if f.get("kind") == "hall"}
    ok = True
    for hall in ("W1", "W2"):
        idx = next(e for e in event["blockIndex"] if e["hall"] == hall and "blocks" in e)
        got = "".join(sorted(b["block"] for b in out if b["hall"] == hall))
        want = "".join(sorted(idx["blocks"]))
        print(f"{hall}: blocks {'match' if got == want else 'DIFFER'} the event block index ({len(got)})")
        ok &= got == want
        fr = halls[hall]["frame"]
        a = math.radians(fr["angleDeg"])
        outside = 0
        n = 0
        for h, letter, num, u, v in cells:
            if h != hall:
                continue
            n += 1
            x = fr["origin"][0] + u * fr["w"] * math.cos(a) - v * fr["h"] * math.sin(a)
            y = fr["origin"][1] + u * fr["w"] * math.sin(a) + v * fr["h"] * math.cos(a)
            if not E_point_in_poly((x, y), halls[hall]["polygon"]):
                outside += 1
            if not (0 <= u <= 1 and 0 <= v <= 1):
                print(f"  {hall} {letter}{num}: uv out of range ({u:.3f}, {v:.3f})")
                ok = False
        print(f"  {n} spaces, {outside} outside the OSM polygon")
        ok &= outside == 0
    return ok


def E_point_in_poly(p, poly) -> bool:
    x, y = p
    inside = False
    for i in range(len(poly)):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    out, cells = build(extract(args.pdf))
    print(f"{len(out)} blocks, {sum(len(b['runs']) for b in out)} runs, {len(cells)} spaces")
    ok = check(cells, out) if args.check else True
    if args.dry_run:
        return 0 if ok else 1
    layout = json.loads(LAYOUT.read_text(encoding="utf-8"))
    layout["blocks"] = [b for b in layout["blocks"] if b["hall"] not in ("W1", "W2")] + out
    LAYOUT.write_text(dump_layout(layout), encoding="utf-8", newline="\n")
    print("wrote", LAYOUT.relative_to(REPO))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
