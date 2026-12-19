"""Generate PWA icons into web/public (run: python -I tools/icons/make_icons.py).

Design (identity "Riso Catalogue", docs/DESIGN.md §3): newsprint paper square,
a blue pin plate printed slightly out of register under a pink pin, with a
paper-white star punched into the pin head. Same mark as ui/Brand.tsx
LogoMark. The maskable variant keeps the pin inside the 80% safe zone.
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

    for (dx, dy), col in ((PLATE_OFFSET, BLUE), ((0.0, 0.0), PINK)):
        cx, cy = fx(HEAD_C[0] + dx), fy(HEAD_C[1] + dy)
        r = HEAD_R / 48 * box
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
        d.polygon(
            [
                (fx(HEAD_C[0] + dx - 12.2), fy(HEAD_C[1] + dy + 4.6)),
                (fx(HEAD_C[0] + dx + 12.2), fy(HEAD_C[1] + dy + 4.6)),
                (fx(TIP[0] + dx), fy(TIP[1] + dy)),
            ],
            fill=col,
        )
    d.polygon([(fx(x), fy(y)) for x, y in STAR_PTS], fill=STAR)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw(192, 0.22, 0.78).save(OUT / "pwa-192.png")
    # 512 doubles as maskable: full-bleed background (radius 0), mark in the safe zone
    draw(512, 0.0, 0.62).save(OUT / "pwa-512.png")
    # iOS applies its own rounding; give it a square full-bleed image
    draw(180, 0.0, 0.74).convert("RGB").save(OUT / "apple-touch-icon.png")
    star = " ".join(f"{x:g} {y:g}" for x, y in STAR_PTS)
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
        '<rect width="48" height="48" rx="11" fill="#f3ede2"/>'
        '<g transform="translate(2.5 1.5) scale(.9)">'
        '<path d="M22 44S9 31.5 9 20.5a13 13 0 0 1 26 0C35 31.5 22 44 22 44Z" fill="#2f47c4" transform="translate(4 2.5)"/>'
        '<path d="M22 44S9 31.5 9 20.5a13 13 0 0 1 26 0C35 31.5 22 44 22 44Z" fill="#c41c62"/>'
        f'<path d="M{star}Z" fill="#fffbf4"/></g></svg>\n'
    )
    (OUT / "favicon.svg").write_text(svg, encoding="utf-8")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
