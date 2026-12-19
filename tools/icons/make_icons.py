"""Generate PWA icons into web/public (run: python -I tools/icons/make_icons.py).

Design: night-indigo rounded square, a white map pin with a pink dot, and a
faint isometric "hall" grid. The maskable variant keeps the pin inside the
80% safe zone. Needs Pillow.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "web" / "public"
BG = (27, 31, 59)
GRID = (60, 68, 120)
PIN = (238, 240, 255)
DOT = (255, 122, 217)


def draw(size: int, radius_frac: float, pin_scale: float) -> Image.Image:
    ss = 4  # supersample
    S = size * ss
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius_frac), fill=BG)
    # hall grid
    step = S // 8
    for i in range(1, 8):
        d.line([(i * step, int(S * 0.62)), (i * step, int(S * 0.9))], fill=GRID, width=max(1, S // 128))
    for y in (0.62, 0.76, 0.9):
        d.line([(step, int(S * y)), (S - step, int(S * y))], fill=GRID, width=max(1, S // 128))
    # pin: circle + triangle
    cx, cy = S / 2, S * 0.42
    r = S * 0.2 * pin_scale
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PIN)
    d.polygon([(cx - r * 0.82, cy + r * 0.5), (cx + r * 0.82, cy + r * 0.5), (cx, cy + r * 2.1)], fill=PIN)
    rd = r * 0.42
    d.ellipse([cx - rd, cy - rd, cx + rd, cy + rd], fill=DOT)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    draw(192, 0.22, 1.0).save(OUT / "pwa-192.png")
    # 512 doubles as maskable: full-bleed background (radius 0) with the pin in the safe zone
    draw(512, 0.0, 0.85).save(OUT / "pwa-512.png")
    # iOS applies its own rounding; give it a square full-bleed image
    draw(180, 0.0, 0.95).convert("RGB").save(OUT / "apple-touch-icon.png")
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect width="64" height="64" rx="14" fill="#1b1f3b"/>'
        '<circle cx="32" cy="27" r="12.8" fill="#eef0ff"/>'
        '<path d="M21.5 33.4h21L32 53.4z" fill="#eef0ff"/>'
        '<circle cx="32" cy="27" r="5.4" fill="#ff7ad9"/></svg>\n'
    )
    (OUT / "favicon.svg").write_text(svg, encoding="utf-8")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
