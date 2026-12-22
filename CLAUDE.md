# CLAUDE.md: project instructions

A phone-first, offline-first web app (PWA) for a group of 5 to plan and walk a
doujin event at Tokyo Big Sight: wishlist of circles, corporate booths and
cosplayers, a venue map, our location, and later a recommended route and group
tracking. The first target is **C109 Day 3, Thu 2026-12-31**.

## Read these first
| File | What it holds |
|---|---|
| [docs/PLAN.md](docs/PLAN.md) | Phases, checklists, current status. **Source of truth for progress.** |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | How people contribute research (sources, confidence, the seed generator). |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Why things are the way they are (D-numbered). Don't re-litigate without a reason. |
| [docs/DESIGN.md](docs/DESIGN.md) | **UI contract:** tokens, components, IA, map look, iOS layout rules and the review bar. Every UI change follows it. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, data flow, offline model, location, deploy. |
| [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md) | The 4 data files, the space-code grammar, CSV import. |
| [docs/DEPLOY.md](docs/DEPLOY.md) | GitHub Pages hosting, installing on phones, offline test. |
| [docs/VENUE.md](docs/VENUE.md) | Big Sight geography, C109 hall usage, block→hall map. |
| [docs/research/C109.md](docs/research/C109.md) | C109 target research with sources and confidence. |

## Hard rules
1. **Offline-first.** Nothing on the event-day path may need the network. Mobile data inside Big Sight on event day is effectively dead.
2. **Phone-first, with taste.** Design for one-handed use on a ~375px-wide iPhone in portrait. Tap targets ≥ 44px. Follow [docs/DESIGN.md](docs/DESIGN.md), and use tokens only, never raw hex. UI changes are verified in **WebKit** (Playwright, iPhone 13 emulation, light and dark); a desktop Chromium check isn't enough.
3. **The repo and the site are public.** Everything we author is public and may be bundled: code, venue geometry (OSM, attributed), event facts, research seeds and traced layout coordinates. Never commit **third-party map files** (Comiket/Big Sight PDFs, or screenshots of them; keep them in gitignored `data/raw/`) or anyone's **personal state** (picks, ticks, locations). See the table in D4.
4. **Never invent event data.** Space codes, booth numbers, times and days must come from a source. Record the source URL and a confidence (`confirmed` / `likely` / `reported` / `unverified`) in the data. If it's unknown, it's `null`.
5. **Data drives event specifics.** Block→hall maps, hall usage, hours and genre placement live in `data/events/<id>/event.json`, not in code. Code must work for a future event by swapping data files only.
6. **Keep docs in sync.** See "Progress tracking" below. A change isn't done until the docs say so.

## Layout
```
CLAUDE.md                  this file
docs/                      plan, decisions, architecture, formats, venue, research
schemas/                   JSON Schemas for the data files (editor validation + docs)
data/venue/                venue geometry (generated from OSM, bundled into the app)
data/events/c109/          event facts (bundled) + seed targets (NOT bundled, imported)
tools/venue/               build_venue.py: OSM extract -> venue JSON (stdlib only)
web/                       Vite + React + TS app (the PWA)
```

## Commands
| What | Command |
|---|---|
| Re-extract the C109 East layout | `python -I tools/layout/extract_c109_east.py <e123.pdf> <e7.pdf> --check` (PDFs come from the official C109 map page and are never committed; D11) |
| Re-extract C109 West 1/2 | `python -I tools/layout/extract_c109_west.py <C109Map_w12_B4.pdf> --check` (same source page as East) |
| Compat audit (iOS 15) | `cd web && npm run audit:compat` (also runs after every build; D18) |
| Re-extract C109 corporate booths | `python -I tools/layout/extract_c109_corporate.py <C109_Kigyou_Booth_Pamphlet.pdf> --check` (PDF from the official C109 corporate booth page; never committed; D17) |
| Bake avatar URLs for the seed | `python -I tools/research/bake_avatars.py` (after the seed gains handles; writes `data/events/c109/c109.avatars.json`, D25) |
| Rebuild venue data | See the docstring in `tools/venue/build_venue.py` (curl the OSM extract, then run the script). Run with `python -I`. |
| Web dev (P1+) | `cd web && npm run dev`: serves https on the LAN for phone testing (P1 adds basic-ssl and `--host`). |
| Web test (P1+) | `cd web && npx vitest run` |
| Web build | `cd web && npm run build` |

Toolchain on the dev machine: Node 20.19 (so **Vitest 4.1.x**, not 5, which needs Node 22), Vite 8, React 19, TS 7, Python 3.11.

## Conventions
- TypeScript strict. Validate every imported file with zod at the boundary; inside the app trust the types. Our own bundled JSON is validated by `bundled.test.ts` instead of at runtime in production (D22).
- Venue coordinates: local metres, `x` east / `y` south (SVG-style), origin in `venue.frame.origin`. Hall-relative positions are `u,v ∈ [0,1]` in the hall's `frame`. Never mix lat/lng into rendering code; convert at the edge.
- Block letters are **case-sensitive** (`東A` = East 7, `南a` = South). Normalise input with NFKC before parsing.
- Japanese names stay in Japanese; add romaji alongside when known. Don't machine-translate circle names.
- Keep dependencies few. Ask before adding a runtime dependency larger than ~20 kB gzip.

## Progress tracking (do this every session)
1. At the start: read `docs/PLAN.md` → "Status" and the next unchecked items.
2. While working: tick checkboxes in `docs/PLAN.md` as items finish. Don't tick items that are only partly done; split them instead.
3. When a non-obvious choice is made: add a `D<n>` entry in `docs/DECISIONS.md` (context → decision → consequences).
4. At the end: update "Status" at the top of `docs/PLAN.md` (date, phase, what's next, blockers) and append one line to its "Log".
5. If data formats change: bump the `schema` version string, update `docs/DATA_FORMAT.md` and `schemas/`, and note migration in the Log.
