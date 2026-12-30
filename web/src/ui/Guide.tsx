// The guide (tutorial): what Comiket is, how Big Sight is laid out, how to read a
// space code, and how to use the app before and on the day. Shown at launch until
// "Don't show this again"; Skip closes it for now; the "Guide" pill in More and the "?" buttons reopen it.
// Venue facts come from the bundled venue/event data (CLAUDE.md rule 5), not from here.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { VenueFeature, XY } from '../data/schemas'
import { useApp } from '../store/store'
import { Stamp, Wordmark } from './Brand'
import { InstallSteps } from './InstallSteps'
import shotBrowse from '../assets/guide/list-browse.webp'
import shotRoute from '../assets/guide/list-route.webp'
import shotGot from '../assets/guide/map-got.webp'
import shotMark from '../assets/guide/share-mark.webp'
import shotSelect from '../assets/guide/list-select.webp'
import shotCopy from '../assets/guide/share-copy.webp'
import shot3d from '../assets/guide/map-3d.webp'
import shotRows from '../assets/guide/map-rows.webp'
import shotFrButton from '../assets/guide/friends-button.webp'
import shotFrPaste from '../assets/guide/friends-paste.webp'
import shotFrPin from '../assets/guide/friends-pin.webp'
import { IconPeople } from '../views/map/icons'
import './guide.css'

type Zone = 'east' | 'west' | 'south'
const ZONE_JA: Record<Zone, string> = { east: '東', west: '西', south: '南' }
const ZONE_EN: Record<Zone, string> = { east: 'East', west: 'West', south: 'South' }
const ZONE_OF: Record<string, Zone> = { E: 'east', W: 'west', S: 'south' }
const WEEKDAY_EN: Record<string, string> = { 月: 'Mon', 火: 'Tue', 水: 'Wed', 木: 'Thu', 金: 'Fri', 土: 'Sat', 日: 'Sun' }
const USE_EN: Record<string, string> = { corporate: 'Corporate booths', cosplay: 'Cosplay area', closed: 'Closed' }
const PAGES = 9
/** Page index per topic, for the "?" buttons (ui/HelpButton). */
export const GUIDE_PAGE = { welcome: 0, venue: 1, code: 2, plan: 3, map: 4, map3d: 5, share: 6, friends: 7, install: 8 } as const
/** The pinning page, opened from Friends → "How to pin a friend". */
export const GUIDE_FRIENDS_PAGE = GUIDE_PAGE.friends

export function Guide({ open, onClose, startPage = 0 }: { open: boolean; onClose: () => void; startPage?: number }) {
  const { state, event, model, setSettings } = useApp()
  const [page, setPage] = useState(0)
  const [hide, setHide] = useState(state.settings.guideHidden)
  const dialog = useRef<HTMLDivElement>(null)
  const day = event.days.find((d) => d.day === state.settings.day) ?? event.days.at(-1)

  useEffect(() => {
    if (!open) return
    setPage(Math.max(0, Math.min(PAGES - 1, startPage)))
    setHide(state.settings.guideHidden)
    dialog.current?.focus()
    // state.settings.guideHidden is read once per opening on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const close = () => {
    if (hide !== state.settings.guideHidden) setSettings({ guideHidden: hide })
    onClose()
  }
  const go = (p: number) => setPage(Math.max(0, Math.min(PAGES - 1, p)))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(page + 1)
      if (e.key === 'ArrowLeft') go(page - 1)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  // Swipe between pages (horizontal drag beyond 48 px, mostly sideways).
  const swipe = useRef<{ x: number; y: number } | null>(null)

  // Day 3 hall use, by region, from event.json.
  const regions = useMemo(() => {
    const out: { zone: Zone; halls: { id: string; floor: number; what: string }[] }[] = []
    for (const zone of ['east', 'west', 'south'] as Zone[]) {
      const halls = [...model.halls.values()]
        .filter((h) => ZONE_OF[h.id[0]!] === zone)
        .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
        .map((h) => {
          const gp = event.genrePlacement.find((g) => g.hall === h.id && g.day === day?.day)
          const genres = gp?.genres.map((c) => event.genres[c]?.ja ?? c) ?? []
          const what = genres.length ? genres.join(' · ') : h.use.map((u) => USE_EN[u] ?? u).join(' · ')
          return { id: h.id, floor: h.floor, what, closed: h.use.includes('closed') }
        })
        .filter((h) => !h.closed && h.what)
      out.push({ zone, halls })
    }
    return out
  }, [model, event, day])

  if (!open) return null
  const date = day ? `${WEEKDAY_EN[day.weekdayJa] ?? ''} ${Number(day.date.slice(5, 7))}/${Number(day.date.slice(8, 10))}` : ''
  const first = event.days[0]
  const last = event.days.at(-1)
  const range =
    first && last ? `${Number(first.date.slice(5, 7))}/${Number(first.date.slice(8, 10))}–${Number(last.date.slice(5, 7))}/${Number(last.date.slice(8, 10))}` : ''
  const circleHours = event.hours.find((h) => h.what === 'circles' && day && h.days.includes(day.day))
  const corpHours = event.hours.find((h) => h.what === 'corporate' && day && h.days.includes(day.day))

  const pages: { kicker: string; title: string; body: ReactNode }[] = [
    {
      kicker: 'Welcome',
      title: 'What is Comiket?',
      body: (
        <>
          <div className="gd-hero">
            <Wordmark size="lg" />
            <Stamp>
              {event.id.toUpperCase()} · {range} · Tokyo Big Sight
            </Stamp>
          </div>
          <p className="gd-lead">
            {event.name.ja} ({event.name.en ?? 'Comic Market'}) is the biggest doujin fair: creators sell their own comics, games and goods over{' '}
            {event.days.length} days.
          </p>
          <ul className="gd-kinds">
            <li>
              <b>Circles · サークル</b>
              <span>Creators at a desk called a space. Popular books can sell out early.</span>
            </li>
            <li>
              <b>Corporate booths · 企業ブース</b>
              <span>Game and anime companies, with event-only goods.</span>
            </li>
            <li>
              <b>Cosplay · コスプレ</b>
              <span>Photo areas outside the halls.</span>
            </li>
          </ul>
          {day && (
            <p className="gd-note">
              You're planning <b>Day {day.day} · {date}</b>
              {circleHours ? ` · circles ${circleHours.open}–${circleHours.close}` : ''}
              {corpHours ? ` · booths ${corpHours.open}–${corpHours.close}` : ''}.
            </p>
          )}
        </>
      ),
    },
    {
      kicker: 'The venue',
      title: 'Big Sight in three parts',
      body: (
        <>
          <VenueSketch features={model.features} anchors={model.halls} />
          <ul className="gd-regions">
            {regions.map((r) => (
              <li key={r.zone} className={`gd-region zone-${r.zone}`}>
                <span className={`hall-stamp zone-${r.zone}`}>{ZONE_JA[r.zone]}</span>
                <div>
                  <b>{ZONE_EN[r.zone]}</b>
                  <ul>
                    {r.halls.map((h) => (
                      <li key={h.id}>
                        <span className="gd-hall">
                          {ZONE_JA[r.zone]}
                          {h.id.slice(1)}
                          {h.floor === 4 ? ' 4F' : ''}
                        </span>{' '}
                        {h.what}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
          <p className="gd-note">The 4F halls sit on top of the 1F ones. Switch floors with 1F / 4F on the map.</p>
        </>
      ),
    },
    {
      kicker: 'Finding a circle',
      title: 'Read a space code',
      body: (
        <>
          <div className="gd-code" aria-label="木東ア-01a: Thursday, East, block ア, space 01, left half a">
            {[
              ['木', 'day', 'Thu'],
              ['東', 'area', 'East'],
              ['ア', 'block', 'island'],
              ['-01', 'space', 'desk no.'],
              ['a', 'half', 'a / b'],
            ].map(([ch, cap, sub]) => (
              <span key={cap} className="gd-code-part">
                <span className="gd-code-ch">{ch}</span>
                <span className="gd-code-cap">{cap}</span>
                <span className="gd-code-sub">{sub}</span>
              </span>
            ))}
          </div>
          <ul className="gd-list">
            <li>
              <b>Blocks</b> are the rows of desks (islands, 島). Each letter is one island: カタカナ in East 1–3, A–Z in East 7, ひらがな in West, a–z
              in South. Upper and lower case are different places.
            </li>
            <li>
              <b>Wall circles</b> (壁) line the hall walls. They're the popular ones, with the longest queues.
            </li>
            <li>
              <b>a / b</b>: two circles share one desk.
            </li>
            <li>
              <b>Corporate booths</b> are just a number, like 企業1111.
            </li>
          </ul>
        </>
      ),
    },
    {
      kicker: 'Before the day',
      title: 'Plan in the List tab',
      body: (
        <>
          <Shot src={shotBrowse} alt="List, Browse tab: the star on a circle's row is ringed" caption="Browse: tap ☆ to put a circle in My list" />
          <ol className="gd-steps">
            <li>
              <b>Browse</b> the researched circles, booths and cosplayers. Tap <b>☆</b> to put one in <b>My list</b>.
            </li>
            <li>
              Open a circle to set <b>Must / Want / Maybe</b>, notes and the next sale time.
            </li>
          </ol>
          <Shot src={shotRoute} alt="My list with the By hall / Route switch ringed, stops numbered" caption="My list → Route: numbered stops in walking order" />
          <ol className="gd-steps" start={3}>
            <li>
              In My list, switch to <b>Route</b>: musts first, then the shortest way round. Each hall shows how far the walk is.
            </li>
            <li>
              Found someone on X? Tap <b>+</b> and paste their link: it fills in the name, picture and space if they posted one. If not, pick the <b>zone</b> and <b>row</b> from the lists and type the number.
            </li>
          </ol>
        </>
      ),
    },
    {
      kicker: 'On the day',
      title: 'Walk it with the Map tab',
      body: (
        <>
          <Shot src={shotGot} alt="Map with a circle's card open and the Got it button ringed" caption="Tap a dot, then Got it: you're marked there and the next stop opens" />
          <ol className="gd-steps">
            <li>
              Tap a dot for its card. <b>Got it</b> ticks it, marks you there and opens the next stop. <b>Next stop</b> at the bottom does the same any time.
            </li>
            <li>
              <b>Long-press</b> the map to mark where you are. GPS is rough indoors, so marks win.
            </li>
            <li>
              <b>1F / 4F</b> switches floors. The chip at the top says which hall you're looking at.
            </li>
          </ol>
          <h3 className="gd-sub">Bought from several?</h3>
          <Shot src={shotSelect} alt="My list in Select mode: some circles ticked, Got it at the bottom ringed" caption="My list → Select → Got it" />
          <ol className="gd-steps">
            <li>
              In <b>My list</b>, tap <b>Select</b>. Tap rows, or drag down the circles on the right.
            </li>
            <li>
              Tap <b>Got it</b> at the bottom. Mistake? Tap <b>Undo</b>, or select them again and tap <b>To do</b>.
            </li>
          </ol>
        </>
      ),
    },
    {
      kicker: 'On the day',
      title: 'Read the 3D map',
      body: (
        <>
          <Shot src={shot3d} alt="Tilted map of Big Sight with the 2D / 3D button ringed" caption="The 2D / 3D button, under 1F and 4F" />
          <ol className="gd-steps">
            <li>
              Tap <b>2D</b> to tilt the map: the button now says <b>3D</b>. Tap it again to go flat. Dragging up or down with two fingers does the same.
            </li>
            <li>
              It shows <b>one floor at a time</b>. A <b>4F</b> tag on a building means there are halls upstairs: tap it, or use <b>1F / 4F</b>.
            </li>
          </ol>
          <Shot src={shotRows} alt="Zoomed in on a hall: coloured rows of tables, each with its block letter" caption="Zoom in: each coloured bar is a row of tables" />
          <ol className="gd-steps" start={3}>
            <li>
              <b>Find the letter.</b> Each row has its block letter. The colour changes every few letters, so you can see from far away when you're close. It doesn't
              show the genre.
            </li>
            <li>
              <b>Dots are circles.</b> Zoom in and they get bigger, then show names.
            </li>
            <li>
              Coming by train? The <b>train button</b> draws the walk from the station to your hall, with the stairs numbered.
            </li>
          </ol>
        </>
      ),
    },
    {
      kicker: 'With friends',
      title: 'Share where you are',
      body: (
        <>
          <p className="gd-lead">Your spot goes to the group chat as one line of plain text. No account, no server, and it works on bad signal.</p>
          <h3 className="gd-sub">Send yours</h3>
          <Shot src={shotMark} alt="Mark where you are sheet with the Mark & share button ringed" caption="Long-press the map → Mark & share" />
          <ol className="gd-steps">
            <li>
              <b>Long-press the map</b> where you are, then <b>Mark & share</b>. (Ticking <b>Got it</b> on a circle marks you there too.)
            </li>
          </ol>
          <Shot src={shotCopy} alt="Friends sheet with the message and the Copy button ringed" caption="Your message, ready to Copy" />
          <ol className="gd-steps" start={2}>
            <li>
              Add your name the first time, then tap <b>Copy</b> (on a phone you can also tap <b>Share…</b>).
            </li>
            <li>Paste it in the group chat. It looks like this:</li>
          </ol>
          <p className="gd-example">Duong @ 東1 ア-02 (East 1, 1F) 11:42</p>
        </>
      ),
    },
    {
      kicker: 'With friends',
      title: 'See friends on your map',
      body: (
        <>
          <p className="gd-lead">When a friend sends their spot in the group chat, you can put them on your map.</p>
          <ol className="gd-steps">
            <li>
              In Messenger, <b>long-press</b> their message and tap <b>Copy</b>.
            </li>
            <li>
              Come back here. On the map, tap the{' '}
              <b>
                people button <IconPeople className="gd-ico" />
              </b>
              .
            </li>
          </ol>
          <Shot src={shotFrButton} alt="Map with the people button on the right ringed" caption="The people button opens Friends" />
          <ol className="gd-steps" start={3}>
            <li>
              Tap <b>Paste</b> under Add pins. If iPhone asks, tap <b>Paste</b> again. Several messages at once is fine.
            </li>
          </ol>
          <Shot src={shotFrPaste} alt="Friends sheet with the Paste button under Add pins ringed" caption="Friends → Add pins → Paste" />
          <ol className="gd-steps" start={4}>
            <li>
              The map jumps to them. The pin has their first letter, their name and how long ago they were there.
            </li>
          </ol>
          <Shot src={shotFrPin} alt="Map with a blue friend pin showing a name and time" caption="Yuu's pin on the map" />
          <h3 className="gd-sub">No message to paste?</h3>
          <ul className="gd-list">
            <li>
              Type it in the same box: <b>yuu at 東1ア02</b> pins Yuu. Then tap <b>Pin</b>.
            </li>
            <li>
              A place on its own (<b>東1ア02</b>) becomes the ★ Meet-up pin.
            </li>
            <li>To remove a pin, tap it on the map and choose Remove, or tap the ✕ next to it in Friends.</li>
          </ul>
          <p className="gd-note">
            A pin shows where someone <b>was</b> when they sent it. It doesn't follow them, so ask for a new message if it's old.
          </p>
          <p className="gd-note">
            Lists travel the same way: List <b>⋯</b> → <b>Share list as text</b>, and a friend pastes it into <b>Add from text</b>.
          </p>
        </>
      ),
    },
    {
      kicker: 'Get ready',
      title: 'Put it on your Home Screen',
      body: (
        <>
          <InstallSteps />
          <h3 className="gd-sub">Then, at home on Wi-Fi</h3>
          <ol className="gd-steps">
            <li>
              Load the candidates and ☆ your picks. At home on Wi-Fi, save the pictures: <b>More → Avatars for offline</b>.
            </li>
            <li>
              Test it in airplane mode. Inside Big Sight there's often no signal, and the app doesn't need one.
            </li>
          </ol>
          <p className="gd-note">You can open this guide again from More.</p>
        </>
      ),
    },
  ]
  const p = pages[page]!
  const lastPage = page === PAGES - 1

  return createPortal(
    <div className="gd-root" role="presentation">
      <div
        ref={dialog}
        className="gd"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gd-title"
        tabIndex={-1}
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = swipe.current
          swipe.current = null
          if (!s) return
          const dx = e.clientX - s.x
          const dy = e.clientY - s.y
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1))
        }}
      >
        <header className="gd-top">
          <div className="gd-dots" role="tablist" aria-label="Guide pages">
            {pages.map((pg, i) => (
              <button
                key={pg.title}
                type="button"
                role="tab"
                aria-selected={i === page}
                aria-label={`${i + 1}. ${pg.title}`}
                className="gd-dot"
                onClick={() => go(i)}
              />
            ))}
          </div>
          <button type="button" className="btn btn-plain gd-skip" onClick={close}>
            {startPage > 0 ? 'Close' : 'Skip'}
          </button>
        </header>

        <div className="gd-body" key={page}>
          <p className="gd-kicker">
            {page + 1} / {PAGES} · {p.kicker}
          </p>
          <h2 id="gd-title" className="gd-title">
            {p.title}
          </h2>
          {p.body}
        </div>

        <footer className="gd-foot">
          <label className="gd-hide">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            <span className="gd-box" aria-hidden="true" />
            Don't show this again
          </label>
          <div className="gd-nav">
            {page > 0 && (
              <button type="button" className="btn" onClick={() => go(page - 1)}>
                Back
              </button>
            )}
            <button type="button" className="btn btn-primary gd-next" onClick={() => (lastPage ? close() : go(page + 1))}>
              {lastPage ? 'Start planning' : 'Next'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  )
}

/** North-up outline of Big Sight from the venue data: 1F halls tinted by region. */
function VenueSketch({ features, anchors }: { features: VenueFeature[]; anchors: Map<string, { anchor: XY | null; floor: number }> }) {
  const shapes = useMemo(() => {
    const keep = features.filter(
      (f) =>
        f.polygon &&
        ((f.kind === 'hall' && /^[EW][1-7]$/.test(f.id ?? '') && anchors.get(f.id ?? '')?.floor === 1) ||
          f.id === 'south-building' ||
          f.id === 'east-galleria' ||
          f.id === 'conference-tower' ||
          f.id === 'east-new-building'),
    )
    const pts = keep.flatMap((f) => f.polygon!)
    const minX = Math.min(...pts.map((p) => p[0]))
    const maxX = Math.max(...pts.map((p) => p[0]))
    const minY = Math.min(...pts.map((p) => p[1]))
    const maxY = Math.max(...pts.map((p) => p[1]))
    const w = maxX - minX + 40
    // k: user units per "sketch px" (the sketch is ~330 px wide on a phone), so
    // labels keep a readable size whatever the venue's extent in metres.
    return { keep, box: [minX - 20, minY - 20, w, maxY - minY + 40], k: w / 330 }
  }, [features, anchors])
  const cls = (f: VenueFeature) => {
    const id = f.id ?? ''
    if (id === 'south-building') return 'gd-s-south'
    if (id === 'east-new-building' || id.startsWith('E')) return 'gd-s-east'
    if (id.startsWith('W')) return 'gd-s-west'
    return 'gd-s-other'
  }
  const label = (id: string): XY | null => anchors.get(id)?.anchor ?? null
  const centre = (ids: string[]): XY | null => {
    const ps = ids.map(label).filter((p): p is XY => !!p)
    return ps.length ? [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length] : null
  }
  const south = shapes.keep.find((f) => f.id === 'south-building')
  const regionAt: [Zone, XY | null][] = [
    ['east', centre(['E1', 'E2', 'E3'])],
    ['west', centre(['W1', 'W2'])],
    ['south', south?.centroid ?? null],
  ]
  return (
    <svg className="gd-sketch" viewBox={shapes.box.join(' ')} role="img" aria-label="Big Sight from above, north up: East halls to the north-east, West in the middle, South to the south.">
      {shapes.keep.map((f) => (
        <polygon key={f.id} className={cls(f)} strokeWidth={1.5 * shapes.k} points={f.polygon!.map((p) => `${Math.round(p[0])},${Math.round(p[1])}`).join(' ')} />
      ))}
      {['E1', 'E2', 'E3', 'E7', 'W1', 'W2'].map((id) => {
        const a = label(id)
        return a ? (
          <text key={id} className="gd-s-num" x={a[0]} y={a[1]} dy="0.35em" textAnchor="middle" fontSize={15 * shapes.k}>
            {id.slice(1)}
          </text>
        ) : null
      })}
      {regionAt.map(([z, at]) =>
        at ? (
          <g key={z} transform={`translate(${Math.round(at[0])} ${Math.round(at[1] + (z === 'east' ? -22 * shapes.k : 0))}) scale(${shapes.k})`}>
            <rect className={`gd-s-stamp zone-${z}`} x={-15} y={-15} width={30} height={30} rx={6} />
            <text className="gd-s-stamp-t" dy="0.36em" textAnchor="middle">
              {ZONE_JA[z]}
            </text>
          </g>
        ) : null,
      )}
    </svg>
  )
}

/** A real screenshot of the app (tools/guide/capture_guide_shots.mjs), ringed where to tap. */
function Shot({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="gd-shot">
      <img src={src} alt={alt} loading="lazy" decoding="async" />
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

