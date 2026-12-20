"""Convert guide screenshots (PNG) to WebP for the app (run: python -I tools/guide/to_webp.py <pngDir>).

Writes web/src/assets/guide/<name>.webp at 640 px wide (~2x the 330 px they're shown at
on a phone), quality 78. Needs Pillow with WebP support.
"""

import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "web" / "src" / "assets" / "guide"


def main() -> None:
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    for p in sorted(src.glob("*.png")):
        im = Image.open(p).convert("RGB")
        w = 640
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        dst = OUT / f"{p.stem}.webp"
        im.save(dst, "WEBP", quality=78, method=6)
        print(f"{dst.name}: {im.width}x{im.height}, {dst.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
