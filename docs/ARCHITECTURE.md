# Architecture

## One-paragraph version
A static PWA (Vite + React + TS) is served over HTTPS from GitHub Pages
(D3), and the repo is public. Each member installs it once at home. After that it runs fully offline:
- The service worker precaches the app shell, venue geometry, event facts and the research seed.
- The member's picks and ticks live in IndexedDB.
- The traced booth layout (`layout`) is bundled once traced. A layout file can also be imported, for editing or for a newer version (D4).

The map is plain SVG in a local metric frame, with pinch-zoom. The GPS dot is
converted from lat/lng at the edge (D7). There is no server until P4 (D8).

## Stack
| Concern | Choice | Why |
|---|---|---|
| UI | React 19 + TypeScript (strict) | Owner's preference. Small, well known. |
| Build | Vite 8, `@vitejs/plugin-react` | Fast. Node 20.19 is supported. |
| PWA | `vite-plugin-pwa` (Workbox, `generateSW`, `registerType: 'prompt'`) | Offline precache and installability. Prompt-to-update so nothing reloads mid-event. |
| Validation | `zod` 4 | Every imported file is untrusted input. |
| Map pan/zoom | In-house `usePanZoom` hook that drives the SVG **viewBox** (pointer events: pan, pinch, double-tap, wheel; tap and long-press routing; ghost-click guard) | CSS-transform libraries blur SVG on iOS. No dependency. No tiles needed: the venue is a few polygons. |
| Storage | IndexedDB via `idb-keyval` (~600 B) | Survives restarts. Persistent for installed PWAs. Use `navigator.storage.persist()`. |
| Tests | Vitest 4.1.x | Vitest 5 needs Node 22. |
| LAN phone testing | `@vitejs/plugin-basic-ssl` + `vite --host` | iOS only allows geolocation and service workers over https. |
| Lint | oxlint (from the template) | Already set up. |

No router library: three or four tabs live in state, with a hash for deep links.
No CSS framework: CSS variables, `prefers-color-scheme` for dark mode, and
`env(safe-area-inset-*)` for the iPhone notch.

## Data flow
```
 bundled (public, cacheable)                imported per phone (private)
 ┌───────────────────────────┐              ┌──────────────────────────┐
 │ venue/tokyo-big-sight.json│              │ targets.json / .csv      │
 │ events/c109/event.json    │              │ layout.json (traced, P2) │
 │ c109 targets.seed (D4)    │              │ my exported list (share) │
 └─────────────┬─────────────┘              └────────────┬─────────────┘
               │ fetch (precached by SW)                  │ <input type=file> / share
               ▼                                          ▼
        zod parse + checks                         zod parse + checks
               │                                          │
               └──────────────► store (React context) ◄───┘
                                   │   persisted to IndexedDB:
                                   │   targets + per-item status, layout, settings
                                   ▼
          resolve(target) ─► { hall, position, precision: 'space'|'block'|'hall'|'none' }
                                   │
              ┌────────────────────┼─────────────────────┐
              ▼                    ▼                     ▼
          Map tab              List tab            Target detail sheet
```

### Resolving a target to a map position
1. Parse `where` with the space-code grammar (DATA_FORMAT.md §4). The result is `{area?, hallHint?, block, number, half}`, a booth number, or a hall id.
2. Space: look up `event.blockIndex` (block, number) → hall.
   - If `layout` has runs for that block, interpolate the space position. Precision `space`.
   - Else if the layout has the block but no run covering the number, use the block centre. Precision `block`.
   - Else use the hall centroid. Precision `hall`.
3. Booth: look up `layout.booths[no]`. Failing that, use `event.corporateBooths[no].hall` and its centroid.
4. Nothing resolvable: precision `none`. Show it in the list, not on the map.

Precision is shown in the UI, e.g. "approx." on hall-level markers. Showing a
hall-level guess as an exact dot would be a lie.

### Coordinates
- `venue.frame.origin` (lat, lng) maps to (0,0). `x` is metres east and `y` is metres south. An equirectangular projection is accurate to well under 1 m across the 1 km site.
- Each hall has `frame = {origin, angleDeg, w, h}`, its minimum-area rectangle with `u` along the long side. Layout points are `(u,v) ∈ [0,1]²` in that frame, which makes tracing from a PDF hall plan a matter of scale and offset.
- GPS: `(lat,lng) → (x,y)` uses the same formula as `tools/venue/build_venue.py:to_local`. Keep both in sync (there's a unit test fixture in P1).

## Screens (P1)
Bottom tab bar, thumb-reachable:
1. **Map.**
   - Halls: closed ones hatched, unused ones dimmed.
   - A **1F/4F floor switcher**: W3/W4 and S3/S4 are stacked above other halls.
   - Target markers coloured by priority, and hall badges with counts.
   - The GPS dot plus accuracy circle, and a "you're in E2" chip.
   - Tapping a marker opens a bottom sheet. Tapping an empty block offers "add here".
2. **List.**
   - Two views: **My list** (`picked`, the route input, D10) and **Browse** (all candidates). ☆ moves an item between them; dragging down the ☆ (or ✓) column sets many rows in one store update (DESIGN §5.3).
   - Quick add: type a space code and see a live parse preview.
   - Grouped by hall then block, or by priority. Filters for day, tags, status and kind.
   - Large status buttons (todo / got / sold out / skip).
3. **Import/Export.** Pick a file, preview a diff (added, changed, unchanged, invalid with reasons), then apply. Export everything as one JSON file.
4. **Settings/About.** Event and day selector, data versions, OSM attribution, storage-persist status, update prompt.

## Offline and update model
- Precache the app shell, `venue.json` and `event.json`. Bump versions on change.
- `registerType: 'prompt'`: a new version shows a banner. It never auto-reloads; a reload during the event could interrupt someone mid-checklist.
- All state writes go to IndexedDB immediately. The app must survive iOS killing it.
- An install checklist in Settings shows four ticks: installed (display-mode standalone), storage persisted, data imported, location permission granted.

## Location (D7)
- `navigator.geolocation.watchPosition` with `enableHighAccuracy: true`, only while the Map tab is visible, to save battery.
- Point-in-polygon against the hall polygons decides "probably in X". If accuracy is over 60 m, say "near X" instead.
- The manual "I'm here" position is stored with a timestamp. It is preferred over GPS for 10 minutes.

## Later phases (shape only)
- **P3 route:**
  - The walking graph is hand-made in `event.json` or `venue.json`: nodes at hall doors, the galleria, the bridge, the atrium and the south concourse, with edge lengths from geometry and crowd multipliers per time of day.
  - Ordering uses priority-weighted nearest-neighbour plus 2-opt, with time windows for timed events.
  - All of this runs in TS on the phone.
- **P4 group:** the transport is open (D8). The app side is a `presence` store of `{member, position|checkin, ts}` plus "assign target to member".
- **Built so far toward P3/P5 (D19, D20):** the tilted SVG map (no three.js) draws a 3D model from `data/venue/<venue>.access.json` (`access/1`, a lazy precached chunk like the basemap, loaded by `loadAccess()` in `data/bundled.ts`). The same file holds an OSM walking network with heights; `data/walk.ts` runs Dijkstra on it for the walk from a station (crowd pace 1 m/s, stairs 0.45 m/s along the flight, escalator queue 20 s, lift wait 60 s). Painter's order is solved once per file (`views/map/model3d.ts`); a zoom step only re-projects.
- **P5 3D (D9):**
  - A lazy-loaded three.js / react-three-fiber view that extrudes the `venue.json` polygons by `level`.
  - Position comes from horizontal GPS. The floor comes from check-in or a manual pick, never from GPS altitude.
