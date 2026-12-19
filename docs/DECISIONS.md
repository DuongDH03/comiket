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

## D3: Static hosting on Cloudflare Pages (proposed, 2026-12-19)
- **Context:**
  - The PWA needs HTTPS for the service worker and geolocation.
  - The PC can't serve the app at the event.
  - GitHub Pages' free tier needs a public repo, and this repo contains personal research data.
- **Decision:** Deploy `web/dist` to Cloudflare Pages from a private GitHub repo, or with direct upload through `wrangler`. LAN https dev with basic-ssl is for testing only.
- **Consequences:**
  - Free and fast.
  - The owner must create a Cloudflare account. Any static host with HTTPS works as a fallback.

## D4: Wishlist and traced layouts are imported on-device, never bundled (accepted, 2026-12-19)
- **Context:**
  - The deployed URL is public.
  - Wishlists are personal and include adult circles.
  - Traced block layouts derive from Comiket's catalogue map PDFs, whose terms allow only private use.
  - Big Sight's own floor maps likewise forbid reuse beyond private use.
- **Decision:** The app bundles only:
  - venue geometry from OpenStreetMap (ODbL, with attribution);
  - event facts: dates, hours, which genre sits in which hall, and block→hall ranges.

  `targets` and `layout` files are imported per phone (file picker or share sheet) and kept in IndexedDB.
- **Consequences:**
  - Each member does a one-time import.
  - Export and import must be painless, ideally a single file.
  - Alternative if this gets annoying: put the site behind Cloudflare Access (free for ≤50 users) and bundle everything. Not chosen yet, because it adds a login step that could fail on a dead network.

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

## D8: Group tracking transport is TBD (proposed, decide before P4)
- **Options:**
  - **(a) Small relay server with a WebSocket room per join code.**
    - Language is open: Rust/Axum here would be a legitimate use of Rust.
    - Hosting: a cheap VPS or Fly.io.
  - **(b) Managed realtime:** Cloudflare Durable Objects/PartyKit, Supabase Realtime or Firebase.
  - **(c) No server:** "share my status" produces a short text or URL to paste in the group's LINE chat, and the app parses everyone's pastes.
- **Constraints that apply to all three:**
  - iOS PWAs report location only while open.
  - Mobile data at the venue is congested, so messages must be tiny, queued and retried.
  - Manual check-ins are worth more than GPS (D7).
