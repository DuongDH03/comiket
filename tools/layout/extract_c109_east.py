"""Extract C109 East hall (E1, E2, E3, E7) space positions from the official map PDFs.

Usage (from repo root; the PDFs stay outside the repo, see D4):
    python -I tools/layout/extract_c109_east.py <C109Map_e123.pdf> <C109Map_e7.pdf> \
        [--out data/events/c109/c109.layout.json] [--cells <debug.json>] [--check]

    --cells   also write every extracted cell (page coords, number, uv) to a debug JSON,
              for overlay renders. Keep that file out of the repo: it is derived from the PDF.
    --check   validate the result against data/events/c109/event.json (blockIndex),
              data/venue/tokyo-big-sight.venue.json (every space inside its hall polygon)
              and print per-block counts and the research spot checks.

Dependencies: Python stdlib + pdfplumber. Open untrusted PDFs with `python -I`.

How it works
------------
The PDFs are vector drawings, but every digit and letter is an outlined glyph, so numbers
cannot be read as text. Geometry is read from the drawing; the facts that come from
reading glyphs (which letter labels which island, which way the wall numbers run) are
hand-specified constants below, each with the evidence it was read from.

* Islands. Each block letter is one island, two columns wide, cut into vertical
  "sections" by cross aisles. Each section has a thin vertical divider between its two
  columns (a page rect <0.3 pt wide); the divider gives the section's x centre, top and
  bottom. Row separators are rects (and, in e7, lines) exactly one island wide.
  Rows in a section = separators + 1.
  Numbering, read from the renders and identical in both PDFs: the right-hand column
  starts at 1 in the bottom row of the bottom section and counts up to the top; the left
  column continues at the top row of the top section and counts down to the bottom.
  Black (filled) cells in E7 are pillars; they keep their number slot (e.g. J has 31,
  black, black, 34), so they are kept as positions in the runs.
* Wall block (ア in E1-3, A in E7). Groups of 1-4 boxed cells along the walls, with
  separator lines between cells. Groups are put in path order per hall and numbered from
  the hand-read ranges in WALL_RANGES (the script checks every group's cell count).
* Page -> hall frame. The maps are schematic, so each hall is mapped per axis
  (affine, non-uniform scale) from its page outline to the hall frame of the venue
  JSON (u along the long side w, v along h). See HALL_XFORM for the evidence.
* Output: one run per column per section (islands) or per wall group, a = centre of the
  cell numbered `from`, b = centre of the cell numbered `to`, so every space lands on its
  own drawn cell (resolve.ts interpolates linearly between a and b).
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
from pathlib import Path

import pdfplumber

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -I drops the script dir
from layout_io import dump_layout, load_existing  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
DEFAULT_OUT = REPO / "data" / "events" / "c109" / "c109.layout.json"

# --------------------------------------------------------------------------------------
# Hand-specified facts (read visually from 250-300 dpi renders of the PDFs)
# --------------------------------------------------------------------------------------

# Island block letters, in ascending page x, per PDF band.
# e123.pdf (one page, halls left->right = 東3, 東2, 東1). Evidence: the block letters
# printed in the central cross aisle (y ~ 318-345 pt) sit directly under these islands:
#   ユ87 ヤ111 モ134 メ157 | ム200 ミ223 マ244 ホ266 ヘ288 フ309 ヒ331            (E3)
#   ハ365 | ノ397 ネ421 ヌ444 ニ467 ナ489 | ト525 テ547 ツ570 チ592 タ614 ソ637 セ660 | ス692 (E2)
#   シ722 サ744 コ767 ケ788 | ク822 キ845 カ867 オ890 エ913 ウ936 イ959              (E1)
# ハ, ノ, セ, ス are the short islands (24 rows per column) next to the hall partitions.
# ス is drawn under the E1/E2 partition housing, but the official placement notices
# (「木曜日 東地区 “ス”ブロック－NN (東２ホール)」, ス01-ス42) put it in 東2, so it is E2.
# There is no ヨ anywhere on the C109 map (E3 has only 11 islands: ユ…メ, ム…ヒ).
E123_ISLANDS = {
    "E3": "ユヤモメムミマホヘフヒ",
    "E2": "ハノネヌニナトテツチタソセス",
    "E1": "シサコケクキカオエウイ",
}
# e7.pdf. Upper band (above the dotted cross line at y ~ 370) and lower band.
# Evidence: letters printed under each island: M141 L173 K204 J235 I276 H308 G338 F380
# E410 D441 C470 B499 (upper); W141 V173 U204 T235 S276 R309 Q339 P380 O410 N441 (lower).
E7_ISLANDS_UPPER = "MLKJIHGFEDCB"
E7_ISLANDS_LOWER = "WVUTSRQPON"
E7_BAND_SPLIT_Y = 375.0

# Wall blocks: group path order per hall and the number range of each group in that
# order. orient: "V" vertical group, "H" horizontal, "D" diagonal (E7 slanted wall).
# sort: "y-" bottom->top, "y+" top->bottom, "x-" right->left (groups AND cells in them).
WALL_BLOCK = {"E1": "ア", "E2": "ア", "E3": "ア", "E7": "A"}
WALL_ORDER = {
    # E1: right wall 01 (bottom) up to 22 (top), then top wall right->left 23..39.
    "E1": [("V", "y-"), ("H", "x-")],
    # E2: top wall right->left 40..56.
    "E2": [("H", "x-")],
    # E3: top wall right->left 57..73, then left wall top->bottom 74..95.
    "E3": [("H", "x-"), ("V", "y+")],
    # E7: slanted wall bottom-left -> top-right 01..18, top wall right->left 19..34,
    # left wall top->bottom 35..48.
    "E7": [("D", "y-"), ("H", "x-"), ("V", "y+")],
}
WALL_RANGES = {
    # Read from renders: e1_right*.png (right wall: 1-3, 4-7, 8-11, 12-15, 16-19, 20-22),
    # top_e1.png (24|23, 25, 27|26, 29|28, 32|31|30, 34|33, 37|36|35, 39|38).
    "E1": [(1, 3), (4, 7), (8, 11), (12, 15), (16, 19), (20, 22),
           (23, 24), (25, 25), (26, 27), (28, 29), (30, 32), (33, 34), (35, 37), (38, 39)],
    # top_e2.png: 41|40, 44|43|42, 46|45, 49|48|47, 51|50, 54|53|52, 56|55.
    "E2": [(40, 41), (42, 44), (45, 46), (47, 49), (50, 51), (52, 54), (55, 56)],
    # top_e3.png: 58|57, 61|60|59, 63|62, 66|65|64, 68|67, 70|69, 71, 73|72;
    # left wall (e3_mid.png, e3_left_low.png): 74-76, 77-80, 81-84, 85-88, then a gap
    # with no cells drawn, then 93-95. ア89-92 are not on the C109 map.
    "E3": [(57, 58), (59, 61), (62, 63), (64, 66), (67, 68), (69, 70), (71, 71), (72, 73),
           (74, 76), (77, 80), (81, 84), (85, 88), (93, 95)],
    # e7_diag*.png: 1-4, 5-8, 9-11, 12-15, 16-18 up the slanted wall; e7_a/b.png: top
    # 22..19, 26..23, 30..27, 34..31 (right->left); e7_left.png: 35-38, 39-42, 43-44, 45-48.
    "E7": [(1, 4), (5, 8), (9, 11), (12, 15), (16, 18),
           (19, 22), (23, 26), (27, 30), (31, 34),
           (35, 38), (39, 42), (43, 44), (45, 48)],
}

# Page -> hall frame, per axis: (page axis, page value A, frame value A, page value B,
# frame value B). Frames are the venue JSON hall frames (u = long side w, v = h,
# V = U rotated +90 deg in the x-east / y-south frame).
#
# E1-E3 (e123.pdf). Orientation evidence:
#   * The page shows 東3, 東2, 東1 left to right. In the venue frame E1 -> E2 -> E3 runs
#     along -V (ENE), so page right = +V. A map is not mirrored, so page up = +U
#     (U is V rotated -90 deg). So u runs up the page (u=0 at the galleria side, the page
#     bottom, where the circle entrance and galleria toilets are) and v runs left->right.
#   * Hall outline: the top band of toilets/rooms (y 137.1-161.4) is the protruding
#     strip that the OSM polygons show at u > 0.90-0.96 over most of the width; the main
#     wall at y 161.4 maps to u = 0.93 (OSM: 0.963 / 0.943 / 0.901 for E1 / E2 / E3).
#   * x edges: outer walls at x 36.3 (E3) and 1004.4 (E1); hall partitions are the
#     centres of the partition housings drawn top and bottom (x 355.5-389.8 and
#     665.6-699.9). Page/real scale is then 3.59, 3.51, 3.46 pt/m across E3, E2, E1 and
#     3.43 pt/m along u, i.e. the shell is drawn nearly to scale.
#   * ハ and ス are drawn under the partition housings (ハ's columns at x 361 and 370 are
#     left of the E2/E3 partition at 372.6; ス's at x 687 and 696 are right of the E1/E2
#     partition at 682.8) but both are 東2, so their v falls just outside E2's 0..1.
#     Such a block is shifted whole along v until its outer column is on the frame edge
#     (about 1-4 m), so its two columns stay apart. Reported by --check.
# E7 (e7.pdf). Orientation evidence: the page outline is a right trapezoid: long top
# wall, long left wall, short bottom wall, slanted right wall. The OSM polygon in frame
# coords has the same shape only with u = page x and v = page y (non-mirrored). Matching
# features (page -> frame, predicted vs OSM):
#   slanted wall meets bottom wall x 375.0 -> u 0.477 (OSM 0.476)
#   left wall step below the toilet block y 347 -> v 0.488 (OSM 0.483)
#   chamfer start (78.9, 543.2) -> (0.054, 0.805) (OSM (0.051, 0.836))
#   top-right protrusion x 658.7-740.2, above the top wall -> u 0.884-1.0, v < 0.052
#   (OSM bump u 0.888-1.0, v 0-0.051)
E123_U = ("y", 491.2, 0.0, 137.1, 1.0)
HALL_XFORM = {
    "E3": {"u": E123_U, "v": ("x", 36.3, 0.0, 372.6, 1.0)},
    "E2": {"u": E123_U, "v": ("x", 372.6, 0.0, 682.8, 1.0)},
    "E1": {"u": E123_U, "v": ("x", 682.8, 0.0, 1004.4, 1.0)},
    "E7": {"u": ("x", 42.4, 0.002, 740.6, 1.0), "v": ("y", 77.3, 0.052, 663.7, 1.0)},
}
# Page x ranges used to assign wall groups to E1-E3 (same as the v edges above).
E123_HALL_X = {"E3": (36.3, 372.6), "E2": (372.6, 682.8), "E1": (682.8, 1004.4)}

# Printed notes worth keeping (not used in the geometry):
NOTES = [
    "e123: 「イ」ブロック3日目はありません (block イ does not exist on day 3), printed beside E1 イ.",
    "e7: 「N・O」ブロック3日目はありません (blocks N and O do not exist on day 3).",
    "e123: ア89-92 are not drawn (gap on the E3 left wall between ア88 and ア93).",
    "e7: black cells are pillars and keep their number slot.",
]

# Per-PDF drawing constants (pt).
E123_CFG = {"island_w": (18.0, 18.8), "wall_box": "rect"}
E7_CFG = {"island_w": (20.3, 20.9), "wall_box": "curve"}

# --------------------------------------------------------------------------------------


def _dedupe(values: list[float], tol: float = 1.0) -> list[float]:
    out: list[float] = []
    for v in sorted(values):
        if out and v - out[-1] < tol:
            out[-1] = (out[-1] + v) / 2
        else:
            out.append(v)
    return out


def find_sections(page, cfg) -> list[dict]:
    """Island sections: one per thin vertical column divider."""
    wlo, whi = cfg["island_w"]
    dividers = [r for r in page.rects if r["width"] < 0.3 and r["height"] > 15]
    seps = []  # (y, x0, x1)
    for r in page.rects:
        if wlo <= r["width"] <= whi and r["height"] < 1.6:
            seps.append(((r["top"] + r["bottom"]) / 2, r["x0"], r["x1"]))
    for ln in page.lines:
        if abs(ln["top"] - ln["bottom"]) < 0.05 and wlo <= ln["x1"] - ln["x0"] <= whi:
            seps.append((ln["top"], ln["x0"], ln["x1"]))
    sections = []
    for d in dividers:
        xc = (d["x0"] + d["x1"]) / 2
        top, bottom = d["top"], d["bottom"]
        mine = [s for s in seps if s[1] < xc < s[2] and top + 0.6 < s[0] < bottom - 0.6]
        if not mine:
            raise SystemExit(f"no row separators for divider at x={xc:.1f} y={top:.1f}")
        x0 = statistics.median(s[1] for s in mine)
        x1 = statistics.median(s[2] for s in mine)
        bounds = [top] + _dedupe([s[0] for s in mine]) + [bottom]
        heights = [b - a for a, b in zip(bounds, bounds[1:])]
        med = statistics.median(heights)
        if any(abs(h - med) > 0.2 * med for h in heights):
            raise SystemExit(f"irregular rows at x={xc:.1f} y={top:.1f}: {heights}")
        rows = [(a + b) / 2 for a, b in zip(bounds, bounds[1:])]
        sections.append({
            "xc": xc, "top": top, "bottom": bottom, "rows": rows,
            "left_x": (x0 + xc) / 2, "right_x": (xc + x1) / 2,
        })
    return sections


def group_islands(sections: list[dict], tol: float = 2.0) -> list[list[dict]]:
    """Group sections that share an x centre (one island = one block)."""
    islands: list[list[dict]] = []
    for s in sorted(sections, key=lambda s: s["xc"]):
        if islands and abs(islands[-1][0]["xc"] - s["xc"]) < tol:
            islands[-1].append(s)
        else:
            islands.append([s])
    return [sorted(i, key=lambda s: s["top"]) for i in islands]


def number_island(island: list[dict]) -> list[list[tuple[int, float, float]]]:
    """Return runs as lists of (number, page x, page y): one per column per section.

    Right column: 1 at the bottom row of the bottom section, counting up the page.
    Left column: continues at the top row of the top section, counting down.
    """
    runs = []
    n = 0
    for s in reversed(island):  # bottom section first
        run = []
        for y in reversed(s["rows"]):
            n += 1
            run.append((n, s["right_x"], y))
        runs.append(run)
    for s in island:  # top section first
        run = []
        for y in s["rows"]:
            n += 1
            run.append((n, s["left_x"], y))
        runs.append(run)
    return runs


def _box_from_pts(pts) -> dict | None:
    """Oriented rectangle from 4-5 corner points: centre line start/end and width."""
    p = [tuple(q) for q in pts]
    if len(p) == 5 and math.dist(p[0], p[4]) < 0.05:
        p = p[:4]
    if len(p) != 4:
        return None
    e = [(p[i], p[(i + 1) % 4]) for i in range(4)]
    lens = [math.dist(a, b) for a, b in e]
    if abs(lens[0] - lens[2]) > 0.2 or abs(lens[1] - lens[3]) > 0.2:
        return None
    # long axis along edge 0 or edge 1
    if lens[0] >= lens[1]:
        long_e, short_len = e[0], lens[1]
        mid_a = ((p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2)
        mid_b = ((p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2)
    else:
        long_e, short_len = e[1], lens[0]
        mid_a = ((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2)
        mid_b = ((p[3][0] + p[2][0]) / 2, (p[3][1] + p[2][1]) / 2)
    return {"a": mid_a, "b": mid_b, "len": math.dist(mid_a, mid_b), "thick": short_len}


def find_wall_groups(page, cfg) -> list[dict]:
    """Boxed wall-cell groups with their cell centres (in box order a -> b)."""
    boxes = []
    if cfg["wall_box"] == "rect":
        for r in page.rects:
            if r["stroke"] and 5.7 <= min(r["width"], r["height"]) <= 6.1 and max(r["width"], r["height"]) >= 5.7:
                pts = [(r["x0"], r["top"]), (r["x1"], r["top"]), (r["x1"], r["bottom"]), (r["x0"], r["bottom"])]
                boxes.append(_box_from_pts(pts))
        seg = []
        for r in page.rects:
            if min(r["width"], r["height"]) < 0.5 and 5.5 <= max(r["width"], r["height"]) <= 6.9:
                xm, ym = (r["x0"] + r["x1"]) / 2, (r["top"] + r["bottom"]) / 2
                seg.append((xm, ym))
    else:
        for c in page.curves:
            if c["fill"] or not c["stroke"] or len(c["pts"]) not in (4, 5):
                continue
            b = _box_from_pts(c["pts"])
            if b and 7.0 < b["thick"] < 9.5 and b["len"] > 7:
                boxes.append(b)
        seg = [((ln["x0"] + ln["x1"]) / 2, (ln["top"] + ln["bottom"]) / 2) for ln in page.lines
               if math.dist(ln["pts"][0], ln["pts"][-1]) < 10]
    groups = []
    for b in boxes:
        if b is None:
            continue
        (ax, ay), (bx, by) = b["a"], b["b"]
        L = b["len"]
        ux, uy = (bx - ax) / L, (by - ay) / L
        cuts = []
        for (mx, my) in seg:
            t = (mx - ax) * ux + (my - ay) * uy
            off = -(mx - ax) * uy + (my - ay) * ux
            if 0.5 < t < L - 0.5 and abs(off) < b["thick"] / 2 + 0.3:
                cuts.append(t)
        bounds = [0.0] + _dedupe(cuts) + [L]
        cells = [((t0 + t1) / 2) for t0, t1 in zip(bounds, bounds[1:])]
        pts = [(ax + ux * t, ay + uy * t) for t in cells]
        dx, dy = abs(bx - ax), abs(by - ay)
        orient = "H" if dy < 0.1 * L else "V" if dx < 0.1 * L else "D"
        groups.append({"orient": orient, "cells": pts,
                       "cx": (ax + bx) / 2, "cy": (ay + by) / 2})
    return groups


def _sort_key(order: str):
    axis, sign = order[0], order[1]
    i = 0 if axis == "x" else 1
    return (lambda p: -p[i]) if sign == "-" else (lambda p: p[i])


def number_wall(hall: str, groups: list[dict]) -> list[list[tuple[int, float, float]]]:
    ordered = []
    for orient, order in WALL_ORDER[hall]:
        key = _sort_key(order)
        gs = sorted((g for g in groups if g["orient"] == orient), key=lambda g: key((g["cx"], g["cy"])))
        for g in gs:
            ordered.append(sorted(g["cells"], key=key))
    ranges = WALL_RANGES[hall]
    if len(ordered) != len(ranges) or len(ordered) != len(groups):
        raise SystemExit(f"{hall} wall: {len(groups)} groups found, {len(ordered)} ordered, "
                         f"{len(ranges)} ranges specified")
    runs = []
    for cells, (lo, hi) in zip(ordered, ranges):
        if len(cells) != hi - lo + 1:
            raise SystemExit(f"{hall} wall group {lo}-{hi}: {len(cells)} cells drawn")
        runs.append([(lo + i, x, y) for i, (x, y) in enumerate(cells)])
    return runs


def to_uv(hall: str, x: float, y: float) -> tuple[float, float]:
    out = []
    for key in ("u", "v"):
        axis, pa, fa, pb, fb = HALL_XFORM[hall][key]
        p = x if axis == "x" else y
        out.append(fa + (p - pa) * (fb - fa) / (pb - pa))
    return out[0], out[1]


def extract(e123_path: str, e7_path: str):
    blocks: dict[tuple[str, str], list[list[tuple[int, float, float]]]] = {}

    with pdfplumber.open(e123_path) as pdf:
        page = pdf.pages[0]
        islands = group_islands(find_sections(page, E123_CFG))
        letters = [(h, c) for h in ("E3", "E2", "E1") for c in E123_ISLANDS[h]]
        if len(islands) != len(letters):
            raise SystemExit(f"e123: {len(islands)} islands found, {len(letters)} letters specified")
        for (hall, letter), isl in zip(letters, islands):
            blocks[(hall, letter)] = number_island(isl)
        groups = find_wall_groups(page, E123_CFG)
        for hall, (x0, x1) in E123_HALL_X.items():
            mine = [g for g in groups if x0 <= g["cx"] < x1]
            blocks[(hall, WALL_BLOCK[hall])] = number_wall(hall, mine)

    with pdfplumber.open(e7_path) as pdf:
        page = pdf.pages[0]
        secs = find_sections(page, E7_CFG)
        for band, letters7 in ((lambda s: s["top"] < E7_BAND_SPLIT_Y, E7_ISLANDS_UPPER),
                               (lambda s: s["top"] >= E7_BAND_SPLIT_Y, E7_ISLANDS_LOWER)):
            islands = group_islands([s for s in secs if band(s)])
            if len(islands) != len(letters7):
                raise SystemExit(f"e7: {len(islands)} islands in band, {len(letters7)} letters specified")
            for letter, isl in zip(letters7, islands):
                blocks[("E7", letter)] = number_island(isl)
        blocks[("E7", WALL_BLOCK["E7"])] = number_wall("E7", find_wall_groups(page, E7_CFG))

    return blocks


def build_layout(blocks):
    clamped = []
    cells = []
    out_blocks = []
    for (hall, letter), runs in blocks.items():
        out_runs = []
        # A block drawn under a partition: shift it whole along v into the frame.
        vs = [to_uv(hall, x, y)[1] for run in runs for _, x, y in run]
        dv = (0.999 - max(vs)) if max(vs) > 1.0 else (0.001 - min(vs)) if min(vs) < 0.0 else 0.0
        for run in runs:
            run = sorted(run)
            uvs = []
            for n, x, y in run:
                u, v = to_uv(hall, x, y)
                v += dv
                cu, cv = min(1.0, max(0.0, u)), min(1.0, max(0.0, v))
                if dv and n == run[0][0]:
                    clamped.append((hall, letter, f"shifted v by {dv:+.4f}"))
                if (cu, cv) != (u, v):
                    clamped.append((hall, letter, n, round(u, 4), round(v, 4)))
                uvs.append((cu, cv))
                cells.append({"hall": hall, "block": letter, "n": n, "x": round(x, 2),
                              "y": round(y, 2), "u": round(cu, 4), "v": round(cv, 4)})
            out_runs.append({"from": run[0][0], "to": run[-1][0],
                             "a": [round(uvs[0][0], 4), round(uvs[0][1], 4)],
                             "b": [round(uvs[-1][0], 4), round(uvs[-1][1], 4)]})
        out_runs.sort(key=lambda r: r["from"])
        out_blocks.append({"hall": hall, "block": letter, "runs": out_runs})
    order = {"E1": 0, "E2": 1, "E3": 2, "E7": 3}
    out_blocks.sort(key=lambda b: (order[b["hall"]], b["block"] not in "アA", b["block"]))
    # Keep what other tools wrote (corporate booths, South hall frames).
    prev = load_existing(Path(args.out))
    layout = {"schema": "layout/1", "event": "c109", "venue": "tokyo-big-sight", "basedOn": None,
              "hallFrames": prev.get("hallFrames", {}), "blocks": out_blocks,
              "booths": prev.get("booths", []), "pois": prev.get("pois", [])}
    return layout, cells, clamped


# --------------------------------------------------------------------------------------
# --check: validation against the event and venue data (same maths as web/src/data)
# --------------------------------------------------------------------------------------

SPOT_CHECKS = [  # (block, number, half, expected hall) from the research targets
    ("ア", 1, "ab", "E1"), ("ア", 37, "ab", "E1"), ("ア", 40, "ab", "E2"), ("ア", 53, "ab", "E2"),
    ("ア", 57, "ab", "E3"), ("ア", 59, "ab", "E3"), ("コ", 60, "b", "E1"),
    ("テ", 1, "ab", "E2"), ("ツ", 53, "b", "E2"), ("ナ", 2, "ab", "E2"),
    ("A", 11, "ab", "E7"), ("A", 48, "ab", "E7"), ("H", 12, "ab", "E7"),
]


def uv_to_xy(frame, u, v):
    a = math.radians(frame["angleDeg"])
    U = (math.cos(a), math.sin(a))
    V = (-math.sin(a), math.cos(a))
    return (frame["origin"][0] + u * frame["w"] * U[0] + v * frame["h"] * V[0],
            frame["origin"][1] + u * frame["w"] * U[1] + v * frame["h"] * V[1])


def point_in_polygon(p, poly):
    inside = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > p[1]) != (yj > p[1]) and p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_polygon(p, poly):
    if point_in_polygon(p, poly):
        return 0.0
    best = math.inf
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        vx, vy = b[0] - a[0], b[1] - a[1]
        l2 = vx * vx + vy * vy or 1
        t = max(0.0, min(1.0, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2))
        best = min(best, math.dist(p, (a[0] + t * vx, a[1] + t * vy)))
    return best


def hall_for(event, block, number):
    halls = []
    for e in event["blockIndex"]:
        if "blocks" in e and block in e["blocks"]:
            halls.append(e["hall"])
        elif e.get("block") == block and e["from"] <= number <= e["to"]:
            halls.append(e["hall"])
    return halls


def check(layout, clamped) -> int:
    event = json.loads((REPO / "data/events/c109/event.json").read_text(encoding="utf-8"))
    venue = json.loads((REPO / "data/venue/tokyo-big-sight.venue.json").read_text(encoding="utf-8"))
    feats = {f["id"]: f for f in venue["features"]}
    bad = 0
    total = 0
    per_hall: dict[str, int] = {}
    outliers = []
    for b in layout["blocks"]:
        hall, block = b["hall"], b["block"]
        nums: list[int] = []
        for r in b["runs"]:
            nums += list(range(min(r["from"], r["to"]), max(r["from"], r["to"]) + 1))
            for uv in (r["a"], r["b"]):
                if not all(0 <= c <= 1 for c in uv):
                    print(f"FAIL {hall} {block}: uv out of range {uv}")
                    bad += 1
        if len(nums) != len(set(nums)):
            print(f"FAIL {hall} {block}: runs overlap in number")
            bad += 1
        wrong = sorted({n for n in nums if hall_for(event, block, n) != [hall]})
        if wrong:
            print(f"FAIL {hall} {block}: numbers {wrong[:5]}... not indexed to {hall}")
            bad += 1
        print(f"  {hall} {block}: {len(nums):3d} spaces, {len(b['runs'])} runs, "
              f"numbers {min(nums)}-{max(nums)}" + ("" if max(nums) - min(nums) + 1 == len(nums)
                                                     else f" (missing {sorted(set(range(min(nums), max(nums) + 1)) - set(nums))})"))
        total += len(nums)
        per_hall[hall] = per_hall.get(hall, 0) + len(nums)
        frame = feats[hall]["frame"]
        poly = feats[hall]["polygon"]
        for r in b["runs"]:
            cnt = abs(r["to"] - r["from"]) + 1
            for i in range(cnt):
                for dt in (-0.25, 0.0, 0.25):  # half a, ab, half b
                    t = (i + 0.5 + dt) / cnt
                    u = r["a"][0] + t * (r["b"][0] - r["a"][0])
                    v = r["a"][1] + t * (r["b"][1] - r["a"][1])
                    xy = uv_to_xy(frame, u, v)
                    d = dist_to_polygon(xy, poly)
                    if d > 0:
                        outliers.append((hall, block, r["from"] + i if r["to"] >= r["from"] else r["from"] - i, dt, round(d, 2)))
    print(f"total spaces: {total}  per hall: {per_hall}")
    print(f"clamped to the frame (drawn outside the hall's page rectangle): {len(clamped)}")
    for c in clamped:
        print("   ", c)
    print(f"points outside their OSM hall polygon (incl. a/b halves): {len(outliers)}")
    for o in outliers[:40]:
        print("   ", o)

    print("spot checks:")
    for block, n, half, want in SPOT_CHECKS:
        halls = hall_for(event, block, n)
        found = None
        for b in layout["blocks"]:
            if b["block"] == block and b["hall"] in halls:
                for r in b["runs"]:
                    if min(r["from"], r["to"]) <= n <= max(r["from"], r["to"]):
                        found = (b["hall"], r)
        ok = found is not None and found[0] == want
        bad += 0 if ok else 1
        where = ""
        if found:
            r = found[1]
            cnt = abs(r["to"] - r["from"]) + 1
            t = (abs(n - r["from"]) + 0.5) / cnt
            u = r["a"][0] + t * (r["b"][0] - r["a"][0])
            v = r["a"][1] + t * (r["b"][1] - r["a"][1])
            where = f"u={u:.3f} v={v:.3f}"
        print(f"  {'OK  ' if ok else 'FAIL'} 東{block}{n:02d}{half}: index->{halls} layout->{found[0] if found else None} {where}")
    return bad


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("e123_pdf")
    ap.add_argument("e7_pdf")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--cells", help="write every extracted cell to this debug JSON (keep out of the repo)")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # block letters on a cp1252 console

    blocks = extract(args.e123_pdf, args.e7_pdf)
    layout, cells, clamped = build_layout(blocks)
    # Keep what other tools wrote (corporate booths, South hall frames).
    prev = load_existing(Path(args.out))
    for key in ("hallFrames", "booths", "pois"):
        layout[key] = prev.get(key) or layout[key]
    Path(args.out).write_text(dump_layout(layout), encoding="utf-8", newline="\n")
    print(f"wrote {args.out}: {len(layout['blocks'])} blocks, "
          f"{sum(len(b['runs']) for b in layout['blocks'])} runs, {len(cells)} cells")
    if args.cells:
        Path(args.cells).write_text(json.dumps({"cells": cells, "notes": NOTES}, ensure_ascii=False),
                                    encoding="utf-8")
    if args.check:
        return 1 if check(layout, clamped) else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
