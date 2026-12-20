"""Shared diff-friendly writer for layout/1 files (one run / booth per line).

The East extractor owns "blocks"; the corporate extractor owns "booths" and the South
"hallFrames". Each tool keeps what the other wrote, so they can be re-run in any order.
"""

from __future__ import annotations

import json
from pathlib import Path


def load_existing(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}


def dump_layout(layout: dict) -> str:
    head = {k: layout.get(k) for k in ("schema", "event", "venue", "basedOn")}
    head["hallFrames"] = layout.get("hallFrames") or {}
    lines = ["{"]
    for k, v in head.items():
        lines.append(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},")
    lines.append('  "blocks": [')
    blocks = layout.get("blocks") or []
    for i, b in enumerate(blocks):
        lines.append(f'    {{"hall": {json.dumps(b["hall"])}, "block": {json.dumps(b["block"], ensure_ascii=False)}, "runs": [')
        for j, r in enumerate(b["runs"]):
            sep = "," if j < len(b["runs"]) - 1 else ""
            lines.append(f"      {json.dumps(r, separators=(', ', ': '))}{sep}")
        lines.append("    ]}" + ("," if i < len(blocks) - 1 else ""))
    lines.append("  ],")
    for key in ("booths", "pois"):
        items = layout.get(key) or []
        if not items:
            lines.append(f'  "{key}": []' + ("," if key == "booths" else ""))
            continue
        lines.append(f'  "{key}": [')
        for i, it in enumerate(items):
            sep = "," if i < len(items) - 1 else ""
            lines.append(f"    {json.dumps(it, ensure_ascii=False, separators=(', ', ': '))}{sep}")
        lines.append("  ]" + ("," if key == "booths" else ""))
    lines.append("}")
    return "\n".join(lines) + "\n"
