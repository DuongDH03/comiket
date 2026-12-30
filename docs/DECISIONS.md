# Decisions

Format: context → decision → consequences. Newest at the bottom. Status is
`accepted`, `proposed` (waiting for the owner) or `superseded by D<n>`.

## D1: Installable web app (PWA), not a native app (accepted, 2026-12-19)
- **Context:** The app has to run on 5 people's phones, likely a mix of iPhone and Android. Development happens on Windows. A native iOS build (Swift, or Tauri/React Native with an iOS target) needs a Mac with Xcode and Apple signing.
- **Decision:** Build a PWA with Vite, React and TypeScript. Each member opens the URL once and does "Add to Home Screen".
- **Consequences:**
  - One codebase, and no app store involved.
  - iOS limits apply:
    - No background geolocation; location works only while the app is open.
    - Storage for an *installed* PWA is persistent, but a plain Safari tab can be evicted after about 7 days without use. Members must install, not just bookmark.

## D2: No Rust in P1–P3 (accepted, 2026-12-19)
- **Context:** The owner said "Rust first" but asked for advice once it was clear the target is phones.
  - Phones run JS, so Rust would need WASM. The heaviest computation planned is ordering about 50–100 stops, which takes milliseconds in TS.
  - A Rust server would be a hard dependency on event day, and the network there is unusable.
- **Decision:** P1–P3 are pure TypeScript with no server. The empty `server/` crate scaffolded on day 0 was removed.
- **Consequences:**
  - Rust is reconsidered **only** for P4 (group tracking), which needs an always-on relay. That choice stays open; see D8.

## D3: Static hosting on GitHub Pages from this (public) repo (accepted, 2026-12-19)
- **Context:**
  - The PWA needs HTTPS for the service worker and geolocation.
  - The PC can't serve the app at the event.
  - The owner decided the repo will be **public**, which makes free GitHub Pages available with no extra account.
  - The app is fully static; everything dynamic runs on the phone.
  - Earlier proposal (Cloudflare Workers static assets) superseded; it stays the fallback.
- **Decision:**
  - A GitHub Actions workflow (`.github/workflows/deploy.yml`, added in P1.9) builds `web/` and publishes `web/dist` with the official `actions/deploy-pages`.
  - The site is served at `https://<user>.github.io/<repo>/`, so the Vite `base` and the PWA `scope`/`start_url` use that sub-path, configured from one env var.
  - LAN https dev with basic-ssl is for testing only.
  - Step-by-step guide: [DEPLOY.md](DEPLOY.md).
- **Consequences:**
  - Costs $0. One repo, and every push to `main` redeploys.
  - The GitHub username appears in the URL.
  - Neither GitHub Pages nor any other static host can run the P4 live relay. That needs a separate service (D8); a Cloudflare account may come back then.

## D4: What may be public (revised 2026-12-19, twice)
- **Context:**
  - The repo and the site are public.
  - The research seed holds public information.
  - Traced layouts are **our own coordinates** for where blocks and booths sit. Facts about placement are weakly protected, if at all, and fan sites already publish full C109 placement data.
  - The reference material is a different matter: Comiket's map PDFs and Big Sight's floor maps are copyrighted artwork, and their terms limit them to private use.
  - The first revision gitignored traced layouts too. The owner pushed back ("the data is public"), and the realistic risk of publishing coordinates is at most a takedown request, so that was over-cautious.
- **Decision:**

  | Data | Repo | Bundled into site | On phone |
  |---|---|---|---|
  | Venue geometry (OSM, ODbL, attributed) | ✅ | ✅ | cached |
  | Event facts (`event.json`) | ✅ | ✅ | cached |
  | Research seed (`targets.seed-*.json`) | ✅ | ✅ as a "Load candidates" button | copied into IndexedDB |
  | Traced layouts (`*.layout.json`, our coordinates) | ✅ | ✅ | cached; can also be imported or edited |
  | Reference PDFs and screenshots of official maps | ❌ gitignored (`data/raw/`, `*.pdf`) | ❌ | – |
  | Picks, status, check-ins, positions | ❌ | ❌ | IndexedDB only, shared by export file |

- **Consequences:**
  - Install is "open URL → Add to Home Screen → Load candidates". There are no files to send around.
  - If Comiket or Big Sight ever object, remove the layout files. The app falls back to hall-level markers (D5).

## D5: Booth layout comes from tracing the public map PDF in an in-app editor (accepted, 2026-12-19)
- **Context:**
  - Comiket publishes no machine-readable layout.
  - The Webカタログ API forbids web-app clients and bulk export, and needs a paid account.
  - The official C109 map PDFs (`C109Map_e123/e7/w12/s12_B4.pdf`) are vector, but their text is outlined, so it can't be extracted.
- **Decision:**
  - Model each block as one or more straight **runs** of numbered spaces in hall-relative coordinates.
  - Trace them by hand over the PDF in a P2 editor.
  - Until a hall is traced, targets resolve to **hall level** (the marker sits at the hall centroid with a count badge).
- **Consequences:**
  - Reuse across years: copy the previous layout and adjust runs. Block letters usually keep their places within a hall.
  - Only halls with targets need tracing. For C109 Day 3 that is E1, E2, E3, E7, plus W2 if adult games matter.

## D6: Venue geometry comes from OpenStreetMap (accepted, 2026-12-19)
- **Context:** OSM has polygons for E1–E7, W1–W4, the buildings, the atrium, galleria, bridge and stations. E8 and S1–S4 have no per-hall polygons.
- **Decision:**
  - `tools/venue/build_venue.py` converts an OSM extract into `data/venue/tokyo-big-sight.venue.json`, using a local metric frame and a minimum-area hall frame.
  - The missing halls are traced in P2 inside their building outline.
- **Consequences:**
  - Real, georeferenced geometry, so the GPS dot lands in the right place.
  - Requires ODbL attribution in the app's About screen.

## D7: Location is honest: GPS gives the hall, the user gives the booth (accepted, 2026-12-19)
- **Context:** GPS under the hall roofs drifts 20–50 m or more. Halls are about 90–140 m wide, and a block aisle is about 5 m. Indoor BLE/Wi-Fi positioning isn't available to a PWA.
- **Decision:**
  - Show the GPS dot with its accuracy circle, and derive "you're probably in East 2" by point-in-polygon.
  - Offer "I'm at …": tap a block or space, or tick a target as done, which sets the position precisely.
- **Consequences:**
  - Routing (P3) and group sharing (P4) prefer the manual position whenever it is recent.

## D8: Group tracking transport is TBD (proposed, decide before P4; (c) built for C109, see D16)
- **Options:**
  - **(a) Small relay server with a WebSocket room per join code.**
    - Language is open: Rust/Axum here would be a legitimate use of Rust.
    - Hosting: a cheap VPS or Fly.io.
  - **(b) Managed realtime:** Cloudflare Durable Objects/PartyKit, Supabase Realtime or Firebase.
  - **(c) No server:** "share my status" produces a short text or URL to paste in the group chat (Messenger), and the app parses everyone's pastes.
- **Constraints that apply to all three:**
  - iOS PWAs report location only while open.
  - Mobile data at the venue is congested, so messages must be tiny, queued and retried.
  - Manual check-ins are worth more than GPS (D7).

## D9: The 3D map is a later, lazy-loaded view; GPS gives position, not floor (accepted, 2026-12-19)
- **Context:**
  - The owner wants a 3D map after the 2D one.
  - Big Sight has stacked halls: W3/W4 sit above W1/W2, and S3/S4 above S1/S2, on 4F.
  - A phone's GPS gives latitude/longitude well outdoors and poorly indoors (D7). Its altitude is far worse: it often errs by 10–30 m or more, enough to confuse 1F with 4F.
  - Browsers don't expose the phone's barometer, which is what native apps use for floor detection.
- **Decision:**
  - The 3D map (P5) comes after 2D. It uses three.js through react-three-fiber, lazy-loaded so the 2D app stays light, and is built from the same `venue.json` polygons.
  - In 3D, *your position* is the horizontal GPS position.
  - The floor is taken from your last check-in or a manual pick. When it's unknown, a vertical marker spans the floors.
  - The 2D map gets a floor switcher in P1 anyway, because stacked halls would otherwise overlap.
- **Consequences:**
  - 3D is a "where is that relative to everything else" overview. Walking navigation stays 2D-first.
  - Raw GPS altitude may later be shown as a hint, but it's never trusted.

## D10: "My list" is the set of picked items; everything else is browse-only (accepted, 2026-12-19)
- **Context:** Routing (P3) needs the list of booths you actually intend to visit. The research seed holds 75 *candidates*, not decisions.
- **Decision:**
  - Add `picked: boolean` to target items (targets/1; no data is in the wild yet, so there's no version bump).
  - Routing and "My list" use `picked && status == 'todo'`.
  - Seed items are all `picked: false` with default priority. Every user picks and ranks their own; the app gives no item special treatment.
  - Items added by hand default to `picked: true`.
  - Lists can be built in the app (quick add from a space code or a map tap), not only from imported files.
- **Consequences:**
  - Each member can pick a different subset from the same seed, which also prepares P4.1 (splitting the list among members).

## D11: Layouts are extracted from the vector map PDFs, not hand-traced (accepted, 2026-12-19; amends D5)
- **Context:** Comiket's catalogue map PDFs are vector. Islands are drawn as two-column cell stacks with row separators, and numbering follows a fixed pattern: the right column counts up from the bottom, the left column continues from the top. Digits and letters are outlined glyphs, so the hand-read facts are encoded as checked constants: island order, wall path order and page→frame orientation.
- **Decision:**
  - Generate `layout/1` per event with a script (`tools/layout/extract_c109_east.py` for C109 East).
  - The script fails loudly if any cell count disagrees with the constants, and validates against the venue polygons.
  - The PDFs stay out of git. The output (our coordinates) is committed and bundled (D4).
  - The P2 editor becomes a fallback.
- **Consequences:**
  - A new year means re-running the script with updated constants (block order, wall ranges) and re-checking the overlays.
  - Accuracy is "right column, right row, a few metres absolute", because the PDF is schematic.
  - Each new hall group, such as W12 and S12, needs its own orientation check.


## D12: Circle avatars come from X via public proxies, online only, cached for offline (accepted, 2026-12-20; amended by D21)
- **Context:** The owner wants circle avatars "if there's internet". X has no free, keyless API. A browser can call `api.fxtwitter.com/{handle}` (CORS `*`; it returns `avatar_url` and the current display name) and `unavatar.io/x/{handle}` (an image, rate-limited).
- **Decision:**
  - The handle comes from an item's X/Twitter link.
  - Look up the profile through fxtwitter, falling back to the unavatar image URL (dropped in D21). The lookup is stored in IndexedDB; the image bytes are cached by the service worker (`avatars`, CacheFirst, 60 days).
  - When offline or unknown, show a coloured monogram.
  - More → "Download avatars for offline" warms the cache at home.
- **Consequences:**
  - These third-party services see which handles are looked up. They're public circle accounts, so this is acceptable.
  - If a service disappears, the app silently falls back to monograms.
  - The X display name, which often contains the circle's space (e.g. "mignon@3日目東ア05ab"), is shown in the item sheet. It could later be used to verify placements automatically.

## D13: An OSM surroundings basemap plus zoom tiers, bundled (accepted, 2026-12-20)
- **Context:** The owner wants roads and stations around Big Sight, and to know which zone they're looking at when zoomed in.
- **Decision:**
  - Bundle a simplified OSM context layer (`venue-context/1`, about 38 KB gzip) as a lazy, precached chunk.
  - Fit-all frames the venue plus Tokyo Big Sight station (U11) and Kokusai-Tenjijo (R03).
  - Zoom tiers:
    - far out: one label and pill per zone (東 EAST / 西 WEST / 南 SOUTH);
    - venue zoom: hall names and pills;
    - in a hall: the zone chip ("東1 · East Hall 1 · 1F", tap to fit) and avatar markers.
  - Halls are tinted by zone (`--zone-east/west/south`).
- **Consequences:**
  - A new venue or year re-runs `tools/venue/build_context.py`.
  - Station names and the 東京湾 label position are hand-specified in the build script.

## D14: "Riso Catalogue" identity with a bundled Latin display face (accepted, 2026-12-20)
- **Context:** The owner said v2 had "no life… the font, the color… have a style."
- **Decision:**
  - The identity is "Riso Catalogue": newsprint paper and sumi ink, with two spot inks. Riso pink (`--accent`) is the only colour you tap; riso blue (`--accent-2`) carries information.
  - Signature touches: hall stamps, hard-offset "print" shadows (at most one per screen), stamp micro-interactions and illustrated empty states.
  - Typeface: **Bricolage Grotesque** (SIL OFL), 700 and 800 latin woff2, about 44 KB, bundled and precached for offline. Japanese stays on system fonts (Hiragino / Noto Sans JP).
  - Full rules are in DESIGN.md §3.
- **Consequences:**
  - The first paint may swap fonts (`font-display: swap`).
  - Japanese and Latin pairing needs a real-iPhone check, because WebKit on Windows uses fallback JP fonts.
  - Any new UI must follow the identity's do/don't list.

## D15: P3-lite visit order is a straight-line tour, musts first (accepted, 2026-12-20)
- **Context:** the full walking graph (P3.1) is a stretch before C109, but a sorted-by-hall list still zig-zags, and wall circles sell out early.
- **Decision:**
  - Route over My list's to-do items for the day, in three tiers: Musts, then the rest, then hall-only (approximate) stops. Each tier is a nearest-neighbour tour, tidied with 2-opt, continuing from the end of the previous tier.
  - Cost is straight-line metres plus 120 m per floor change. Input is sorted by id, so the same list always gives the same route.
  - Start from your mark when it's under 10 minutes old (the same window as the status pill). Without one, the shortest open path picks its own start. Long lists (over 40 stops) sketch a spread of starts and tidy only the best three (2026-12-30).
  - Ticking Got it (list, peek card or sheet) marks you at that spot. So the route re-plans from where you are, and the order doesn't flip after a tick.
- **Consequences:** it ignores walls and doors, so a leg across a hall wall is underestimated. The order is good for sweeping a hall and fine between halls. P3.1 replaces the cost function, not the UI.

## D16: "Share my spot" is one plain-text chat line, no server and no link (accepted, 2026-12-20; revised the same day; D8 option (c))
- **Context:** there are 11 days left, mobile data at the venue is congested, and a server for 5 people is a burden. The group chat is Messenger; its messages usually get through, slowly.
- **First version (dropped):** a readable message plus a `#spot=` link. Links don't reach the home-screen app: iOS never opens links in it, and Messenger opens them in its own in-app browser, which has none of your data.
- **Decision:**
  - The message itself is the data. One line with no emoji and no link, e.g. `Duong @ 東1 ア-02 (East 1, 1F) 11:42`. Every phone has the same venue + layout, so the space code places the pin.
  - A mark that isn't on a space adds `(pos x,y)` in venue metres.
  - Receivers copy one or several messages and Paste them in Friends. Each line with a place becomes a pin (newest per name). A hand-typed `yuu at 東1ア02` works too, and a bare place becomes the ★ Meet-up pin. The time is read as Tokyo time today.
  - **Phones** (iPhone/iPad/Android): Copy, plus "Share…" for the OS share sheet (text only). **Computers:** Copy only. The desktop share dialogs (Windows/macOS) go to mail and similar apps, which isn't what anyone wants. If the clipboard is blocked, the text is selected for a manual copy.
  - A name is required to share.
- **Consequences:** this is not live tracking, only the last thing someone chose to share. A pin is as exact as the layout, so spaces are exact and halls are approximate. Copying in Messenger is long-press → Copy.

## D17: Corporate booths are extracted from the booth pamphlet; the hall comes from geometry (accepted, 2026-12-20)
- **Context:** 26 of the 75 seed items are corporate booths, all shown at hall level. The official pamphlet (https://www.comiket.co.jp/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf) has vector maps with booth numbers as real text.
- **Decision:**
  - Fit one least-squares affine per floor plan, from wall corners of the drawn hall floor to OSM vertices. West 3/4 is a two-page spread, fitted to the W3/W4 polygons (residuals 0.8–4.5 m). South 3/4 is fitted to the main body of the OSM South building (exact 4-corner fit).
  - Orientation: page up = SSE in both plans. This was checked against the W3/W4 junction in OSM and the overview insets, and the scale agrees on both axes.
  - A booth's hall is the OSM polygon (or frame) containing its centre, because the pamphlet doesn't draw the W3/W4 boundary.
  - S3/S4 frames split the South body at the drawing's waist. They are stored in `layout.hallFrames`.
- **Consequences:**
  - The standard booth comes out at 3.1 × 3.1 m in the West. Every hall already in `event.json` agrees.
  - South positions are less certain: there is no per-hall OSM polygon, and the 4F extent is assumed to match the body. The confidence is "likely".
  - Re-run order doesn't matter: both extractors keep each other's keys (`layout_io.py`). The PDF is never committed.


## D18: Browser support floor is iOS/Safari 15.0 (accepted, 2026-12-20)
- **Context:** one of the 5 phones is an older iPhone (6s or newer, so it can run iOS 15+). The app used `color-mix()` (Safari 16.2), `dvh` (15.4), `Array.prototype.at` (15.4) and Vite's modern build target. On iOS < 15.4 it rendered a blank screen.
- **Decision:**
  - Vite build target `safari15`/`ios15`.
  - `web/scripts/postcss-ios15.ts` generates `@supports not (...)` fallbacks at build time for `color-mix()` and `dvh`, resolved from the `index.css` tokens for light and dark. Modern engines render unchanged (screenshots pixel-identical).
  - New built-ins need a polyfill in `src/polyfills.ts`. `tsconfig.app.json` allows only ES2021 built-ins in `src`.
  - `web/scripts/compat-audit.mjs` runs after every build and fails on regressions.
- **Consequences:**
  - A `color-mix()` on a token that is set per element (other than refinements of the same selector) fails the build. Use a `:root` token instead.
  - On iOS 15, `:has()` press tints, `:focus-visible` rings, `text-wrap` and `overscroll-behavior` quietly do nothing.
  - Not yet run on a real iOS 15 device; it was checked by simulating Safari 15 in WebKit.

## D19: The map tilts as a 2.5D view of the existing SVG (accepted, 2026-12-20; amends D9)
- **Context:** the owner wants a Google-Maps-style tilt so "the booth is upstairs" reads at a glance. D9 planned a lazy three.js view, but runtime dependencies over ~20 kB need approval, three.js needs newer WebGL than some phones have (D18), and CSS 3D blurs text on iOS.
- **Decision:**
  - Tilt the existing SVG with an orthographic camera pitched 0–55° (the 3D button goes to 50°; a two-finger vertical drag tilts; lifting under 8° snaps flat).
  - Each floor is a flat, transformed plane relative to the current floor. Heights are drawn in screen px as a diagram, so 4F always floats above 1F.
  - 4F halls without an outline (S3/S4) use their building, dashed.
  - Taps map back exactly. Only current-floor markers are tappable; the other floor is drawn lighter with small dots.
- **Consequences:**
  - No new dependency; works offline and on iOS 15. At tilt 0 the map is pixel-identical to before, and nothing re-renders on pan.
  - There's no perspective. While tilted, GPS sits on the floor being viewed and the route shows other-floor legs faintly. Zoomed into West on 1F, the faint 4F slab overlaps W1/W2 a little.
  - three.js stays an option for a real 3D view later.

## D20: A 3D Big Sight model and the walk from the station (accepted, 2026-12-20; extends D19)
- **Context:** the owner wants to see Big Sight in 3D and the walk in from the Yurikamome station, stairs included. three.js stays ruled out (D19: no big runtime dependency).
- **Decision:**
  - `tools/venue/build_access.py` derives `data/venue/tokyo-big-sight.access.json` (`access/1`) from OSM: building volumes from `height`/`min_height` (the Conference Tower's inverted pyramids are real building parts), and a walking graph of streets, decks, stairs, escalators and lifts.
  - Walkway heights are inferred, because OSM `layer` here is relative and `level` is inconsistent: streets are ground; bridges and the 2F entrance plaza are a 6 m deck; flat ways take the nearest anchor's height; a staircase at least 7 m long changes one storey.
  - Rendering stays in the D19 SVG. Real metres are pinned to the 15 m 4F plate, and the painter's order is solved once per file. Halls close into roofed buildings when zoomed out and open into the trays when zoomed in.
  - The walk is Dijkstra at 1 m/s with costs for stairs, escalators and lifts, plus a "No stairs" option. It starts from a train button in the map stack or a tap on a station icon, and goes to each building (East, West, South) with the building holding most of today's picks first.
- **Consequences:**
  - No new dependency; works offline and on iOS 15. The access data is a ~50 KB lazy chunk, and the flat map is unchanged.
  - About a fifth of flights have no direction that can be inferred (they still count as stairs). Hall roofs are an estimated 20 m (dashed edge), and the surrounding buildings stay flat.
  - The walk ends at a building's first door or the 2F bridge, not at a specific hall.

## D21: Avatars accept only real X profile pictures; unavatar is dropped (accepted, 2026-12-20; amends D12)
- **Context:** On a real phone some avatars showed X's logged-out "See what's happening" banner. Probing the seed handles (2026-12-20):
  - `unavatar.io/x/{handle}?fallback=false` answers **200 image/jpeg with X's login-wall banner** (1202x634, 117,124 bytes, sha256 `a2e144f0…`) for `kedamaa` (a live account with a picture) and `ishi_kei` (suspended). `fallback=false` doesn't stop it. It also allows only 25 requests per IP (`x-rate-limit-limit: 25`).
  - fxtwitter returned a real `pbs.twimg.com/profile_images/…` URL for 44 of 45 handles when called slowly, and `404 {reason: "suspended"}` for `ishi_kei`. Under load it also answers **404 "User not found" for live accounts** (seen for `mignon` and most handles after ~100 lookups in a few minutes).
  - The old code sent every failed fxtwitter lookup to unavatar, stored that URL for 6 hours, and the service worker cached the banner for 60 days. A stale profile re-queued itself on every re-render, so lookups piled up and made fxtwitter fail more.
- **Decision:**
  - Only a `https://pbs.twimg.com/profile_images/…` URL is ever shown, stored or cached; anything else (default egg, banner, proxy) means "no picture", so the monogram shows. unavatar is not used.
  - Only `404 reason: suspended` is a final "no picture". Everything else that isn't a profile (429, 5xx, 404 "User not found", HTML, network, timeout) is a retry: the last good picture is kept and the next try backs off (15 min, 1 h, 4 h, 16 h, then daily).
  - Lookups run one at a time, 1 s apart, at most once per handle at a time. After a 429 or three failures in a row, all lookups pause for 10 minutes (longer if `Retry-After` says so).
  - Healing: stored profiles with a non-profile URL are treated as unknown and looked up again; non-profile entries are deleted from the `avatars` cache. The service worker caches only `pbs.twimg.com/profile_images/`. "Avatars for offline" fetches images with CORS and stores only a 200 `image/*`.
- **Consequences:**
  - Phones heal by themselves the next time they're online; no reset needed.
  - A handle that fxtwitter can't see (suspended, deleted, or fxtwitter down) shows the monogram. We can't do better without logging in to X.
  - A first full lookup of 45 handles takes about a minute in the background.

## D22: Production builds trust their own bundled data (accepted, 2026-12-20; amends the "validate every imported file" convention)
- **Context:** startup on an old iPhone (measured at 6× CPU) spent ~0.12–0.2 s in zod parsing the venue, event, context, access, seed and layout JSON that the app ships itself. Those files never change after the build.
- **Decision:**
  - `data/bundled.ts` parses our own bundled JSON with zod in dev and tests only; a production build uses it as-is.
  - `data/bundled.test.ts` proves it's safe: for every bundled file, every value `schema.parse(raw)` keeps must already be in `raw` unchanged (no defaults, transforms or coercion). Keys the schema doesn't declare (e.g. `polygonLatLng`) stay in the object unparsed; nothing reads them. A file that fails it fails CI, not the phone.
  - Everything that comes from outside the bundle (imports, pasted text, IndexedDB state, fxtwitter) is still parsed at the boundary.
- **Consequences:** faster start. zod stays in the main chunk (imports and storage need it), so the download is the same. Adding a `.default()` or `.transform()` to a bundled schema makes the test fail: then either keep the data in its parsed form or parse that file at runtime again.

## D23: Stairs read as one glyph per flight, and the walk numbers its level changes (accepted, 2026-12-20; amends D20)
- **Context:** the owner found the 3D map's stairs "way too convoluted". All 53 flights drew at every zoom, with or without a walk (44 on screen in a framed walk, of which 0–2 were on it). Each was a ladder of 1.3 px treads that read as a zebra crossing. Escalators were hatched in the railway's blue. A ladder has no direction. OSM maps one wide stair as several parallel ways (five on the East promenade). The walk's badge covered the flight it marked and had no number, so "2 sets of stairs" couldn't be matched to the map. The owner picked option C of the proposal.
- **Decision:**
  - **One glyph per flight.** A solid ribbon in the stairs ink with a light uphill chevron (two for an escalator). Flights are stored low end first so the chevron points uphill. When the direction isn't known (the way's rise is inferred, `inf`, or its ends are level) the ribbon gets two neutral treads instead of an arrow: we don't show a direction the data doesn't give (hard rule 4 in spirit). Lifts get no mark.
  - **Parallel flights merge** (`mergeParallel`): same kind, middles within 8 m, within 20°, lengths within 60 %. The one nearest the group's centre stays, drawn wider, and keeps every way id.
  - **Where they show.** Never at venue zoom. Without a walk, only zoomed in (`Z.stairs`, 1 m/px). With a walk, only the walk's own flights; every other stair, escalator and lift is hidden in 3D.
  - **The walk numbers its level changes** (`WalkRoute.flights`): stairs (consecutive steps ways count once), escalators and lifts, 1, 2, 3… in walking order, each with `dir` up/down or null. The same chip appears on the map (where you step on), in the card text ("stairs 1↑ 2↓ · escalator 3↑") and in the strip. The stairs/escalator/lift counts come from the same list, so they always agree.
  - **Side-elevation strip** in the walk card (`walkProfile`): distance against height, inferred rises dashed, level changes amber. It follows the No stairs toggle.
- **Consequences:**
  - A framed walk shows 0–2 flights instead of 44; zoomed in with no walk the stairs are still there, quietly.
  - Today most walk flights show the neutral glyph, because their rise is inferred (D20: OSM rarely tags it). Better OSM tags turn them into arrows with no code change.
  - The walk card is about 60 px taller (the strip). The control stack lifts with it as before.
  - No new dependency. Plain SVG and HTML (ResizeObserver for the strip's width), safe on iOS 15. Nothing re-renders on pan. The access file format is unchanged.

## D24: Lists travel as plain text; JSON stays as the full backup (accepted, 2026-12-20; extends D16)
- **Context:** the owner found exporting and importing a list "hard for normal people": a `targets/1` JSON file or a wall of JSON in the chat means nothing to a reader, and phones make file sharing awkward (Messenger, Android's share list without JSON). D16 already showed that a readable line in the chat works for spots.
- **Decision:**
  - A list is plain text, one item per line: `must 東ア01ab 毛玉牛乳 / 玉之けだま`, under a `C109 Day 3 - Duong's list (12)` header (DATA_FORMAT §7). Words, space codes and names only: no icons, no emoji, no ★ ☆ ✓ → •. Words follow the app's priority labels (must/want/maybe) and ticks (got/soldout/skipped); `browse` marks items outside My list in the "everything" scope.
  - **Share list as text** (List ⋯ menu, More → Data): a read-only box with Copy; phones also get Share… (text only), computers get Save as .txt instead, as in D16. Scope: My list (default) or everything for the day.
  - **Add from text** (same two places; More → Data also hands over pasted or opened text that isn't JSON/CSV): paste or open a `.txt`, read line by line leniently, match by space code then by name, put matches in My list with the line's word, and add unknown lines as plain hand-added items with no invented fields (hard rule 4). It applies straight away with Undo, says what happened in plain words and lists the lines it didn't understand. A phone without candidates loads them first so the lines match.
  - The JSON export and import stay, as **Full backup** under an "Advanced" disclosure in More → Data with CSV and layout files: whole-phone backups keep notes, links and everything else.
- **Consequences:**
  - Anyone can read a shared list in the chat, fix a line by hand, or type one. A round trip gives the same My list (picks, to-do priorities, ticks); a test runs it over every seed item.
  - The text carries less than JSON: no notes, links, times or tags, and a ticked item's priority is not written. Hand-added circles arrive with only code, name and author.
  - Matching relies on both phones having the same candidates; a line whose code and name changed in a newer seed becomes a new item.

## D25: Avatar URLs for the seed are baked at build time (accepted, 2026-12-22; amends D12/D21)
- **Context:** a phone found each picture by asking a free profile proxy (fxtwitter), one handle per second, with long backoff after failures (D21). "Avatars for offline" therefore took 10+ minutes for a few hundred circles. On 2026-12-22 fxtwitter answered "not found" for every account, so new avatars, including 288 new circles, didn't load at all. vxtwitter answers scripts but refuses browser requests (403/500 with an Origin header), so it can't back fxtwitter up on the phone. Avatars are a one-off convenience for this event, so a picture going stale after the bake doesn't matter.
- **Decision:**
  - `tools/research/bake_avatars.py` looks up every seed handle from a script, rotating between fxtwitter (v1, v2) and vxtwitter (whichever answered last goes first, a short timeout, a second pass for failures). It writes `data/events/<id>/<id>.avatars.json`: lower-case handle → the 200x200 `pbs.twimg.com/profile_images/...` URL. Handles without a real picture are left out (monogram).
  - The app loads it lazily (a precached chunk). A picture already stored on the phone wins; otherwise the baked URL is used and that handle is never looked up (`withBaked`). Phone lookups stay for hand-added circles and handles the bake had no picture for.
  - "Avatars for offline" downloads six pictures at once and only looks up handles with no URL (still one at a time). Pictures already in the cache aren't downloaded again.
- **Consequences:**
  - No proxy is needed on the phone for seed circles, so the offline download is bounded by image downloads (seconds), and it works while fxtwitter is down.
  - A circle that changes its picture after the bake shows the monogram until the next bake (the old URL stops working). Accepted: one-time use.
  - Public profile-picture URLs of public accounts are committed (fine under D4). Re-run the bake whenever the seed gains handles.

## D26: Block ス is East 2, placed under the partition (accepted, 2026-12-23)
- **Context:** the official genre page writes the East 1 range as イ〜ス, and the C109 map draws ス under the E1/E2 partition housing, on its E1 side. But every C109 placement notice we found prints ス as East 2: 「木曜日 東地区 “ス”ブロック－NN (東２ホール)」 for ス01–ス42 (about a dozen circles, among them KAMINENDO.CORP, ぽりうれたん and スタジオ☆ひまわり), and 15+ circles write 東2 for ス in their display names. Circles and helpers follow the notice, and so will hall signs.
- **Decision:** `event.json` lists ス in E2 (E1 = イ〜シ, E2 = ス〜ハ). In the layout, ス keeps its drawn shape but is shifted whole along the hall's short axis by about 4 m, so that every space is inside the E2 polygon. The East extractor does the same for any block drawn just outside its hall's frame (ハ under the E2/E3 partition, ス under E1/E2): it shifts the block whole instead of clamping each cell to the edge, so the block's two columns stay apart.
- **Consequences:** the List and directions say East 2 for ス, matching the circles' own words. Pins for ス sit about 4 m west of where the map draws them, on the E2 side of the partition, which is open on the day. ハ is still clamped in the bundled layout until the extractor is next run with the PDFs (its two columns share one line, as before).

## D27: The group's must list ships in the C109 seed (accepted, 2026-12-23; amends D10 for C109)
- **Context:** D10 keeps seed items as browse-only candidates so everyone picks their own. For C109 the group follows one shared must list (352 items: circles, the NIKKE and HoYoverse booths), and restoring it after a phone's data is deleted meant pasting a 352-line text again. The owner chose to ship it as the default, knowing the seed is public.
- **Decision:** `GROUP_MUST` in `tools/research/gen_c109_day3_seed.py` lists those ids; they start picked with priority Must. Every other candidate still starts in Browse.
- **Consequences:** Load researched candidates puts the 352 straight into My list as Must on any phone, including after Delete everything. A phone that already has the candidates keeps its own picks when it loads them again (the merge keeps local picks, §5), so such a phone gets the list from Delete everything then Load, or from the text list. A later event goes back to D10 unless its seed gets its own list.

## D28: Paste an X link to add someone (accepted, 2026-12-23; extends D10, D12, D21)
- **Context:** people find new circles on X, but the Add form only took a space code and a name, with nowhere to put a link (so no picture either). fxtwitter's profile lookup worked at 11:50 on 2026-12-23 and answered "User not found" for every account ten minutes later, while its post lookup kept working. vxtwitter shows browsers a Cloudflare challenge.
- **Decision:**
  - The add and edit forms start with an **X link** field: a profile link, a post link or an @handle. `data/xLink.ts` looks it up through fxtwitter (only when the user enters or asks for it) and suggests a name, picture and space.
  - The space is read from the pasted post, then the X name, then the bio. It must include the area (東/西/南) or a booth number. Text about another event (`C108`, コミティア) or a day outside this event is ignored.
  - Found values fill empty fields only, and the form says where the space came from and to check it. Typed values are never overwritten; they get a Use button.
  - A failed lookup is never reported as a missing account (only a suspension is final). The form suggests pasting one of their posts instead. The link always saves, and Edit has "Look up their name and space" for later.
  - An account already in the list is offered instead of a duplicate. A link to someone else's post doesn't count as that item's account.
- **Consequences:** the lookup needs a connection and a free service that has outages, so it is a convenience for the days before the event. No format change: the account and post go into `links`. The handle or post id is sent to fxtwitter, as avatars already do.

## D29: Circles the group added by hand ship in the seed as Want (accepted, 2026-12-23; extends D27)
- **Context:** the owner sent their full Day 3 list (557 lines) so that everyone gets the same one. It matched the seed (same 352 Must, same seats) plus 8 circles added by hand as Want.
- **Decision:** those 8 are `GROUP_ADDED` in `tools/research/gen_c109_day3_seed.py` and start picked as Want. A seat seen on the circle's own X profile is `confirmed`. A seat known only from the group's list is `unverified`, and its note says to check it.
- **Consequences:** the merge matches on id, and hand-added items have their own ids, so a phone where these were added by hand shows them twice until the hand-added copies are deleted. Phones that already have the candidates get the 8 as Want and keep their other picks (D27).

## D30: The map prints coloured rows, one floor at a time, and draws no stairs (accepted, 2026-12-30; amends D19, D20, D23)
- **Context:** the owner wanted the 3D map to look better, after seeing 即売会 3D マップ: colour is nice, tables needn't be raised, and "the stairs and stuff" were still convoluted. A design pass and a separate UX review of 18 screenshots agreed on the causes: tan rows on tinted floors, a see-through 4F plate across West's 1F, three or four parallel lines per wall, and stairs as dark stubs joined to nothing.
- **Decision:**
  - **Rows have colour**, in 2D and 3D: six inks by letter family (`rowInk.ts`), and the letter signs use the same ink. Not by genre: the data has genres per hall only, so a whole hall would be one colour, and finer genre data would be invented (hard rule 4).
  - **Hall floors are paper**; the zone ink is only the edge. Closed halls get neutral walls.
  - **One floor at a time.** On 1F, 4F isn't drawn (a small tag says it's there). On 4F, 1F is a trace.
  - **No hall roofs.** The trays with their rows show at every zoom, replacing D20's closed buildings.
  - **No stairs, escalators, lifts or raised decks** on the 3D model. Walkways are flat bands in their own tone. The station walk keeps D23's amber legs, numbered chips and strip, which is where stairs matter.
  - **Markers stay small dots** until about 0.36 m/px, so a full list doesn't bury the rows.
- **Consequences:**
  - The flat map changes too (D19 promised it was pixel-identical at tilt 0).
  - Without a walk, the map no longer shows where stairs are.
  - The model is volumes only, so the merging and marking of flights (D23) is gone from `model3d.ts`; the access file still has them for the walk.
  - Two families in one hall share an ink only in East 3 (the ア wall and マ). Colour is an aid; the letter is the identifier, also for colour-blind readers.

## D31: Deliberate adds with a required location, and a Select mode instead of tick boxes (accepted, 2026-12-30; amends D28)
- **Context:** the owner, using the app on a phone: Enter after pasting an X link added the circle unseen and with no place; Japanese codes are hard to type; and tick boxes beside every My list row invited stray marks.
- **Decision:**
  - Enter never saves in the add and edit forms; only the button does.
  - Adding needs a location that resolves to a hall. It's chosen with Day / Zone / Row selects and a number (`data/wherePick.ts`), which write the same `where` text as before, so the data format doesn't change. Existing items without a location stay editable.
  - My list rows have no tick box. A pinned **Select** button works like iPhone's: circles, tap or drag, then Got it or To do, with one Undo.
- **Consequences:** D28's "the link always saves" no longer holds: a link alone isn't enough to add. Marking one circle as got from the list takes three taps instead of one; the map card and the circle's own sheet still do it in one.
