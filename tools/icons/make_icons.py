"""Generate PWA icons into web/public (run: python -I tools/icons/make_icons.py).

Design (identity "Riso Catalogue", docs/DESIGN.md §3): newsprint paper square,
a blue pin plate printed slightly out of register under a pink pin, with a
paper-white star punched into the pin head, and a katakana ア (Ariake) in the
upper right, printed the same way (pink over a slightly offset blue plate).
The pin is shrunk a little and set down-left to give the ア room. ui/Brand.tsx
LogoMark is the same pin without the ア. The maskable variant keeps the mark
inside the 80% safe zone.
Needs Pillow.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "web" / "public"
PAPER = (243, 237, 226)  # --bg
PINK = (196, 28, 98)  # --accent
BLUE = (47, 71, 196)  # --accent-2
STAR = (255, 251, 244)  # --surface
RULE = (207, 194, 173)  # --hairline-strong

# Mark geometry in a 48x48 box (matches LogoMark's viewBox).
HEAD_C = (22.0, 20.5)
HEAD_R = 13.0
TIP = (22.0, 44.0)
PLATE_OFFSET = (4.0, 2.5)
STAR_PTS = [
    (22.0, 13.9), (23.65, 18.23), (28.28, 18.46), (24.66, 21.37), (25.88, 25.84),
    (22.0, 23.3), (18.12, 25.84), (19.34, 21.37), (15.72, 18.46), (20.35, 18.23),
]
# The pin is scaled by PIN_K about PIN_C, then moved by PIN_SHIFT (48-unit box):
# p' = PIN_C + (p - PIN_C) * PIN_K + PIN_SHIFT.
PIN_K = 0.88
PIN_C = (24.0, 27.0)
PIN_SHIFT = (-3.0, 2.5)
# Katakana ア as two round-capped strokes in a square box (x, y, side), with
# points in 0..1 of that box. Stroke 2 ends in a quadratic curve (control, end).
A_BOX = (32.5, 0.5, 14.0)
A_W = 2.8
A_PLATE = (0.9, 0.6)
A_S1 = [(0.04, 0.10), (0.94, 0.10), (0.62, 0.50)]
A_S2 = [(0.46, 0.40), (0.46, 0.60)]
A_S2_Q = ((0.45, 0.86), (0.14, 0.92))


def a_pt(u: float, v: float) -> tuple[float, float]:
    bx, by, side = A_BOX
    return (bx + side * u, by + side * v)


def a_strokes() -> list[list[tuple[float, float]]]:
    """The ア strokes as polylines in the 48-unit box (curve sampled)."""
    p0, c, p1 = a_pt(*A_S2[-1]), a_pt(*A_S2_Q[0]), a_pt(*A_S2_Q[1])
    n = 16
    curve = [
        (
            (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
        )
        for t in (i / n for i in range(1, n + 1))
    ]
    return [[a_pt(*q) for q in A_S1], [a_pt(*q) for q in A_S2] + curve]


def a_svg_path() -> str:
    f = lambda q: "%g %g" % tuple(round(x, 2) for x in a_pt(*q))  # noqa: E731
    s1 = "M" + " L".join(f(q) for q in A_S1)
    s2 = "M" + " L".join(f(q) for q in A_S2) + " Q" + f(A_S2_Q[0]) + " " + f(A_S2_Q[1])
    return s1 + " " + s2


def draw(size: int, radius_frac: float, mark_frac: float) -> Image.Image:
    ss = 4  # supersample
    S = size * ss
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius_frac), fill=PAPER)
    # a few catalogue "cut box" rules across the bottom, quiet
    for i in range(1, 6):
        x = int(S * i / 6)
        d.line([(x, int(S * 0.86)), (x, S)], fill=RULE, width=max(1, S // 160))
    d.line([(0, int(S * 0.86)), (S, int(S * 0.86))], fill=RULE, width=max(1, S // 160))
    # mark: 48-unit box scaled to mark_frac of the icon, centred (optically a bit left)
    box = S * mark_frac
    ox = (S - box) / 2 - box * 0.02
    oy = (S - box) / 2 - box * 0.02

    def fx(v: float) -> float:
        return ox + v / 48 * box

    def fy(v: float) -> float:
        return oy + v / 48 * box

    def gx(v: float) -> float:  # pin space -> pixels
        return fx(PIN_C[0] + (v - PIN_C[0]) * PIN_K + PIN_SHIFT[0])

    def gy(v: float) -> float:
        return fy(PIN_C[1] + (v - PIN_C[1]) * PIN_K + PIN_SHIFT[1])

    for (dx, dy), col in ((PLATE_OFFSET, BLUE), ((0.0, 0.0), PINK)):
        cx, cy = gx(HEAD_C[0] + dx), gy(HEAD_C[1] + dy)
        r = HEAD_R * PIN_K / 48 * box
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
        d.polygon(
            [
                (gx(HEAD_C[0] + dx - 12.2), gy(HEAD_C[1] + dy + 4.6)),
                (gx(HEAD_C[0] + dx + 12.2), gy(HEAD_C[1] + dy + 4.6)),
                (gx(TIP[0] + dx), gy(TIP[1] + dy)),
            ],
            fill=col,
        )
    d.polygon([(gx(x), gy(y)) for x, y in STAR_PTS], fill=STAR)
    w = A_W / 48 * box
    for (dx, dy), col in ((A_PLATE, BLUE), ((0.0, 0.0), PINK)):
        for stroke in a_strokes():
            pts = [(fx(x + dx), fy(y + dy)) for x, y in stroke]
            d.line(pts, fill=col, width=round(w), joint="curve")
            for px, py in (pts[0], pts[-1]):
                d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=col)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw(192, 0.22, 0.78).save(OUT / "pwa-192.png")
    # 512 doubles as maskable: full-bleed background (radius 0), mark in the safe zone
    draw(512, 0.0, 0.56).save(OUT / "pwa-512.png")
    # iOS applies its own rounding; give it a square full-bleed image
    draw(180, 0.0, 0.74).convert("RGB").save(OUT / "apple-touch-icon.png")
    star = " ".join(f"{x:g} {y:g}" for x, y in STAR_PTS)
    tx = PIN_C[0] * (1 - PIN_K) + PIN_SHIFT[0]
    ty = PIN_C[1] * (1 - PIN_K) + PIN_SHIFT[1]
    a = a_svg_path()
    a_attr = f'fill="none" stroke-width="{A_W:g}" stroke-linecap="round" stroke-linejoin="round"'
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
        # At tab size (16-24 px) the ア is a speck: hide it and put the pin back.
        '<style>@media (max-width:24px){.a{display:none}.pin{transform:none}}</style>'
        '<rect width="48" height="48" rx="11" fill="#f3ede2"/>'
        '<g transform="translate(2.5 1.5) scale(.9)">'
        f'<g class="pin" transform="translate({tx:.2f} {ty:.2f}) scale({PIN_K:g})">'
        '<path d="M22 44S9 31.5 9 20.5a13 13 0 0 1 26 0C35 31.5 22 44 22 44Z" fill="#2f47c4" transform="translate(4 2.5)"/>'
        '<path d="M22 44S9 31.5 9 20.5a13 13 0 0 1 26 0C35 31.5 22 44 22 44Z" fill="#c41c62"/>'
        f'<path d="M{star}Z" fill="#fffbf4"/></g>'
        f'<g class="a"><path d="{a}" stroke="#2f47c4" {a_attr} transform="translate({A_PLATE[0]:g} {A_PLATE[1]:g})"/>'
        f'<path d="{a}" stroke="#c41c62" {a_attr}/></g>'
        '</g></svg>\n'
    )
    (OUT / "favicon.svg").write_text(svg, encoding="utf-8")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
