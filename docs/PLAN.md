# Plan and progress

## Status
- **Updated:** 2026-12-30
- **Phase:** P1 done and deployed (https://duongdh03.github.io/comiket/). Layouts traced for East, West 1/2 and the corporate booths (W3/W4/S3/S4); South 1/2 is hall-level only. P3-lite route order, P4-lite spot sharing, the 2.5D/3D map with the station walk (D19, D20, D23), the guide with "?" help, and the List's drag-to-star, pinned filters and plain-text list sharing (D24) are built and WebKit-verified.
- **Data:** 557 Day 3 candidates (531 circles, 482 confirmed), matching the owner's full list (log (av)). Block ス is in East 2 (D26).
- **Next:**
  - **P3.0 route fixes:** the Route freeze is fixed. Finishing an area before leaving it, and a route for one area, are still proposals. Each phone must open the app online once to get the update.
  - **Owner to decide:** while typing in the Add form, the Add button rides up above the keyboard. Hiding it until the keyboard closes was tried and left out; no change asked for yet.
  - The owner tests on real phones (P1.11): installed app, the Add form's dropdowns and keyboard, dragging in Select mode, the X link field's Paste button, Messenger copy/paste of spots and lists between two phones, drag-to-star, GPS, the guide.
  - Candidates for the last build days (owner picks): split the list between members (P4.1), smarter route order (P3.2: sell-out and timed items first), skip/sold-out re-plan (P3.3), budget, South 1/2 layout, build-time avatar URLs.
  - Freeze by 12/27; install and load on all 5 phones by 12/28.
- **Deadline pressure:** C109 Day 3 is **Thu 12/31**, tomorrow.
- **Blockers / owner input needed:**
  - X links for 4 circles whose seat has no public source yet: ED (東ス31a), 綴り (東ス32a), 前島 龍 (東テ20a), 赤だし (東M01b).
  - Recheck items in [research/C109.md](research/C109.md) → "Recheck before the event" (`likely` circles, お品書き posts from 12/24).

## Timeline (proposal)
| By | Milestone | Must-have for C109? |
|---|---|---|
| 12/19 | P0 plan, docs, schemas, research, venue data | ✅ done |
| 12/23 | P1 core app usable on a phone (hall-level markers) | **yes** |
| 12/26 | P2-lite: trace Day 3 halls E1, E2, E3, E7 (+ corporate booths in W3/W4/S3/S4) | strongly wanted |
| 12/27 | Deploy, install on all 5 phones, import, offline test in airplane mode | **yes** |
| 12/28 | P3-lite: "visit order" sorted by zone, then hall, then block | nice |
| after | Full P3 route, P4 group tracking, layout editor polish, P5 3D map | no |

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
- [x] **Owner review of P0** (go-ahead 2026-12-19)

## P1: Core app (phone-first, offline)
Acceptance for the whole phase: on an iPhone in airplane mode, the installed app opens, shows the map with all 75 seed targets at hall level, filters and ticks them, and the ticks survive closing the app.
- [x] **P1.1 Shell:**
  - [x] Replace the template. Set strict TS (+ noUncheckedIndexedAccess), the bottom tab bar (Map / My list / Import / Settings), CSS tokens, dark/light mode and safe areas.
  - [x] Add `vite-plugin-pwa` (manifest, icons from `tools/icons/make_icons.py`, `registerType: 'prompt'` with an update banner).
  - [x] Add `basic-ssl` + `host: true` so phones can test on the LAN (`NO_SSL=1` disables it).
- [x] **P1.2 Data core** (`web/src/data/`):
  - [x] zod schemas mirroring `schemas/`.
  - [x] Loaders: venue and event are imported as JSON; seeds and layouts are lazy `import.meta.glob` chunks, still precached. (This replaced "copy into public/".) Nothing third-party is bundled.
  - [x] Space-code parser per DATA_FORMAT §4. Unit tests cover every example plus 12/31, 31日, full-width, Day N, booth and hall forms. All 75 seed `where`s resolve with no warnings.
  - [x] `resolveTarget` → `{hall, xy, precision, display, warnings}`, using the block index (split ア/a blocks by number) and layout runs.
  - [x] GPS → local conversion, tested against every OSM vertex from `build_venue.py` (< 2 cm).
  - [x] L-shaped halls (W1/W2 wrap around the atrium): badges use an interior label point, not the centroid.
- [x] **P1.3 Storage:** IndexedDB via idb-keyval for targets, layout, settings and manual position. Calls `navigator.storage.persist()`. Merge keeps personal fields (picked, priority, status, assignee, budget); a "restore backup" mode lets the file win.
- [x] **P1.4 Map:**
  - [x] SVG venue: halls styled by use (circles, corporate, cosplay, closed hatched), labels, buildings and corridors.
  - [x] **Floor switcher (1F / 4F).** W3/W4 sit above W1/W2, and S3/S4 above S1/S2, so a flat 2D map would draw them on top of each other. Show the active floor solid and other floors as faint outlines. Markers on another floor show a "4F" badge.
  - [x] Pinch-zoom.
  - [x] Hall badges with target counts.
  - [x] Markers by priority and status.
  - [x] Tap → detail bottom sheet with status buttons, links, times and notes.
- [x] **P1.5 My list** (the "booths I want to go to"; **P3 routing depends on it**, D10):
  - [x] Two views:
    - **Browse:** every known item, i.e. the research seed ("Load C109 Day 3 candidates" button, bundled per D4) plus anything imported.
    - **My list:** items with `picked: true`.
    - One tap (☆) moves an item between them.
  - [x] Quick add in the app:
    - Type a space code (`木東コ-60b`) or booth number with a live parse preview ("→ East 1, block コ").
    - [x] Or paste an X link: name, picture and space fill in when found (D28).
    - Or tap a hall or block on the map → "add here". **(not done yet: QuickAdd needs a prefilled "Where" prop)**
    - Name, priority and tags are optional at first and can be filled in later.
  - [x] Edit and delete items. Set priority (must, want, maybe) with one tap.
  - [x] Grouped by hall → block. Filters for kind, tag, priority, status and confidence. Search.
  - [x] Big status buttons (got / sold out / skip).
  - [x] "Timed" items show their next time slot.
- [x] **P1.6 Import/Export:**
  - [x] Import `targets/1` JSON and the simple CSV, with a diff preview.
  - [x] Export one JSON file.
  - [x] Webカタログ CSV (best-effort, behind a "beta" label; field order unverified against a real export).
  - [x] Lists as plain text (D24): "Share list as text" (Copy, Share… on phones, Save as .txt on computers) and "Add from text" (paste or open a .txt), from the List ⋯ menu and More → Data. JSON stays as the full backup under Advanced.
- [x] **P1.7 Location:**
  - [x] `watchPosition` while the Map tab is visible.
  - [x] Dot + accuracy circle, and a "probably in E2" chip.
  - [x] Manual "I'm here" (tap the map, or "I'm at this target").
- [x] **P1.8 Settings/About:** install checklist (standalone, persisted, data imported, location allowed), data versions, OSM attribution, update banner.
- [x] **P1.9 Deploy (pipeline):** the Actions workflow runs tests and builds with `BASE_PATH`; first deploy is green.
- [x] **P1.10 Browser E2E:** headless Edge at a 390×844 touch viewport drove the built app through import → preview → apply, star in Browse, My list, target sheet, quick add parse, map 1F/4F, hall badge sheet, settings, reload persistence and offline reload (service worker). Found and fixed two bugs: (1) rapid ☆ taps lost updates (now applied in the reducer); (2) a ghost click after a map tap opened the wrong item (a capture-phase guard now swallows it).
- [ ] **P1.11 Real-device check** by the owner: iPhone Safari (installed) and Android Chrome.
- [x] **P1.13 Guide (tutorial):** 6 swipeable pages at launch: what Comiket is, Big Sight in three regions (sketch from venue data, Day-N hall use from event.json), reading a space code, planning in List, walking with Map, offline setup. Skip closes it for now; "Don't show this again" is saved in settings; More → How it works reopens it.
- [x] **P1.12 Redesign v2** ([DESIGN.md](DESIGN.md)). The owner found v1 hard to use, ugly and lacking taste, and couldn't import on iPhone.
  - [x] Design direction, tokens, components and IA written down.
  - [x] Shell:
    - fixed to `100dvh`, so the tab bar is always visible (suspected iPhone import blocker);
    - 3 tabs: Map / List / More;
    - first-run onboarding with one-tap "Load researched candidates";
    - v2 tokens with v1 aliases.
  - [x] Map redesign: light paper map, merged island bars, per-hall count pills at venue zoom, ringed markers with collision-avoiding name labels, peek card with Got it + undo, one-line status pill, control stack, fit to buildings. WebKit-verified in light and dark at 390 and 375 (`web/src/views/map/*`).
  - [x] List, sheets, Quick Add and More redesign: two-line rows, sticky segment and search, a 62 % item sheet with a pinned Got it, iOS action sheets, a grouped More screen with big Choose file / Paste tiles, and Quick Add where the code alone is enough.
  - [x] Tough UI/UX review in WebKit. Baseline v1 had 2 blockers. The v2 review verdict was SHIP WITH FIXES: 21 of the v1 issues fixed, plus 4 new majors (FAB stealing taps, tip covering Got it, Quick Add duplicate, navy status bar), all now fixed.
- [x] **P1.9 Deploy:** GitHub Pages via the `.github/workflows/deploy.yml` Actions workflow, with Vite `base` and PWA scope set from `BASE_PATH`. Follow [DEPLOY.md](DEPLOY.md) (D3). Test on iPhone Safari and Android Chrome.

## P2: Layout (reuse across years)
**Change of approach (2026-12-19):** the official map PDFs are vector, so layouts are **extracted programmatically** (`tools/layout/extract_c109_east.py`). The hand-tracing editor (P2.2) is now only a fallback, e.g. for halls whose PDF isn't regular.
- [x] **P2.0 East halls auto-extracted:**
  - Coverage: E1 (739 spaces), E2 (761), E3 (687), E7 (1014).
  - Every island has one run per column per section; wall blocks ア/A have one run per drawn group.
  - Checks:
    - every space falls inside its OSM hall polygon;
    - 13 spot checks pass;
    - unit tests (`web/src/data/layout.test.ts`) put all 49 seed circles at an exact spot.
  - The map draws islands and block letters.
  - Findings, now recorded in `event.json`:
    - ヨ doesn't exist (removed from the block index);
    - イ (E1) and N/O (E7) don't exist on Day 3 (`closedBlocks`, so the app warns);
    - ア89–92 aren't drawn.
  - Known accuracy: the order, side and adjacency of spaces are exact. Absolute position is within a few metres, because the hall shell is drawn near to scale but rows are slightly stretched. ハ sits on the E2/E3 boundary.
- [x] **P2.0b West 1/2** auto-extracted (`tools/layout/extract_c109_west.py`): 1,500 spaces, 34 blocks matching the block index, all inside the L-shaped OSM halls. The page→frame mapping is piecewise linear through the L's inner corner. め62-65 and あ16-21, 62-65 aren't drawn. The map's note "no き on Day 2" is in `closedBlocks`.
- [ ] **P2.0b' South 1/2** (needs `s12.pdf`, plus S1/S2 hall frames, since OSM has no per-hall polygons). No seed circles there.
- [x] **P2.0c Corporate booth rectangles** for W3/W4/S3/S4, auto-extracted from the official corporate booth pamphlet (`tools/layout/extract_c109_corporate.py`, D17).
  - 105 booths. Every seed booth target is now an exact spot; every hall already known in `event.json` agrees with the drawing.
  - The hall of 1141/1151/1171/1241/1242 (W) and 2313/2411/2511/2522/2531 (S) now comes from the drawing + OSM, not from research.
  - S3/S4 hall frames come from the OSM South building body (`layout.hallFrames`); S1/S2 still have none.
  - The map draws booths as rectangles on 4F. Tiny 19xx/29xx school-corner markers are skipped.
- [ ] **P2.1 Hall frames for the missing halls:** E8, S1–S2 (S3/S4 done in P2.0c). Trace them over the Big Sight floor PDF inside the OSM building outlines, and store them in `layout.hallFrames`. Check the W3 polygon.
- [ ] **P2.2 Editor:**
  - [ ] Load a reference image or PDF page of one hall, and fit it to the hall frame with 2 corner drags.
  - [ ] Draw runs (tap start, tap end, enter the from/to numbers).
  - [ ] Draw booth rectangles and POIs (toilets, exits).
  - [ ] Export `layout/1`.
- [~] **P2.3 Trace C109 Day 3:** East done via P2.0; booths and POIs remain. E1, E2, E3, E7 blocks; corporate booths in W3, W4, S3, S4; POIs.
  - Not for Days 1–2 unless asked; their halls are the same, and only the circles differ.
- [ ] **P2.4 "New event from previous":** copy the layout with `basedOn`, then edit. Document the per-year workflow in DATA_FORMAT.

## P3: Recommended route
Input: **My list** (P1.5), meaning `picked && status == 'todo'` for the selected day.
- [x] **P3-lite visit order (D15):** "By hall | Route" on My list; musts first, then nearest-neighbour + 2-opt per tier, hall-only stops last; starts from your mark when it's under 10 min old. Stop numbers and walk distance in the list; dotted trail + "Next stop" pill on the map; Got it marks you at that spot and opens the next stop.
- [ ] **P3.0 Route fixes for the day (proposed 2026-12-30, from comparing with comiket-route.web.app and comiket-map.com).** No new data, no format change.
  - [x] **No freeze.** Without a fresh mark, `planRoute` tidied a tour from every stop: 14.8 s for 360 stops. It now sketches 40 starts and tidies the best 3: 0.22 s, same length on the full list, at most 3.7 % longer on 60-150 stops.
  - [ ] **Finish an area before leaving it.** Areas are E1-E3, E7, W1/W2, and 4F by building. Musts then the rest inside each area. Today the route goes East, West, then East again for the Wants (16 hall changes). Test: each area is visited once. Amends D15.
  - [ ] **Route for one area.** "All / East 1-3 / East 7 / West / 4F" above the route, saved in settings; the list, the map trail and Next stop follow it. This is also how five people share one list without a new assign screen.
- [ ] **P3.5 Route on the map (after C109):**
  - [ ] Numbers on the next stops (5 or so), matching the numbers in the list.
  - [ ] The trail follows the aisles. Islands from the layout runs are obstacles, with the gaps between runs as cross-aisles; distances come from the same paths. Joins P3.1 at the hall doors. Run it in a worker.
  - [ ] Time left: walking plus an adjustable number of minutes per stop, against closing time.
  - [ ] "Do this next" and move up / down on a stop; a changed order stays until the user resets it.
  - [ ] Choice of route: shortest, or musts first.
  - [ ] Toilets on the map (`pois` is empty; needs a source).
- [ ] **P3.1 Walking graph:** nodes at hall doors, the galleria, the bridge, the atrium and the South concourse/escalators. Edge length from geometry. Floor changes cost extra (W3/W4/S3/S4 are on 4F).
- [ ] **P3.2 Ordering:**
  - [ ] Score = priority weight, an early-sellout bonus for `wall`/`shutter`/`top-seller`, and time windows for `timed` items.
  - [ ] Solve with nearest-neighbour + 2-opt, all on the phone, in under 50 ms for 100 stops.
- [ ] **P3.3 UI:** ordered list plus a polyline on the map. "Skip / sold out → re-plan from here."
- [ ] **P3.4 Crowd factors:** time-of-day multipliers for the galleria and East entry. Tune after C109 with real notes.

## P4: Group (5 members)
- [~] **P4.0 Decide D8:** option (c), no-server sharing, is built for C109 (D16). A live option (a)/(b) stays open for after C109.
- [x] **P4-lite share my spot (D16 rev.):** Friends sheet on the map. Your spot is one plain-text line (no link, no emoji) to Copy (phones also get Share…); friends paste one or several lines to pin them, hand-typed lines work, and a bare space code becomes the ★ Meet-up pin. Pins are tappable (who, when, Remove).
- [ ] **P4.1 Split the wishlist:** assign targets to members, and export one per-member file.
- [ ] **P4.2 Presence:** share the last check-in (target or block) and the GPS hall, with a timestamp; tiny payloads, queued and retried.
- [~] **P4.3 Meetup:** the ★ Meet-up pin exists (typed space code). "Everyone's last known hall" is the pins list.

## P5: 3D map (after the 2D map is solid; D9)
- [x] **P5.0 2.5D tilt (D19):** two-finger drag or the 3D button tilts the map; 4F floats above 1F; taps stay exact. Built by a parallel agent, merged after the guide, iOS 15 and West work.
- [x] **P5.0b 3D model + station walk (D20):** extruded Big Sight from OSM heights (Conference Tower pyramids, decks, stairs, escalators, lifts) in the tilted SVG; walk from 東京ビッグサイト駅 / 国際展示場駅 to each building with stair count and a No stairs option.
- [ ] **P5.1 3D scene:** a lazy-loaded tab using three.js through react-three-fiber.
  - It downloads only when opened, so the 2D app stays light.
  - The scene is built from the same `venue.json` polygons: halls extruded by floor (1F, 2F concourse, 4F), plus buildings, bridge and galleria.
- [ ] **P5.2 Overlay:** targets as pins, P3 route polylines (including floor changes at escalators), and traced blocks drawn on the floors.
- [ ] **P5.3 Your position in 3D:**
  - GPS **horizontal** position works as in 2D.
  - The **floor** comes from your last check-in or a manual pick, not from GPS.
  - Draw it as a vertical "you are somewhere here" column when the floor is unknown.
- [ ] **P5.4 Controls:** one-finger orbit and pinch zoom. A "2D/3D" toggle keeps the selection.

## Ideas parking lot (not scheduled)
- QR code to pass a targets file phone-to-phone with no network: a compressed URL fragment, or multiple QRs.
- Budget tracker from `budgetYen` and the actual amount spent.
- Haptic and vibrate reminders for timed events, limited to while the app is open (iOS).
- Cross-event history: what we got and what sold out at which time, feeding P3.

---

## Log
One line per session: date, what changed, anything migrating.
- **2026-12-19:** P0. Researched C109 Day 3; wrote CLAUDE.md, PLAN, DECISIONS (D1–D8), ARCHITECTURE, DATA_FORMAT, VENUE and research/C109; schemas v1 (venue, event, layout, targets); generated venue data from OSM; event.json for C109; 75-item seed wishlist. Removed the unneeded Rust `server/` scaffold (D2). `web/` is the stock Vite React-TS template with deps installed (zod, react-zoom-pan-pinch, vite-plugin-pwa, basic-ssl, vitest 4.1). All JSON files validate against the schemas (ajv, draft 2020-12).
- **2026-12-19 (b):** Owner notes:
  - Route needs a "booths I want to go" list → P1.5 is now **My list** (picked vs browse, in-app quick add). Added `picked` to targets/1; the seed defaults to false except えなこ (D10).
  - Hosting explained → [DEPLOY.md](DEPLOY.md). D3 switched from Pages to Workers static assets (Cloudflare's current recommendation, still free).
  - 3D map requested → new phase P5 (D9). GPS gives horizontal position only, so the floor comes from check-ins.
  - Floor switcher added to the 2D map (P1.4), because the stacked 4F halls overlap.
- **2026-12-19 (c):** The owner made the repo **public**. D3 → GitHub Pages via Actions (Cloudflare becomes the fallback). D4 rewritten as a public/private table: the research seed is now bundled behind "Load candidates"; traced layouts are gitignored (`*.layout.json`) because they derive from private-use maps; personal state stays on the phones. DEPLOY.md rewritten. Flagged that the commit email becomes public on push.
- **2026-12-19 (d):** The owner challenged the layout caution. D4 revised: traced layouts (our coordinates) are committed and bundled, and only third-party reference PDFs/screenshots stay out of git (`*.pdf`, `data/raw/`, images under `data/`). Phone install no longer needs any file transfer.
- **2026-12-19 (e):** P1 started.
  - Shell, data core (180 tests), IndexedDB store, GPS hook, icons and the Pages workflow are done. Live at https://duongdh03.github.io/comiket/.
  - The views went to parallel agents.
  - Finding: the official map PDFs are vector with regular islands, so P2 layout can be **extracted automatically** instead of hand-traced. An East-hall extractor (`tools/layout/extract_c109_east.py`) is in progress.
  - Also noticed: block ヨ isn't on the E1–E3 map (the official range says ヒ〜ヨ), and the map notes that block イ doesn't exist on Day 3.
- **2026-12-19 (f):** P1 views integrated (Map + usePanZoom, List/QuickAdd/TargetSheet/TargetForm, Import/Export + Settings + exportFile). 199 tests pass. Headless Edge E2E found and fixed the lost-☆ race and the map ghost click. Sheet focus no longer jumps on re-render; chips are 40 px; reset reloads the bundled layout.
- **2026-12-19 (g):** P2 East via PDF extraction.
  - Generated `data/events/c109/c109.layout.json` (3,201 spaces). The map shows block islands and letters. event.json gained `closedBlocks` (イ, N, O on Day 3), and ヨ was dropped. Added layout tests (203 total).
  - Headless E2E: "Show on map" flies to CLIMBCROWN at 東コ-60 (precision: exact spot).
- **2026-12-19 (h):** The owner reported v1 as hard to use, ugly and lacking taste, and couldn't import on iPhone.
  - Wrote DESIGN.md (light-first system, 3-tab IA, onboarding, map spec).
  - Rebuilt the shell: dvh-fixed root, More tab, onboarding.
  - Started a WebKit-based tough UI/UX review agent plus two redesign agents (Map; List/sheets/More).
- **2026-12-19 (i):** The owner confirmed the import failure happened in Safari (not installed), which matches the toolbar-hides-tab-bar cause fixed by the dvh shell. Removed all special treatment of one cosplayer from the app: the seed now has no pre-picked or priority-1 items, and the UI copy names no one (D10 updated).
- **2026-12-20 (j):** Redesign v2 landed (map + list/sheets/More agents). A tough WebKit re-review gave "SHIP WITH FIXES". Fixed: FAB → search-row add, tip vs peek card (map agent), Quick Add duplicate detection, iOS status bar / theme colours, AA red text, dark segmented thumb, chip hit areas, button radius, weekday-free codes, title "List". Remaining minors: import "done" sheet → toast (N8).
- **2026-12-20 (k):** Owner feedback on v2:
  1. The long-press "I'm here" sheet was hidden under the tab bar. Fixed: sheets are now portalled to `<body>`.
  2. They want surroundings (roads, stations).
  3. They want circle avatars.
  4. They want a zone indicator when zoomed.
  5. "No life": the font and colour need a style.

  Built the avatar system myself (D12: fxtwitter/unavatar, IndexedDB + SW cache, monogram fallback, prefetch). Launched a map agent (OSM context layer, zone chip, zone colours, avatar in the peek card) and a visual-identity agent (bundled typeface, palette, motion, illustrated empty states, avatars in list and sheet, DESIGN.md identity).
- **2026-12-20 (l):** Map agent finished: OSM surroundings basemap (`tools/venue/build_context.py`, `data/venue/tokyo-big-sight.context.json`, D13), zone chip and zone tints, zoom tiers, avatar markers and the peek-card avatar. 227 tests pass.
- **2026-12-20 (m):** Identity "Riso Catalogue" (D14) and map harmonisation landed. Final WebKit review verdict: SHIP WITH FIXES. Fixed:
  - avatar prefetch now writes to Cache Storage directly and adds `clientsClaim` (first-visit offline: 45/45, verified);
  - map sheet CSS unscoped after the portal change;
  - failed fxtwitter lookups retry after ~6 h;
  - no blank disc while an avatar loads;
  - scroll guard 350 → 150 ms;
  - unpicked Browse rows carry no priority ring;
  - chip hit area;
  - 東京湾 label contrast;
  - "Outdoors" wording;
  - avatar in Quick Add's "already here" card.

  227 tests pass.
- 2026-12-20 (n): **Visit order, share my spot, corporate booths.**
  - P3-lite (D15): `data/route.ts` (musts → rest → hall-only tiers, NN + 2-opt, floor-change cost); "By hall | Route" on My list with stop numbers and walk distances; dotted trail, "Next stop" pill and Got it → next card on the map. Got it anywhere now marks you at that spot.
  - P4-lite (D16): `data/spot.ts` (`#spot=` base64url JSON, zod-checked); Friends sheet (name, share, pins, paste or type a space → ★ Meet-up); friend pins on the map, tappable; links clear themselves from the URL.
  - P2.0c (D17): `tools/layout/extract_c109_corporate.py` + shared `tools/layout/layout_io.py` (the East tool now keeps booths/frames); 105 booths, S3/S4 frames; booths drawn on 4F.
  - A tough UI review found 6 majors (hall-only first stop, order flip after a tick, name collisions, untappable pins, iOS link handling, stale-mark mismatch); all fixed.
  - 240 tests pass.
- 2026-12-20 (o): **Guide + stale layout fix.**
  - P1.13 guide (`ui/Guide.tsx`).
  - Bug: a stored copy of the *bundled* layout was used over the new bundle, so installs from before (n) never got the corporate booths. The store now always loads the bundled layout and only keeps a layout the user imported. WebKit test seeds an old cached layout and checks 105 booths after reload.
  - Group chat is Messenger, not LINE: copy → Paste is the main path (links open in Messenger's in-app browser).
- 2026-12-20 (p): **iOS/Safari 15 support (D18)**, built by a parallel agent and merged: build-time color-mix/dvh fallbacks, .at() polyfill, compat audit on every build. Simulated Safari 15 matches the new build pixel for pixel; modern Safari is unchanged. 251 tests pass.
- 2026-12-20 (q): **West 1/2 layout** (P2.0b): 1,500 spaces from the official W1-2 map, same conventions as East; tests resolve sample spaces in every West block family. Day 3's ギャルゲー (W2) and 創作 (W1/W2) circles now get exact spots.
- 2026-12-20 (r): **Map tilt merged** (D19, `views/map/tilt.ts`, `tiltLayers.tsx`). All regression flows pass on the merged build (route, booths, guide, stale-layout); compat audit clean. 273 tests pass.
- 2026-12-20 (s): **Plain-text spot sharing + install walkthrough.**
  - D16 revised: no link, no emoji; the message is the data (`parseSpotText`); paste several at once; hand-typed lines work. Phones get Copy + Share…, computers get Copy only.
  - `ui/InstallSteps.tsx`: step-by-step Add to Home Screen for iPhone Safari, iPhone other browsers, Messenger's in-app browser ("Open in Safari/Chrome"), Android (one-tap Install when Chrome offers it) and computers. Used on guide page 6 and in More.
- 2026-12-20 (t): **Mark & share.** The long-press sheet has "I'm here" and "Mark & share" (marks you and opens the share screen; the name field is focused if empty). Plain "I'm here" shows a toast with a Share action. WebKit-verified.
- 2026-12-20 (u): **Contributor guide, sharing guide, sheet swipe.**
  - `docs/CONTRIBUTING.md`: how to find, check and send research (sources + confidence, search tips, space-code check in the app; in-app export, CSV, or the seed generator + tests + PR). README updated (it still said the app wasn't built).
  - Guide page 6 "Share where you are" (send / pin a friend / typed lines); Friends → "How sharing works" opens it.
  - Sheets: a downward drag anywhere in the body closes them once the content is at the top (like iOS), and no more page bounce under a sheet with nothing to scroll.
- 2026-12-20 (v): **Guide visuals.** Pages 4–6 show real app screenshots with the tap target ringed (`tools/guide/capture_guide_shots.mjs` + `to_webp.py`, 5 WebP, ~90 KB, precached); page 7 has a drawn Safari toolbar + share menu (not a screenshot of Apple UI). Re-run the capture script when the UI changes.
- 2026-12-20 (w): **3D data check** for the station walk: OSM has the Conference Tower's inverted pyramids as building parts L2–L8 (25–55 m) plus columns (58 m); 64 staircases, 6 escalators, 6 lifts, 40 walkway bridges; 30 staircases' levels can be inferred from the ways they join. Awaiting the owner's go.
- 2026-12-20 (x): **Help everywhere.** A "?" on each screen opens the guide at its page: List title row (Plan), the map's control stack (On the day), Add a circle (space codes), Friends (sharing). More has a "Guide" pill in its header and the first-run card has "New to Comiket? Take the tour". Opened from a "?", the guide's top button reads Close instead of Skip. `ui/HelpButton.tsx`, `GUIDE_PAGE` in `ui/Guide.tsx`.
- 2026-12-20 (y): More → Settings "Guide / How it works" row removed; the "Guide" pill in More's header replaces it.
- 2026-12-20 (z): **3D model + walk from the station (D20).** Tilted map shows the Conference Tower's pyramids, decks, stairs, escalators and lifts from OSM (`build_access.py` → `access/1`); halls close into roofed buildings when zoomed out. Train button / station tap → walk to East, West or South with "~N min · N sets of stairs" and a No stairs option. Merged from the `model-3d` branch. The map stack is now 8 controls, so on short screens with a card open it hides station, friends and ? until the card closes.
- 2026-12-20 (aa): **Map gestures fix (phones).** Owner: swipes zoomed and pinch did nothing; the 3D/2D button read backwards. Cause: a touch whose pointerup never reached the map stayed in the gesture's pointer set, so every later swipe pinched around that ghost and real pinches were a "third finger" (reproduced by forcing a lost up, in Chromium with real multi-touch; the natural trigger is iOS-only, likely the element under the finger being replaced). Fix: a primary pointerdown clears stale pointers; ups are also caught on window; decorative layers take no touches and the base layers stay mounted across tilt. Also: a touch during a tilt animation used to leave ~3° (flat-looking but "3D"); tilt now jumps to its target and slivers settle flat. The toggle always reads "3D" and lights up when on.
- 2026-12-20 (ab): 3D/2D button back to saying what a tap switches to ("3D" flat, "2D" tilted), at the owner's request; the earlier "backwards" report was the half-tilt bug fixed in (aa).
- 2026-12-20 (ac): Correction to (ab): the 3D/2D button shows the CURRENT mode ("2D" on the flat map, "3D" tilted), which is what the owner asked for from the start.
- 2026-12-20 (ad): **Avatars showed X's login wall (D21).** Cause: when fxtwitter failed (it answers 404 "User not found" for live accounts under load), the app fell back to `unavatar.io/x`, which returns X's "See what's happening" banner with a 200 (seen for `kedamaa`, `ishi_kei`), and the service worker cached it for 60 days; stale profiles also re-queued a lookup on every render. Fix in `data/avatars.ts`: only `pbs.twimg.com/profile_images/` URLs are accepted, unavatar dropped, failures keep the last good picture and back off, lookups are serial and deduplicated and pause after a 429 or 3 failures; old unavatar records and cache entries heal on load. The SW route only caches profile images. WebKit check (iPhone 13, light + dark): healed `kedamaa`, monograms for suspended/failed, 45/45 images offline.
- 2026-12-20 (ae): **Performance, owner picked #2–#4 of the proposal.** Avatar updates are batched (one re-render per ~32 ms instead of one per profile); the 3D model and its painter's sort are built the first time the map tilts, not at startup; production skips zod for our own bundled JSON (D22, guarded by `bundled.test.ts`). Baseline at 6× CPU: warm start interactive 2.8 s; pan/pinch frame costs are mostly SVG layout/paint (proposal #1, CSS transform during gestures, not taken yet).
- 2026-12-20 (af): **Stairs readable on the 3D map (D23, owner picked option C).** One ribbon per flight with an uphill chevron (two for escalators) or neutral treads when the direction is unknown; no tread hatching, no blue. Parallel flights merge (53 → 50). Hidden at venue zoom, shown zoomed in with no walk, and only the walk's own flights while a walk is shown. The walk's level changes are numbered (1↑ / 2↓) on the map, in the card text and in a new side-elevation strip in the walk card, which follows No stairs. Tests for the merge, direction, numbering and profile; WebKit iPhone 13 + SE, light/dark; gesture scenarios abcklm pass. No data format change.
- 2026-12-20 (ag): **X-only circle research.** Three parallel agents read circles' own X posts and display names (fxtwitter, Yahoo!リアルタイム検索; aggregators as leads only). +154 Day 3 circles (East 104, West 41, South 9), and 39 of the 45 `likely` circles confirmed by their own X (0 disagree). Seed 75 → 229 (158 confirmed). Search-index-only finds are `likely`. Open: block ス may be East 2 (three circles quote 東2); see research/C109.md.
- 2026-12-20 (ah): **List: drag the stars, pinned filters (DESIGN §5.3).** Press a ☆ in Browse and drag up or down the star column to add (or, starting on a starred row, remove) many rows; dragging back restores, the list auto-scrolls at the edges, and lifting commits once (new `patchTargets` store action) with an Undo toast ("Added 9 to My list"). Same gesture on the ✓ ring in My list. Taps, keyboard and screen readers still toggle one row; a one-time tip appears on the second hand star within 5 s. The filter chip row is now pinned with the segment and search, with hall headers under it; on screens 740 px tall or less the segment folds away once scrolled (stack 157 → 105 px). Pure stroke logic in `views/stroke.ts` with tests. Real touch (Edge CDP) and WebKit iPhone 13 + SE, light/dark. No data format change.
- 2026-12-20 (ai): **Lists as plain text (D24).** The owner found the JSON export/import too hard to read. New `data/listText.ts`: one line per item, `must 東ア01ab 毛玉牛乳 / 玉之けだま` under a `C109 Day 3 - Duong's list (12)` header, words must/want/maybe/got/soldout/skipped (browse for items not in My list), no icons or emoji. Reading is lenient (NFKC, full-width, Messenger `> ` quotes, CRLF, bullets, `木東`/`東1 ア-02`, 必須/欲しい/余裕), matches by space code then name (NFKC, case-insensitive, alt name), creates plain hand-added items for unknown lines, reports `Added 10 to My list, 2 new circles, 1 line not understood` and lists the lines; spot messages are skipped with a pointer to Friends. Fresh phones load the day's candidates first. `views/ListText.tsx`: Share list as text (My list / All of the day; Copy + Share… on phones, Copy + Save as .txt on computers) and Add from text (Paste, Open a .txt file, Undo, Open My list), in the List ⋯ menu and More → Data; JSON backup, CSV and layout moved under Advanced. `detectImport` returns list text for anything not JSON/CSV. 36 new tests incl. a round trip over all 229 seed items; WebKit iPhone 13 + SE, light/dark: share, fresh-phone add, same My list; desktop shows Copy + Save. No data-file format change.
- 2026-12-22 (aj): **App icon gets a katakana ア.** `tools/icons/make_icons.py` adds ア (for Ariake) at the pin's upper right, printed like the pin (pink strokes over a slightly offset blue plate); the pin is shrunk a little (0.88) and set down-left. Stroke weight, the gap under the top bar and the plate offset were tuned after a design review so it reads as ア at 60 px. The 512 maskable mark is now 0.56 of the icon so all ink stays inside Android's 80% safe circle. The SVG favicon hides the ア and re-centres the pin at 24 px and below (an in-SVG size rule; checked in WebKit and Edge). In-app `LogoMark` unchanged. DESIGN §3 updated.
- 2026-12-22 (ak): **えなこ on Day 3, and time slots before the day.** えなこ is confirmed for 12/31 at the 白銀の城 (Silver Palace) booth No.1361 (West 4) as フェイス: stage 13:00–13:15, photos 13:15–13:20, hand-out 13:20–13:35; 整理券 from 10:30 at the stage area (her own post plus the booth's guest image, read directly). Her MIRESI 1461 day is still TBA; her circle えなこみゅ is Day 2 (西1 め21ab). Seed entry rewritten (confirmed, four times, notes one fact per line); booth 1361 added to `event.json` corporateBooths. Fix: time slots used today's clock on any date, so days before the event showed every slot earlier than "now" as past (struck through, missing from rows). New `clockForDay`: before the day nothing is past and no "Next" badge; after it all are; tests in `ui/format.test.ts`. WebKit iPhone 13 light/dark: her row shows 10:30, sheet shows the four times and notes. Phones that already loaded candidates get it by tapping Load candidates again (picks kept).
- 2026-12-22 (al): **+288 Day 3 circles from X display names.** Circles that put their Day 3 space in their own X display name (read 2026-12-22), parsed for day + space (NFKC; day words incl. 木曜/(木)/31日/12/31, not release dates; `space(day)` order; block must exist in the block index), bios from fxtwitter v2 / vxtwitter for circle names (42 found; the rest use the pen name, noted). East 1 156, East 2 61, East 3 1, East 7 40, West 1 16, West 2 14; 127 adult. Seed 229 → 517 (447 confirmed). Block ス: ten more circles say 東2, none 東1, plus a pasted official notice; still open in research/C109.md. Tests updated (517 items, 491 circles); every item resolves without warnings. WebKit iPhone 13 + SE: Browse 517 renders in ~0.3 s, search by circle name / pen name / code works, map All shows 412/71/9 at 60 fps. No data-format change.
- 2026-12-22 (am): **Avatar URLs baked at build time (D25).** fxtwitter answered "not found" for every account today and vxtwitter refuses browser requests, so phone lookups (one per second, long backoff) couldn't load new avatars and "Avatars for offline" took 10+ minutes. New `tools/research/bake_avatars.py` looks up every seed handle from a script (rotating fxtwitter v1/v2 and vxtwitter, short timeout, second pass) → `data/events/c109/c109.avatars.json` (`avatars/1`: 497 pictures for 498 handles, the 499th is suspended; 46.6 kB, 14.4 kB gzip, lazy chunk). The app uses a stored picture first, else the baked one, and never looks baked handles up (`withBaked`); "Avatars for offline" downloads six at once. WebKit iPhone 13: list avatars with no proxy calls; offline download 497 pictures in 42 s with one lookup (the suspended handle). Schema `schemas/avatars.schema.json`, DATA_FORMAT §8, CLAUDE.md command. Tests: baked path, stored-wins, case-insensitive handles; bundled.test covers the file.
- 2026-12-22 (an): **Merged two circles listed twice** (two X accounts of one circle at one space: NRノワール/NRNOIR 東G07a, わくら/わくらスケベ絵 東A32a). `SAME_CIRCLE` in the seed generator keeps one entry and carries the other's links and tags. Seed 517 → 515.
- 2026-12-22 (ao): **Added せの (東ウ33b)**, a locked X account the display-name pass had skipped; its display name and bio are public. Avatar baked (496 of 497 handles). Seed 515 → 516.
- 2026-12-23 (ap): **+33 Day 3 circles from X posts, 102 circle names, block ス to East 2 (D26).** Yahoo!リアルタイム検索 (batched `ID:` queries over about 2,500 artist accounts, posts read in full via fxtwitter/vxtwitter) found circles that give their Day 3 space only in a post (33 entries; 全角14字 has two member accounts), the circle name for 102 entries that only had a pen name (pen name moves to author), and J9歌劇団's own post (now confirmed). Judgement entries carry notes: 紳士の教養 (東V34a, via voice actress 乙倉ゆい), 人間ごっこ (東H12ab, anthology contributor), ケンソウオガワ (東ス42a, `likely`, link card only). Ten placement notices print ス as 東２ホール, so ス moves from E1 to E2 in `event.json` and the layout (shifted about 4 m into E2, under the partition; the East extractor now shifts such blocks whole instead of clamping each cell). Avatars baked: 529 of 530 handles. Seed 516 → 549.
- 2026-12-23 (aq): **The group's must list ships in the seed (D27).** 352 candidates start picked as Must (`GROUP_MUST`), so Load researched candidates restores the list after Delete everything. listText round-trip tests now start from an unpicked copy of the seed.
- 2026-12-23 (ar): **Map: no more blank 4F.** Owner report: after ticking Got it in My list, the map's 4F looked empty. Cause (two agents: a WebKit repro and a code trace): the map's My list / All is the List's own setting, so in My list only picked items are drawn and no 4F item was picked; and switching floor while zoomed into East kept the view over East, where 4F has no halls. Now a floor switch brings that floor's halls into view when none are on screen, and an empty floor in My list shows "Nothing from My list on 4F" with Show all. Verified in WebKit (iPhone 13 light, SE dark).
- 2026-12-23 (as): **A dot on More for updates.** An app update waiting (also after Later on the banner) and newer researched candidates than the phone's copy now put a pink dot on the More tab; More shows an "App update ready" row with Reload, and the candidates row says what's new ("3 new · 1 updated") with a primary Update (`ui/updates.ts`). WebKit-verified on iPhone 13 light and SE dark, including a simulated service-worker update. Also: the second かみしき account (@Kamishiki_d1) is linked on its entry.
- 2026-12-23 (at): **Paste an X link to add someone (D28).** Add and Edit start with an X link field: a profile link, post link or @handle fills in the name, picture and space (from the post, X name or bio), and says so when the account is already listed. List search finds @handles and pasted links. A lone link or @handle is no longer misread as a space (`x.com/artist123` was t-123). 914 tests pass; verified in WebKit (iPhone 13 and SE, light and dark) with live lookups of a post and a profile, plus stubbed outage, offline and look-up-later runs. fxtwitter's profile lookup was down for part of the session; its post lookup was not. Not yet tried on a real phone.
- 2026-12-23 (au): **X link: a space in brackets is read.** `40原@３日目西１ 【ひ18ab】` (@iyapan40) gave no space, because the pattern stopped at a bracket between the hall and the block letter. Brackets there are now accepted, giving 木西ひ-18ab. 923 tests pass.
- 2026-12-23 (av): **The owner's full list ships to everyone (D29).** Compared all 557 lines with the seed: 352 Must and every seat already matched; 8 hand-added circles were new and now start as Want. 3 seats are confirmed from X profiles (40原, ひがしもん, 森宮缶); 5 are unverified. Avatars baked for the 4 with a known account.
- 2026-12-30 (aw): **Compared our map with comiket-route.web.app and comiket-map.com (B-Spline); plan only.** Added P3.0 (tonight) and P3.5 (after C109). Measured on the real list: the Route button freezes for 10.8 s in WebKit, and the route crosses East, West, East. Not taken: accounts, live stock and queue status (they need the network), and copying either site's data.
- 2026-12-30 (ax): **3D map redesign (D30), on branch `map-3d-look`.** Rows coloured by letter family, paper floors with zone-coloured walls, one floor at a time, no roofs, no stairs or raised decks, livelier water and parks, smaller dots at mid zoom. Done with a designer, a UX reviewer and two testers (agents). Deployed from `main`. Still open: the guide's screenshots show the old map (`tools/guide/capture_guide_shots.mjs`), and a check on a real iPhone.
- 2026-12-30 (ay): **Route no longer freezes** with the full list and no mark (P3.0, `data/route.ts`). 933 tests pass.
- 2026-12-30 (az): **Safer adds, Select mode, guide for friends and 3D (D31).** Enter no longer saves in the add and edit forms; a location is required and chosen with Day / Zone / Row dropdowns plus a number. My list has no tick boxes: a pinned Select button, then Got it or To do with Undo. The guide has new pages for the 3D map and friends' pins, all pictures retaken, and step numbers now go on after a picture. 955 tests pass; WebKit-verified at 390 and 375 px, light and dark. Not checked: a real iPhone keyboard and real finger drags.
