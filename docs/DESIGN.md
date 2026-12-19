# Design: direction, system and screens (v2, 2026-12-19)

The v1 UI was built screen by screen by different agents, with no shared visual
direction. The owner's verdict was "hard to use, ugly, no taste", and on an
iPhone they couldn't find how to import. This document is the contract for the
redesign. **Every screen follows it, and deviations need a reason written here.**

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
- **Quiet chrome, loud content.** Neutral surfaces with one accent colour. Colour carries meaning: priority, status, your position. Fewer borders, no decoration.
- **Never a dead end.** Every empty state has the next action as a big button. The app can't be used wrong on first launch.
- **Honest precision.** Approximate things look approximate (dashed, "~"); exact things look exact.

## 2. Information architecture
Three tabs, not four:

| Tab | What | Notes |
|---|---|---|
| **Map** | The venue, your circles, you | Default tab once data exists |
| **List** | My list ↔ Browse, search, filters, quick add | Default tab on first run (shows onboarding) |
| **More** | Data (load candidates, import, export/share), day, install checklist, about, reset | Import/Settings merged; no separate Import tab |

**First run (no targets).** Map and List both show the **onboarding card**:
- the event and day ("C109 · 3日目 · Thu 12/31");
- a primary button, **Load 75 researched candidates** (one tap: load, apply, then switch to Browse);
- a secondary button, **Import a list file / paste**, which opens the import sheet;
- a tertiary link, "Start empty: add circles by space code".

**Import is reachable in three ways:**
- the onboarding card;
- List → top-right "⋯" menu → Import / Export;
- More → Data.

## 3. Visual system
Tokens live in `web/src/index.css` (`:root`). Components may only use tokens,
never raw hex values. The design is **light first** and tuned for dark mode, and
it follows the system setting.

### Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #F5F5F2 | #0D0E10 | App background (warm paper / ink) |
| `--surface` | #FFFFFF | #17181B | Cards, sheets, bars |
| `--surface-2` | #EEEEEA | #202126 | Inputs, segmented track, pressed |
| `--ink` | #17171B | #F3F3F1 | Primary text |
| `--ink-2` | #5B5C64 | #A7A8B0 | Secondary text |
| `--ink-3` | #8C8D95 | #6E6F78 | Tertiary, placeholders |
| `--hairline` | #E3E3DE | #2A2B31 | Separators, 1px borders |
| `--accent` | #3451D1 | #7C93FF | Interactive (buttons, links, selection) |
| `--on-accent` | #FFFFFF | #0D0E10 | Text on accent |
| `--must` | #E5484D | #FF6369 | Priority 1 |
| `--want` | #F2A20C | #FFC53D | Priority 2 |
| `--maybe` | #8C8D95 | #6E6F78 | Priority 3 |
| `--done` | #2F9E62 | #3DD68C | Got it |
| `--me` | #D6409F | #F065B8 | My manual position |
| `--gps` | #0B84F3 | #3FA9FF | GPS dot |

**Map palette** (its own tokens, also light first):

| Token | Light | Dark |
|---|---|---|
| `--map-bg` | #E9E8E3 | #111215 |
| `--map-building` | #F4F3EF | #1A1B1F |
| `--map-hall` | #FFFFFF | #22242A |
| `--map-hall-stroke` | #CBCAC3 | #3A3C44 |
| `--map-corporate` | #F1EEFC | #262338 |
| `--map-cosplay` | #EAF6F1 | #1D2C27 |
| `--map-closed` | #E4E3DE | #17181B, hatched |
| `--map-island` | #E6E5DF | #2E3037 |
| `--map-label` | #2B2B31 | #D7D8DE |

Islands are drawn as **filled rounded bars**, the real ~2 m wide shapes, not lines.

### Type
`system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`.

| Role | Size / line height | Weight |
|---|---|---|
| Large title | 28 / 34 | 700 |
| Title | 20 / 26 | 700 |
| Headline (row titles, sheet section heads) | 17 / 22 | 600 |
| Body | 15 / 21 | 400 |
| Footnote | 13 / 18 | 500 |
| Caption | 12 / 16 | 600, uppercase for section labels |

Space codes (`木東コ-60b`) use tabular numerals (`font-variant-numeric: tabular-nums`) and weight 600. Don't use a monospace font for Japanese.

### Shape, depth, spacing
- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32. The screen gutter is 16.
- **Radius:** 14 for cards and sheets (top corners 20), 10 for inputs and buttons, 999 for pills and chips.
- **Elevation** is only for floating things (map controls, sheet, toasts): `0 1px 2px rgb(0 0 0/.06), 0 8px 24px rgb(0 0 0/.10)`. Flat cards use a hairline border.
- **Tap targets** are at least 44×44. Rows are at least 60 high. Primary buttons are 50 high.

### Motion
150–200 ms ease-out for sheets and toasts. No bouncy springs. Respect `prefers-reduced-motion`.

## 4. Components
- **Buttons.**
  - *Primary:* accent fill, white text, 50 high, full width in sheets.
  - *Secondary:* `--surface-2` fill, ink text.
  - *Plain:* accent text only.
  - *Destructive:* `--must` text.
  - No outlined buttons, which look unfinished.
- **Segmented control:** `--surface-2` track, white selected thumb with a small shadow, 36 high.
- **Chips (filters):** 34 high with an invisible 44 px hit area. Unselected is `--surface` with a hairline; selected is ink fill with bg-coloured text.
- **List row:**
  - [priority dot 10px] · **Name** (headline), with a second line `木東コ-60b · 東1` in ink-2 · [trailing action].
  - The trailing action is ☆ in Browse and a ✓ check button in My list.
  - Done rows: name in ink-3 with a strikethrough and a ✓ in `--done`.
  - Rows show at most 2 small badges (`wall`, `timed`); other tags only appear in detail.
- **Section header (list):** sticky, 32 high, caption style, e.g. `東1 · EAST 1` with the count right-aligned. bg-coloured with a slight translucent blur.
- **Sheet:** handle, title row (Title + ✕), content in sections with captions, and pinned actions at the bottom. Detent behaviour: opens at about 60% with internal scroll; a swipe down closes it.
- **Peek card (map):** tapping a marker shows a compact card floating above the tab bar instead of a full sheet. It has name, code, hall and priority dot, plus [✓ Got it] [Details]. "Details" opens the full sheet.
- **Toasts:** dark pill above the tab bar, with an Undo action when relevant.
- **Empty states:** an icon in a soft circle, a one-line title, a one-line explanation and a primary button.

## 5. Map
- **Light by default.** Halls are white on a warm grey ground, buildings are pale, corridors are slightly darker. The look is quiet and paper-like, closer to Apple Maps indoor than a game minimap.
- **Halls** have a hairline stroke and a large ink label (`東1`). Use is shown by fill tint plus a small caption: Corporate (tinted lavender), Cosplay (mint), Closed (hatched, label "Closed").
- **Islands** are filled bars, with block letters shown when zoomed in. Wall-block letters sit along the walls.
- **Markers.**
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

### 5.1 Map: deviations recorded after implementation (2026-12-20)
- **Whole-venue zoom.** It shows **one count pill per hall** instead of individual markers, because 49 markers in E1 piled up: 492 pairs closer than 44 px. Individual ringed markers and name labels appear once zoomed into a hall. Tapping a pill zooms into the hall, or opens the hall sheet if no spot there is exact.
- **Pills** go through a placement pass: right of the hall name first, otherwise another side, never over names, other pills, edges or controls. A hall that shows a pill drops its use caption, since the tint already says it. The other floor's count is an 18 px ink badge in the floor button's corner.
- **Attribution** sits top-left under the top bar (12 px, 44 px hit area), out of the thumb zone. It stays visible, for ODbL.
- **Name labels and wall letters** respect the viewport and controls. A wall letter within 40 px of the same letter is dropped, so there's one per wall side.
- **Tap picking.** When hit areas overlap, a tap picks the marker closest to the finger.
- **Peek card.** "✓ Got it" uses the accent primary, because white on `--done` is only 3.4:1 and fails AA. The card pans the map so the selected marker stays visible.
- **"You:" pill.** It has no inline ✕ (it was truncating). Clearing is in the long-press sheet, and the mark expires after 10 minutes.
- **Fit-all** frames the exhibition buildings, not the stations.

### 5.2 List and shell: deviations after review (2026-12-20)
- **No floating + button.** A FAB over the list stole ☆/✓ taps on whichever row scrolled under it. "+" is a 44 px accent button at the end of the sticky search row, and the List ⋯ menu also has Add.
- **The title is "List".** The segmented control already says My list / Browse. The day is plain footnote text, not a pill that looks tappable.
- **Space codes are shown without the weekday** (`東コ-60b`), because the app filters by day. Parsing still accepts `木東コ-60b`.
- **Destructive text uses `--must-text`** (#CB2F35 light) for AA. The dark segmented thumb uses `--seg-thumb`, so the selection reads as raised.
- **All buttons use the 10 px control radius**, with no pill-shaped buttons. Chips stay pills.
- **Quick Add detects an existing item at the same spot,** e.g. a researched candidate, and offers to ☆ it instead of creating a nameless duplicate.
- **The status bar is `default`,** with light and dark `theme-color`. The manifest colours match `--bg`.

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
