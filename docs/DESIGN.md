# Design: direction, system and screens (v3 "Riso Catalogue" identity, 2026-12-20)

The v1 UI was built screen by screen by different agents, with no shared visual
direction. The owner's verdict was "hard to use, ugly, no taste", and on an
iPhone they couldn't find how to import. This document is the contract for the
redesign. **Every screen follows it, and deviations need a reason written here.**
v3 (2026-12-20) adds the identity layer in §3 (concept, type, colour, motion),
because v2 was "clean but no life".

## 1. What the app is for (design for this moment)
You're standing in a packed hall on 12/31, holding the phone in one hand, with
bad signal, maybe in bright light or a dim corner. You need four answers within
seconds:
1. **Where is my next circle?**
2. **Where am I?**
3. **What's left?**
4. **I got it: tick.**

Planning at home (browsing and picking) is second. Settings and data are third.

**Principles**
- **One glance, one thumb.** Primary actions sit in the bottom 40% of the screen. Labels must be readable at arm's length (at least 15 px for body text).
- **Quiet chrome, loud content.** Warm paper surfaces with one interactive ink (pink) and one information ink (blue). Colour carries meaning: priority, status, place, your position. Character comes from type, stamps and print details (§3.1), not from decorating rows.
- **Never a dead end.** Every empty state has the next action as a big button. The app can't be used wrong on first launch.
- **Honest precision.** Approximate things look approximate (dashed, "~"); exact things look exact.

## 2. Information architecture
Three tabs, not four:

| Tab | What | Notes |
|---|---|---|
| **Map** | The venue, your circles, you | Default tab once data exists |
| **List** | My list ↔ Browse, search, filters, quick add | Default tab on first run (shows onboarding) |
| **More** | Data (load candidates, share/add lists as text, Advanced: backup and files), day, install checklist, about, reset | Import/Settings merged; no separate Import tab |

**First run (no targets).** Map and List both show the **onboarding card**:
- the event and day ("C109 · 3日目 · Thu 12/31");
- a primary button, **Load researched candidates** (557 for C109 Day 3) (one tap: load, apply, then switch to Browse);
- a secondary button, **Import a list file / paste**, which opens the import sheet;
- a tertiary link, "Start empty: add circles by space code".

**What's new: a dot on More.** A pink dot on the More tab means something is waiting there:
- an **app update** (the top banner's Later only hides the banner; More then opens with an "App update ready" row and a primary Reload);
- **newer researched candidates** than the phone has (same merge as Update): the candidates row gets a pink dot, "3 new · 1 updated in this version · tap Update", and its Update button turns primary. Applying the update clears the dot.

**Help: the guide is never more than one tap away.**
- At launch, until "Don't show this again".
- A **"?"** on each screen opens the guide at that screen's page: List title row (Plan), the map's control stack (On the day), the Add a circle sheet (space codes), the Friends sheet (sharing, with "How to pin a friend" opening the friends page). The guide's dots and Back reach every other page, and the top button says Close (not Skip).
- More → "Guide" pill in the header and "Take the tour" on the first-run card open it from page 1.
- A new screen with something to learn gets its own "?" and guide page (or points at an existing one) via `GUIDE_PAGE`.

**Import is reachable in three ways:**
- the onboarding card ("Add a list (text or file)" → More → Data);
- List → top-right "⋯" menu → **Share list as text**, **Add from text**, and **Backup and files** (→ More);
- More → Data.

**Lists travel as plain text (D24).** More → Data has, under the candidates:
- **Share and add lists**: "Share list as text" and "Add from text" rows (the same sheets as the List ⋯ menu), with a footnote showing a sample line.
- **Advanced** (a closed disclosure, pink chevron): Choose file (.json, .csv or .txt), Paste a backup (JSON/CSV), and **Full backup** (the JSON export sheet). List text pasted or opened there goes to Add from text.

The sheets:
- **Share list as text:** a segmented My list · N / All of Day 3 · N, an optional "Your name" field (the `myName` setting, shared with Friends), the text in a read-only box (16 px, wraps, scrolls), one line of help. Footer: **Copy** (primary) plus **Share…** on phones with `navigator.share`, or **Save as .txt** on computers (D16 rule). Empty list: a paper note saying what to do instead of a blank box.
- **Add from text:** a textarea, **Paste** and **Open a .txt file** (or Clear), one line on how matching works; the primary is **Add to My list**. The result replaces the form: a done stamp, the plain-words summary ("Added 10 to My list, 2 new circles, 1 line not understood"), a "Not understood" list with how to fix it, a pointer to Friends for spot lines, and **Undo** / **Open My list**.

## 3. Identity and visual system
Tokens live in `web/src/index.css` (`:root`). Components may only use tokens,
never raw hex values. The design is **light first** and tuned for dark mode, and
it follows the system setting.

### 3.1 Identity: "Riso Catalogue"
The v2 pass was clean but neutral ("I feel no life"). v3 gives the app one
voice: **a circle catalogue printed on a risograph.** Newsprint paper, sumi-ink
type, and two spot inks, pink and blue, printed slightly out of register. It
should feel like something made by and for doujin people, and still read in
one glance in a crowded hall.

References:
- **The Comiket circle catalogue:** the cut-box grid, space codes set big and bold, section heads per hall.
- **Risograph zines and doujinshi** (the Tokyo Art Book Fair look): two flat inks, misregistration, paper that is never pure white.
- **Event wayfinding and hanko stamps:** big hall numbers on coloured plates, and a stamp that lands when something is done.

**Do**
- Keep pink (`--accent`) for the one thing to tap on a screen, plus ☆. Keep blue (`--accent-2`) for information: space codes, places, the offset shadow.
- Print space codes in the display face, in blue, with tabular numerals.
- Head every hall section with its **hall stamp** (東1 on the zone ink).
- Give a primary button its printed bottom edge, and make it press down.
- Use the hard offset shadow (`--shadow-print`) on one hero per screen at most: the onboarding card, the import tiles' icons, the illustrations.
- Keep list rows calm. The content is the loud part (avatar, name, code).

**Don't**
- No gradients, glows or blurred coloured shadows. Soft shadows are only for things that float (sheets, toasts, map controls).
- Never use more than two inks plus ink-black in one component.
- Don't rotate anything you need to read quickly. Stamps tilt by 2.5° at most, and are never buttons.
- Dashed outlines keep their meaning: **approximate** (§1). Don't use them as decoration.
- Don't set Japanese in the Latin display face, or bundle a Japanese web font.

### 3.2 Type
Two families, paired on purpose:

| Role | Family | Size / line | Weight | Notes |
|---|---|---|---|---|
| Large title (List, wordmark) | Display | 34 / 38 | 800 | tracking −0.035em |
| Title (sheet title, empty state, onboarding) | Display | 22 / 27 (26 / 30 onboarding) | 800 | tracking −0.02em |
| Code XL (sheet "where", Quick Add preview) | Display | 34 / 38, 28 / 32 | 800 | tabular, `--accent-2` |
| Headline (row names) | System | 17 / 22 | 600 | names are mostly Japanese |
| Code (row) | Display | 15 / 20 | 700 | tabular, `--accent-2` |
| Body | System | 15 / 21 | 400 | |
| Button, chip, segmented, tab label | Display | 16 / 14 / 15 / 12 | 700 | |
| Label (section captions, hall header) | Display | 12–13 / 16 | 700 | uppercase, +0.08 to 0.1em |
| Footnote | System | 13 / 18 | 400–500 | |

- **Display** is `--font-display`: **Bricolage Grotesque** (SIL OFL 1.1, by Mathieu Triay), bundled as two static latin woff2 instances in `web/src/assets/fonts/`: 800 at optical size 36 (21.7 KB) and 700 at optical size 14 (21.9 KB), about 44 KB in all. Both come from fonts.gstatic.com and have tabular figures. They're declared with `@font-face`, `font-display: swap` and a latin `unicode-range`, and the service worker precaches them (`woff2` is in the Workbox glob). The licence is in `assets/fonts/OFL.txt`.
- **Japanese** falls through to the system gothic (Hiragino Sans on iOS, Noto Sans JP on Android) **at the same weight**, so 800 display pairs with Hiragino W7/W8 and 700 with W6. Both are geometric-leaning gothics with open counters, which is why the pairing holds.
- **Body** stays the system UI face for legibility at 15 px.
- No text is under 12 px. Space codes always use `tabular-nums`, so lists of codes line up. Block letters keep their case (東A ≠ 東a), so code text must never use small caps or an uppercase transform.

### 3.3 Colour
Warm paper neutrals (never grey), one hero ink, one information ink.
Priorities are **warm** and places are **cool**, so they never read as each other.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #F3EDE2 | #15120F | Newsprint / night paper |
| `--surface` | #FFFBF4 | #1F1B17 | Cards, sheets, bars |
| `--surface-2` | #ECE4D6 | #2A251F | Inputs, secondary buttons, segmented track |
| `--surface-3` | #E1D7C6 | #363029 | Pressed |
| `--ink` | #1D1813 | #F6EFE3 | Text (sumi) |
| `--ink-2` | #5C5247 | #BFB4A4 | Secondary text (≥ 6:1) |
| `--ink-3` | #857A6C | #8E8374 | Placeholders, idle icons |
| `--hairline` / `--hairline-strong` | #E3D9C8 / #CFC2AD | #322C25 / #4A4238 | Separators / card and chip borders |
| `--accent` (riso pink) | #C41C62 | #FF5C9E | The interactive ink: primary buttons, links, ☆, active tab, selected count. AA as text on paper (4.9:1) |
| `--accent-deep` | #8A0F43 | #A8285E | The printed bottom edge of primary buttons |
| `--on-accent` | #FFFBF4 | #1A0B12 | Text on pink (5.7:1 / 6.6:1) |
| `--accent-2` (riso blue) | #2F47C4 | #8C9DFF | Space codes, `--shadow-print`, "likely" confidence |
| `--must` / `--must-text` | #E03A2A / #C42A1C | #FF6A55 / #FF7A66 | Priority 1 (vermilion), destructive text |
| `--want` / `--want-text` | #E9A400 / #875A00 | #FFC233 | Priority 2 |
| `--maybe` | #B3A794 | #6F665A | Priority 3 |
| `--done` / `--done-text` | #1F8F55 / #146B42 | #3CCB7F | Got it |
| `--warn` | #B86E00 | #FFB224 | Timed badges, warnings |
| `--me` | = `--accent` | = `--accent` | My manual position (you are the brand colour) |
| `--gps` | #1677E8 | #47A3FF | GPS dot |

**Zones** (orientation: which building am I in). These show as hall stamps in
the list, the sheet and Quick Add, and as the map's hall tints. Text on a zone
fill uses `--on-zone` (paper in light, night paper in dark, ≥ 5.3:1).

| Token | Light | Dark |
|---|---|---|
| `--zone-east` | #2F5BD3 | #7F9BFF |
| `--zone-west` | #0B7570 | #3CC7BE |
| `--zone-south` | #7A45C8 | #B98CFF |
| `--zone-*-soft` | 12% of the zone over `--map-hall` | 16% |

**Avatar monograms** (`--av-0`…`--av-5`): #C41C62 pink, #3A52CC blue, #0E7F8C
teal, #B9531F rust, #7B45C9 violet, #2E8541 green. They're printed like a stamp
(the ink on a 15% tint of itself, 30% in dark), so the **priority ring** around
the avatar stays the loudest colour in a row.

**Rows of tables** (D30). Six inks by the letter family of the block, so the colour
changes every few blocks and helps find a letter. They are **not genres** (the data
only knows genres per hall): never label them so. No red, amber, tan or pink here;
those are the markers. The table is in `views/map/rowInk.ts`.

| Token | Blocks | Light | Dark |
|---|---|---|---|
| `--map-row-1` | ア, マ rows; A–D | #73BDEB | #32709D |
| `--map-row-2` | カ, ヤ rows; E–H | #A9CF5E | #557324 |
| `--map-row-3` | サ, ラ rows; I–L | #CDA6EA | #8556AB |
| `--map-row-4` | タ row; M–P | #4DBFB0 | #1B7A6D |
| `--map-row-5` | ナ row; Q–T | #7F92E3 | #5464BF |
| `--map-row-6` | ハ row; U–X | #82CB83 | #33793F |
| `--map-booth` | corporate booths | #B79AE0 | #7A59B0 |

On the map the zone colour is the hall's **edge** (outline or wall), never its floor.

**Map palette:** the `--map-*` tokens are owned by the map pass (see §5 and
`index.css`). They should sit on the same warm paper as `--bg`.

### 3.4 Shape, depth, spacing
- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32. The screen gutter is 16.
- **Radius:** `--r-card` 14 (cards, grouped lists, row blocks), `--r-ctl` 12 (buttons, inputs, segmented, tiles), `--r-sheet` 22 (sheet top), `--r-tag` 6 (badges, stamps, hall stamps, precision tags, 4F). Chips and counters are pills (999).
- **Borders:** grouped cards, list blocks and chips use a 1–1.5 px `--hairline-strong` border; separators inside them are `--hairline`. Hero "cut box" frames use `--frame` (2 px ink in light, `--hairline-strong` in dark).
- **Elevation:** `--shadow-float` (warm, soft) only for floating things: sheets, toasts, map controls. `--shadow-print` (a 5 px hard offset in blue) for one hero per screen. Primary buttons get `0 3px 0 --accent-deep`.
- **Icons:** 24×24 inline SVG, stroke 2 (2.2–2.6 for 12–18 px glyphs inside controls), round caps and joins, `currentColor`.
- **Tap targets** are at least 44×44. Rows are at least 66 high. Primary buttons are 50 high.

### 3.5 Motion
- **Base:** 150–250 ms with `--ease-out` for sheets, toasts, presses and carets.
- **Two celebrations, and only two, use `--ease-stamp`, a small overshoot:**
  - **☆ pick:** the star squashes and pops (`star-pop`, 0.5 s) with a dotted pink burst ring (`burst`). It only plays when you pick, not when a row mounts.
  - **Got it:** a hanko **stamp** lands, big and tilted, then pressed flat, and the tick draws itself (`stamp` + `draw`). It plays in the toast, the sheet's status block and the import "done" mark.
- **Press states:** primary buttons drop 2 px onto their edge; other buttons sink 1 px and darken; chips and tiles scale to 0.95–0.97; the tab icon scales to 0.88.
- **Empty-state art** fades up, its colour plate slides into register, and the star pops.
- `prefers-reduced-motion` cuts every animation and transition to about 0 ms (a global rule in `index.css`).

## 4. Components
- **Buttons.**
  - *Primary:* pink fill, paper text, display 700 16 px, 50 high, with a printed bottom edge that presses down.
  - *Secondary:* `--surface-2` fill, ink text.
  - *Plain:* pink text only.
  - *Destructive:* `--must-text` text, or a `--must-text` fill for the final confirm.
  - No outlined buttons, which look unfinished.
- **Segmented control:** a `--surface-2` track and a paper thumb with `--shadow-thumb`, 38 high. Counts are small pills; the selected one is pink.
- **Chips (filters):** 34 high with an invisible 44 px hit area and a 1.5 px `--hairline-strong` border. Selected is an ink "stamp": ink fill with paper text.
- **List row:**
  - [avatar 34 px with a priority ring: Must red 2.5 px, Want yellow 1.5 px, Maybe a hairline] · **Name** (headline), with the code in blue display type under it · [trailing action].
  - The trailing action is ☆ in Browse. My list has none until **Select** is tapped, then a select circle (§5.3, D31). Dragging up or down either column sets many rows at once.
  - Done rows: the name is struck through in ink-2, the code goes ink-2, and the avatar is greyscale at 45%.
  - Rows show at most 2 small badges (`wall`, `timed`), square-ish tags with a hairline border; other tags only appear in detail.
- **Section header (list):** sticky and 44 high, pinned right under the search and filter chips (§5.3). It has the **hall stamp** (東1 on its zone ink), `EAST 1` as a label, a `4F` outline tag when relevant, and the count right-aligned in display 800.
- **Captions (sheet and More sections):** label type followed by a hairline rule that runs to the edge, like a printed section line. Sheet sections have no separators of their own.
- **Sheet:** a handle, a title row (display 22 px title + ✕), sections with captions, and pinned actions at the bottom. It opens at about 60% with internal scroll; a swipe down closes it.
  - **Item sheet header:** a 56 px avatar with the priority ring, then the name, the alt name or author, and **"On X: …"** (the circle's current X display name, which often carries their space; hidden when it matches the name).
  - **Where ticket:** a paper card with the zone ink down its left edge and the code in big blue display type, then hall stamp · "East 1" · 4F · precision tag. It's dashed when approximate.
- **Peek card (map):** tapping a marker shows a compact card floating above the tab bar instead of a full sheet. It has name, code, hall and priority dot, plus [✓ Got it] [Details]. "Details" opens the full sheet.
- **Toasts:** an ink pill above the tab bar. A done toast leads with the green stamp, and Undo/View sit behind a hairline divider.
- **Empty states:** a riso illustration, then a one-line display title, a one-line explanation and a primary button. The illustration is inline SVG: an ink line drawing over a paper fill, with its blue or pink plate offset 5×4 px and one pink detail. The set:
  - catalogue: no data;
  - tote + star: My list is empty;
  - magnifier: no matches;
  - calendar: nothing this day;
  - tote + tick: everything picked.
- **Brand:**
  - `LogoMark` (a pink pin over its blue plate, out of register, with a paper star) and `Wordmark` ("Ariake" in display 800 with a spaced "PLANNER" label) live in `ui/Brand.tsx`.
  - The wordmark heads onboarding (large) and More (medium, with an ink stamp for the event and day).
  - The app icon and favicon (`tools/icons/make_icons.py`) are the same mark on newsprint, plus a katakana ア (for Ariake) in the upper right, printed the same way: pink strokes over a slightly offset blue plate. The pin is shrunk a little and set down-left to make room. The in-app `LogoMark` stays the plain pin. The 512 maskable icon keeps all ink inside Android's 80% safe circle; check this whenever the mark changes.
- **Stamp:** a 2 px outlined label, rotated −2.5°, for the event and day. It's never tappable.
- **More → Data → "Avatars for offline":**
  - It calls `prefetchAvatars`, with a progress line and bar ("Saving 12 of 45…").
  - It says it needs a connection, so do it at home.
  - It's disabled when no item has an X link.

## 5. Map
- **Light by default.** Halls are white on a warm grey ground, buildings are pale, corridors are slightly darker. The look is quiet and paper-like, closer to Apple Maps indoor than a game minimap.
- **Halls** have a hairline stroke and a large ink label (`東1`). Use is shown by fill tint plus a small caption: Corporate (tinted lavender), Cosplay (mint), Closed (hatched, label "Closed").
- **Islands** (rows of tables) are flat filled bars, coloured by letter family (§3.3, D30). When zoomed in, each block's letter is a small sign in the same colour. Wall-block letters sit along the walls.
- **Markers.**
  - Small dots until you're among the rows (`Z.dots`), so the colours show between them; then:
  - A 16 px circle in the priority colour, with a 2.5 px white ring and a soft shadow. Done markers are a smaller grey circle with ✓.
  - A selected marker grows to 22 px and shows a **callout label**: name plus code.
  - **Name labels** appear next to markers once zoomed in past a threshold, with collision-avoiding truncation (skip a label if it would overlap a neighbour).
- **Hall-level items** (no exact spot) get a count pill on the hall: dark ink pill with white number and a priority dot when any must is inside. The pill is dashed when approximate.
- **Floating controls** are one vertical stack on the right, above the tab bar, on a white surface with a shadow:
  - floor segmented (4F over 1F), with a small count dot when targets are on the other floor;
  - locate;
  - fit.

  Each control is 44 px.
- **Top status pill** is small and left-aligned, inside the safe area. It's one line: "📍 Probably 東2 · ±30 m", "You: コ-60 · 3 min", or "Location off" (tap to enable). There are no paragraphs on the map; hints go in a one-time toast.
- **"My list / All"** becomes a small segmented control in the top bar, right of the status pill. It's shared with List.

### 5.1 Map: as built (2026-12-20)
- **Basemap.** OSM surroundings (D13): water, roads by class, the Yurikamome line in riso blue, and stations (U11 東京ビッグサイト, U12 有明, R03 国際展示場) with landmarks. Warm paper palette from the marked `map-tokens` block in index.css.
- **Zoom tiers:**
  - **Opening view / far:** the venue plus U11 and R03. Zone stamps (東 EAST / 西 WEST / 南 SOUTH) with one count pill per zone (threshold `Z.zones` in `views/map/constants.ts`).
  - **One step in:** per-hall stamps (東1 on its zone ink; dashed plate when approximate; paper plate when closed) with count pills. Pills go through a placement pass and never overlap names, stamps, edges or controls.
  - **Inside a hall:**
    - the zone chip under the status pill ("[東1] East Hall 1 · 1F"); tap it to fit;
    - ringed markers in the priority colour, with collision-free name labels;
    - avatar markers (X photo inside the priority ring) when zoomed far in;
    - block letters, with one wall letter per side.
- **Peek card.** A tap selects the closest marker. The card shows the avatar, name, code (display font, `--accent-2`) · hall · priority, and the next time slot, with **✓ Got it** (accent, printed edge; white on `--done` fails AA) and **Details**. The map pans so the selected marker stays visible.
- **Time slots** (list row, peek card, detail sheet) are judged against the item's event day: before that day nothing is past, the first slot shows, and there is no "Next" badge; on the day the clock in Japan decides; after it, all are past (`clockForDay` in `ui/format.ts`).
- **Markers.**
  - **Your position:** a pink teardrop (`--me`), never round, so it can't be confused with a selected marker. GPS is blue. The "You:" pill has no inline ✕: clear it from the long-press sheet; it expires after 10 minutes.
- **Controls.**
  - **Floor stack:** 4F over 1F, then locate and fit. The other floor's count is a badge in the button's corner. Switching floor while zoomed into a part with none of that floor's halls (East has no 4F) brings the floor's halls into view. In My list, a floor whose items are all outside My list says so under the top bar ("Nothing from My list on 4F" + Show all), never a blank floor.
  - **Attribution:** top-left under the top bar (12 px, 44 px hit area), always visible, for ODbL.
  - **3D / 2D** (under the floors): tilts the map to 50° (D19); a two-finger drag up or down tilts it by hand (0–55°, snaps flat under 8°). A one-time toast teaches the gesture.
  - **From the station** (train glyph, under 3D/2D; D20): opens a sheet with the two stations (東京ビッグサイト駅 / 国際展示場駅) as a segmented control and one row per hall building ("East halls · ~10 min · no stairs"), the building with most of today's picks first ("Most of your list"). Tapping a station's icon on the map opens the same sheet on that station. A row draws the walk, switches to 1F and frames it tilted.
- **Tilted map (D19, D30).** An axonometric floor guide, not a scale model, showing **one floor at a time**. On 1F, halls are open-topped trays: a paper floor, coloured rows and low walls in the zone ink (neutral for closed halls), at every zoom. Nothing of 4F is drawn except a small paper "4F" tag at the corner of the buildings that have one; tapping it goes there. On 4F, the plates are solid with a printed edge on a faint riser, and 1F is only a trace underneath. The South building stands in for S3/S4 (their name stamp is dashed). Labels, pills and markers stay upright and constant-size. The button shows the mode you are in: "2D" on the flat map, "3D" while tilted (tap to switch).
- **3D model (D20, D30).** Tilted, the buildings that aren't halls stand up as a massing model: paper-toned volumes, west faces lit, east faces in shade, soft hairline edges, from OSM heights. The Conference Tower's four inverted pyramids are stacked tier by tier (25–53 m) in sand metal over a cool glass core, on column legs. Real metres meet the D19 diagram at the 4F plate (15 m). **Stairs, escalators, lifts and raised decks are not drawn.** Walkways are flat bands in their own cool tone (`--map-deck`), so they don't read as roads. No hall roofs.
- **The walk from the station (D20, D23).** Ink dots on a paper band (the visit order is small blue dots), a station disc at the start and a door at the end. Where the walk changes level the band turns amber, and a numbered chip sits where you step on: **1↑ / 2↓** for a known direction, a two-tread glyph when it's unknown (the rise is inferred), ⇅ for a lift. Stairs chips are amber; escalator and lift chips (you ride them) are amber-ringed. The chips are drawn last, so a flight right at the station keeps its badge, and one that would overlap the previous chip steps down below it. Where the way is above the street, the walk's own stretch of deck shows under it. Its card sits where the peek card does (it lifts the control stack): "From 国際展示場駅 / East halls / ~11 min · stairs [1] [2↑]" with the same chips, a **No stairs** toggle when a stair-free way exists, and ✕. Under it an **elevation strip** (56 px, the card's width) shows the walk from the side: distance across, street to deck height up (dashed hairline at the deck), the profile in ink-2 (dashed where heights are inferred), level changes as amber legs, and the same chips in a row above, each with a tick down to its flight. The station and "<halls> entrance" label its ends. It follows the No stairs toggle. Tapping the card re-frames the walk.
- **Sheets** opened from the map are portalled to `<body>`, so the tab bar can never cover them.

### 5.2 List and shell: deviations after review (2026-12-20)
- **No floating + button.** A FAB over the list stole ☆/✓ taps on whichever row scrolled under it. "+" is a 46×44 pink button (with the primary's printed edge) at the end of the sticky search row, and the List ⋯ menu also has Add.
- **The title is "List".** The segmented control already says My list / Browse. The day is plain label text (`DAY 3 · THU 12/31`), not a pill or stamp that looks tappable.
- **Space codes are shown without the weekday** (`東コ-60b`), because the app filters by day. Parsing still accepts `木東コ-60b`.
- **Destructive text uses `--must-text`** (#C42A1C light) for AA. The dark segmented thumb uses `--seg-thumb`, so the selection reads as raised.
- **All buttons use the 12 px control radius (`--r-ctl`)**, with no pill-shaped buttons. Chips stay pills.
- **Quick Add detects an existing item at the same spot,** e.g. a researched candidate, and offers to ☆ it instead of creating a nameless duplicate. It does the same for an X account that's already listed.
- **The add and edit forms start with an X link field (D28):** the input plus Paste (Clear once filled), then a quiet card with the picture, X name and @handle, and one line saying where the space was found. Failures say what to do next. An X link pasted into the code box moves to this field.
- **Only the Add or Save button saves (D31).** Enter in a field closes the keyboard or moves on, never submits.
- **Location is required when adding, and needs no Japanese typing (D31).** Day, Zone and Row are native selects (the iPhone wheel), rows with romaji ("コ  ko"), from `event.json`; the number has the numeric keyboard, then a / b. A circle needs zone, row and number, a corporate booth its number, a cosplayer or other at least a hall. Typing or pasting a code stays as a second way. Items that came without a location can still be edited. **Kind** sits with the location because it decides what's required.
- **The status bar is `default`,** with light and dark `theme-color` (#F3EDE2 / #15120F). The manifest colours match `--bg`.
- **Avatars replace the priority dot in rows** (v3). The priority moved to the avatar's ring, so a row still shows priority at a glance without a separate dot.

### 5.3 List: drag the stars, pinned filters (2026-12-20)
- **Drag down the stars (owner's design).** In Browse, the press on a ☆ flips it at once (empty to starred, or starred to empty) and that sets the stroke: add or remove. Keep the finger down and drag up or down the star column; every row between the first star and the finger gets the same action, live. Dragging back restores the rows you leave to how they were before the stroke. A plain tap is a stroke of one row, so it works as before, with no hold delay.
  - **The same gesture selects rows in My list's Select mode** (below).
  - **Only the 60 px trailing column is a drag** (`touch-action: none`); a touch anywhere else on the row scrolls the list as usual.
  - **Auto-scroll:** holding the finger over the pinned hall header (or above it) scrolls up, and holding it in the bottom 48 px of the list scrolls down, faster the deeper you go. Rows passed while it scrolls count.
  - **Feedback:** each row updates as it's passed, new stars pop, and Android gives an 8 ms buzz per row (iOS has no web vibration).
  - **Commit and undo:** the store gets one update when the finger lifts. A stroke that changed 2 or more rows shows a toast in plain words ("Added 9 to My list", "Removed 4 from My list") with **Undo**, which restores all of them.
  - **Keyboard and screen readers:** a click with no press before it (Enter, Space, VoiceOver, TalkBack) toggles one row, as before.
  - **Discoverability:** the first time someone stars a second row by hand within 5 s, a one-time toast says "Tip: drag down the stars to add many at once." It never shows again once seen or once a stroke has been used.
- **Select mode in My list (D31, owner's design).** Rows have no tick box. **Select** sits at the right end of the pinned chip row, outside its scroll, and turns into **Cancel**. While selecting:
  - The chips give way to **Select all / Deselect all** and a live count. Each row shows an empty circle on the right; tapping anywhere on the row toggles it, and dragging down the circles sets many (same stroke, auto-scroll and drag-back as the stars).
  - Nothing is saved until an action in the bottom bar: **Got it** or **To do**. Each is off when it would change nothing. It's one store update, then select mode ends and a toast offers **Undo**, which restores each row's own earlier status.
  - Only rows on screen count. A selected row hidden by search or a filter is reported ("2 selected, 1 hidden") and never acted on. Switching to Browse or leaving the tab ends select mode.
  - Got it on one selected row also marks you there; on several it doesn't move you.
- **The filter chips are pinned.** The pinned stack is segment, search and the filter chip row; the hall headers ("East 1", …) stick right under it and never slide under or over it. The stack is 157 px.
- **Compact stack on short screens.** On a screen 740 px tall or less (iPhone SE, or any iPhone in Safari with its bars), once the list is scrolled past the title plus one fold, the My list / Browse segment folds away and the pinned stack is search plus chips (105 px). Scroll back to the top to switch views. Measured in WebKit: an SE (375×667) shows about 7 rows under the pinned stack and header, instead of about 6; an SE in Safari (375×548) shows about 5 instead of 4. The fold keeps the stack's place in the flow, so the list doesn't jump. A 390×844 installed iPhone 13 never folds.

## 6. Layout and viewport (iOS)
- **The app shell is `position: fixed; inset: 0` with `height: 100dvh`.** The tab bar is part of the flex column and always on screen. Never rely on `height: 100%` of html/body: in iOS Safari, the browser toolbar can hide the bottom of the page.
- **Safe areas:** top bars pad `env(safe-area-inset-top)`; the tab bar pads `env(safe-area-inset-bottom)`.
- **Inputs** are 16 px or larger, so iOS doesn't zoom.
- **No horizontal overflow** at 320 px width (iPhone SE).
- **Sheets and keyboard:** the sheet body scrolls, and inputs scroll into view on focus.

## 7. Review bar (what "done" means)
A screen passes review when, in WebKit at 390×844 and 375×667 and in both light and dark:
- every primary task works with one thumb;
- nothing overflows or truncates badly;
- every tap target is at least 44 px;
- body contrast meets WCAG AA (4.5:1);
- the onboarding import path works from a cold start;
- a reviewer cannot find a "this looks unfinished" spot.
