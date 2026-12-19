# Plan and progress

## Status
- **Updated:** 2026-12-19
- **Phase:** P0 (plan, docs, data schema) is done and **waiting for the owner's review**. No feature code has been written; `web/` is the untouched Vite template.
- **Next:** P1.1 (app shell), once the owner OKs the plan.
- **Deadline pressure:** C109 Day 3 is **Thu 12/31**, 12 days away. Phones need the app installed and data imported by **Mon 12/28**. See "Timeline".
- **Blockers / owner input needed:**
  - Review this plan and the docs.
  - D3: create a Cloudflare account, or name another HTTPS host.
  - D8: pick the group-tracking approach (not urgent).
  - Recheck items in [research/C109.md](research/C109.md) → "Recheck before the event".

## Timeline (proposal)
| By | Milestone | Must-have for C109? |
|---|---|---|
| 12/19 | P0 plan, docs, schemas, research, venue data | ✅ done |
| 12/23 | P1 core app usable on a phone (hall-level markers) | **yes** |
| 12/26 | P2-lite: trace Day 3 halls E1, E2, E3, E7 (+ corporate booths in W3/W4/S3/S4) | strongly wanted |
| 12/27 | Deploy, install on all 5 phones, import, offline test in airplane mode | **yes** |
| 12/28 | P3-lite: "visit order" sorted by zone, then hall, then block | nice |
| after | Full P3 route, P4 group tracking, layout editor polish | no |

Being honest about the timeline: P1 and P2-lite are realistic by 12/28. Full routing (P3) is a stretch. Live group tracking (P4) should be treated as **post-C109**, unless we use the no-server option D8(c).

---

## P0: Plan, research, data schema ✅
- [x] Research C109 Day 3: venue, adult circles, game booths, cosplayers (4 parallel passes) → [research/C109.md](research/C109.md)
- [x] Decisions D1–D8 → [DECISIONS.md](DECISIONS.md)
- [x] Architecture → [ARCHITECTURE.md](ARCHITECTURE.md)
- [x] Data formats, space-code grammar, CSV → [DATA_FORMAT.md](DATA_FORMAT.md)
- [x] JSON Schemas for venue, event, layout, targets → [schemas/](../schemas/)
- [x] Venue geometry from OSM, with a reproducible script → `data/venue/`, `tools/venue/build_venue.py`
- [x] C109 event facts (days, hours, hall use, block index, genres, booths) → `data/events/c109/event.json`
- [x] Seed wishlist of 75 Day 3 items, validated against the schema; every space code resolves to exactly one hall → `data/events/c109/targets.seed-day3.json`
- [x] Repo init: git, CLAUDE.md, README, .gitignore
- [ ] **Owner review of P0**

## P1: Core app (phone-first, offline)
Acceptance for the whole phase: on an iPhone in airplane mode, the installed app opens, shows the map with all 75 seed targets at hall level, filters and ticks them, and the ticks survive closing the app.
- [ ] **P1.1 Shell:**
  - [ ] Replace the template. Set strict TS, the bottom tab bar (Map / List / Import / Settings), CSS tokens, dark mode and safe areas.
  - [ ] Add `vite-plugin-pwa` (manifest, icons, `registerType: 'prompt'`).
  - [ ] Add `basic-ssl` + `--host` so phones can test on the LAN.
- [ ] **P1.2 Data core** (`web/src/data/`):
  - [ ] zod schemas mirroring `schemas/`.
  - [ ] Loaders for venue/event; they are copied into `web/public/data/` at build time. Bundle only the files allowed by D4.
  - [ ] Space-code parser per DATA_FORMAT §4, with **unit tests over every example in that section and all 75 seed `where`s**.
  - [ ] `resolve(target)` → `{hall, xy, precision}`.
  - [ ] GPS → local conversion, with a test fixture shared with `build_venue.py`.
- [ ] **P1.3 Storage:** IndexedDB for targets, status, settings and layout. Call `navigator.storage.persist()`. Merge-on-import rules per DATA_FORMAT §5.
- [ ] **P1.4 Map:**
  - [ ] SVG venue: halls styled by use (circles, corporate, cosplay, closed hatched), labels, buildings and corridors.
  - [ ] Pinch-zoom.
  - [ ] Hall badges with target counts.
  - [ ] Markers by priority and status.
  - [ ] Tap → detail bottom sheet with status buttons, links, times and notes.
- [ ] **P1.5 List:**
  - [ ] Grouped by hall → block. Filters for kind, tag, priority, status and confidence. Search.
  - [ ] Big status buttons.
  - [ ] "Timed" items show their next time slot.
- [ ] **P1.6 Import/Export:**
  - [ ] Import `targets/1` JSON and the simple CSV, with a diff preview.
  - [ ] Export one JSON file.
  - [ ] Webカタログ CSV (best-effort, behind a "beta" label).
- [ ] **P1.7 Location:**
  - [ ] `watchPosition` while the Map tab is visible.
  - [ ] Dot + accuracy circle, and a "probably in E2" chip.
  - [ ] Manual "I'm here" (tap the map, or "I'm at this target").
- [ ] **P1.8 Settings/About:** install checklist (standalone, persisted, data imported, location allowed), data versions, OSM attribution, update banner.
- [ ] **P1.9 Deploy:** Cloudflare Pages (D3) and a short `docs/DEPLOY.md`. Test on iPhone Safari and Android Chrome.

## P2: Layout tracing (reuse across years)
- [ ] **P2.1 Hall frames for the missing halls:** E8, S1–S4. Trace them over the Big Sight floor PDF inside the OSM building outlines, and store them in `layout.hallFrames`. Check the W3 polygon.
- [ ] **P2.2 Editor:**
  - [ ] Load a reference image or PDF page of one hall, and fit it to the hall frame with 2 corner drags.
  - [ ] Draw runs (tap start, tap end, enter the from/to numbers).
  - [ ] Draw booth rectangles and POIs (toilets, exits).
  - [ ] Export `layout/1`.
- [ ] **P2.3 Trace C109 Day 3:** E1, E2, E3, E7 blocks; corporate booths in W3, W4, S3, S4; POIs.
  - Not for Days 1–2 unless asked; their halls are the same, and only the circles differ.
- [ ] **P2.4 "New event from previous":** copy the layout with `basedOn`, then edit. Document the per-year workflow in DATA_FORMAT.

## P3: Recommended route
- [ ] **P3.1 Walking graph:** nodes at hall doors, the galleria, the bridge, the atrium and the South concourse/escalators. Edge length from geometry. Floor changes cost extra (W3/W4/S3/S4 are on 4F).
- [ ] **P3.2 Ordering:**
  - [ ] Score = priority weight, an early-sellout bonus for `wall`/`shutter`/`top-seller`, and time windows for `timed` items.
  - [ ] Solve with nearest-neighbour + 2-opt, all on the phone, in under 50 ms for 100 stops.
- [ ] **P3.3 UI:** ordered list plus a polyline on the map. "Skip / sold out → re-plan from here."
- [ ] **P3.4 Crowd factors:** time-of-day multipliers for the galleria and East entry. Tune after C109 with real notes.

## P4: Group (5 members)
- [ ] **P4.0 Decide D8:** relay server (Rust/Axum is a fine fit here), managed realtime, or no-server LINE sharing.
- [ ] **P4.1 Split the wishlist:** assign targets to members, and export one per-member file.
- [ ] **P4.2 Presence:** share the last check-in (target or block) and the GPS hall, with a timestamp; tiny payloads, queued and retried.
- [ ] **P4.3 Meetup:** a meeting-point POI plus "everyone's last known hall".

## Ideas parking lot (not scheduled)
- QR code to pass a targets file phone-to-phone with no network: a compressed URL fragment, or multiple QRs.
- Budget tracker from `budgetYen` and the actual amount spent.
- Haptic and vibrate reminders for timed events, limited to while the app is open (iOS).
- Cross-event history: what we got and what sold out at which time, feeding P3.

---

## Log
One line per session: date, what changed, anything migrating.
- **2026-12-19:** P0. Researched C109 Day 3; wrote CLAUDE.md, PLAN, DECISIONS (D1–D8), ARCHITECTURE, DATA_FORMAT, VENUE and research/C109; schemas v1 (venue, event, layout, targets); generated venue data from OSM; event.json for C109; 75-item seed wishlist. Removed the unneeded Rust `server/` scaffold (D2). `web/` is the stock Vite React-TS template with deps installed (zod, react-zoom-pan-pinch, vite-plugin-pwa, basic-ssl, vitest 4.1). All JSON files validate against the schemas (ajv, draft 2020-12).
