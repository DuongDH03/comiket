# Contributing research

Help find and check the circles, corporate booths and cosplayers worth visiting on **C109 Day 3 (Thu 12/31)**. You don't need to code: most help is finding a space code and the link that proves it.

## The one rule: never invent anything
- Every space code, booth number, time or day needs a **source**: a link you can point at.
- If you can't find it, leave it empty (`null`). A wrong space sends five people to the wrong desk; an empty one only says "unknown".
- Give each fact a **confidence**:

| Confidence | When |
|---|---|
| `confirmed` | Official Comiket page, the official map, or the circle's / company's own post |
| `likely` | One reliable aggregator (e.g. comicmarket-labo.com) |
| `reported` | Secondary news or a fan summary |
| `unverified` | A hint you couldn't back up yet |

- The repo and the site are **public**. Don't add anyone's personal info, your own picks or ticks, or screenshots/PDFs of the official maps (link to them instead).

## What to look for
| Wanted | Where it is on Day 3 | Good sources |
|---|---|---|
| 成人向け doujin circles (男性向 912) | East 1, 2, 7 | The circle's X/Twitter お品書き post, the Webカタログ, comicmarket-labo.com |
| ギャルゲー circles (incl. adult games) | West 2 | Same as above |
| Corporate booths (games) | West 3/4, South 3/4 (4F) | The official corporate booth page and pamphlet, the company's own announcement |
| Cosplayers | Booths, or the cosplay areas | The cosplayer's own posts, the booth company's announcement |

**Search tips** (X/Twitter, mostly Japanese):
- The day: `C109 3日目`, `C109 木曜日`, `12/31 コミケ`, `冬コミ 3日目`.
- A space: `東ア-01a`-style codes, or `東1`, `西2`, `南3` plus a block letter.
- Sales lists: `お品書き C109`. Most circles post these between 12/24 and 12/30, so recheck `likely` entries then.
- Booths: `企業ブース 1461`, or the company name plus `C109`.

## How a space code reads
`木東ア-01a` = day (木 Thu) · area (東 East) · block (ア) · space (01) · half (a or b).
- Blocks are case-sensitive: カタカナ in East 1–3, A–Z in East 7, ひらがな in West, a–z in South.
- Corporate booths are a number with a prefix: `企業1461`.
- Any of `東ア01a`, `東1ア-01a`, `3日目 東ア-01a` is fine. The app normalises them ([DATA_FORMAT §4](DATA_FORMAT.md)).

**Check it lands right:** in the app, List → **+** and type the code. The form shows the hall and whether it's an exact spot. If it says "not in the block index" or "doesn't exist on day 3", the code is wrong or the source is out of date.

## Three ways to send what you found

### 1. In the app (no computer needed)
1. List → **+**, type the space code and the name, pick Must/Want/Maybe, and paste the source link into the notes.
2. More → Data → **Advanced** → **Full backup**, then send the file in the group chat (or share it to the owner). Use the backup, not "Share list as text": the text leaves out notes, so your source link wouldn't travel.
3. The owner imports it (More → Data → Advanced → Choose file) and folds it into the shared list.

### 2. A spreadsheet
Make a sheet with these columns and send it as CSV (UTF-8):

```
name,where,day,priority,tags,notes,link,kind
毛玉牛乳,東ア-01ab,3,2,adult;wall,"お品書き 12/28",https://x.com/kedamaa,circle
```
- Only `name` is required. `tags` are separated by `;` (conventions: `adult`, `wall`, `shutter`, `game`, `cosplay`, `corporate`, `timed`, `top-seller`).
- Put the source link in `link`, and say how sure you are in `notes` (e.g. "confirmed: circle's own post").
- It imports through More → Import, the same as a file.

### 3. On GitHub (for the people who code)
The researched list that everyone loads is generated, so edit the source, not the output:
1. Add or fix entries in [tools/research/gen_c109_day3_seed.py](../tools/research/gen_c109_day3_seed.py): one `add(...)` call (or one row in the circle tables) per item, with `conf=` and `src=` set.
2. Regenerate: `python -I tools/research/gen_c109_day3_seed.py data/events/c109/targets.seed-day3.json`.
3. Run the checks: `cd web && npx vitest run`. The tests validate the file and put every seed circle and booth at an exact spot. A failing test usually means a wrong code.
4. Note what you checked in [research/C109.md](research/C109.md): the table row, the source, and tick anything on "Recheck before the event".
5. Open a pull request. In the description, list what changed and the source for each change.

Event-wide facts (hall use, hours, block index, closed blocks) live in [data/events/c109/event.json](../data/events/c109/event.json), each with a `source` key from its `sources` table. Change them only with an official source.

## Where things stand
- **Research and its sources:** [research/C109.md](research/C109.md), including the "Recheck before the event" to-do list.
- **Map layouts:** extracted from the official PDFs ([DECISIONS D11, D17](DECISIONS.md)). If a space looks wrong on the map, report the code and what the official map shows. Don't hand-edit `c109.layout.json`; it's generated.
- **Progress:** [PLAN.md](PLAN.md).
