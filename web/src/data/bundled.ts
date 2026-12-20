// Data bundled into the app (D4): venue geometry, event facts, research seeds,
// traced layouts. Validated at load; a bad file fails loudly in dev/tests.
import eventJson from '@data/events/c109/event.json'
import venueJson from '@data/venue/tokyo-big-sight.venue.json'
import { AccessFile, EventInfo, LayoutFile, TargetsFile, Venue, VenueContext } from './schemas'
import { buildVenueModel } from './venueModel'

export const venue = Venue.parse(venueJson)
export const event = EventInfo.parse(eventJson)
export const model = buildVenueModel(venue, event)

/** Parse the surroundings basemap and check it shares the venue's metric frame. */
export function parseContext(json: unknown, v: Venue = venue): VenueContext {
  const ctx = VenueContext.parse(json)
  const o = v.frame.origin
  if (ctx.venue !== v.id || Math.abs(ctx.origin.lat - o.lat) > 1e-9 || Math.abs(ctx.origin.lng - o.lng) > 1e-9)
    throw new Error(`context file is for ${ctx.venue} @ ${ctx.origin.lat},${ctx.origin.lng}, not this venue frame`)
  return ctx
}

let contextPromise: Promise<VenueContext> | null = null
/** The surroundings (roads, water, stations...): a separate chunk, precached like the rest. */
export const loadContext = () =>
  (contextPromise ??= import('@data/venue/tokyo-big-sight.context.json').then((m) => parseContext(m.default)))

/** Parse the 3D venue + walking network and check it shares the venue's metric frame. */
export function parseAccess(json: unknown, v: Venue = venue): AccessFile {
  const a = AccessFile.parse(json)
  const o = v.frame.origin
  if (a.venue !== v.id || Math.abs(a.origin.lat - o.lat) > 1e-9 || Math.abs(a.origin.lng - o.lng) > 1e-9)
    throw new Error(`access file is for ${a.venue} @ ${a.origin.lat},${a.origin.lng}, not this venue frame`)
  return a
}

let accessPromise: Promise<AccessFile> | null = null
/** The 3D model and the station walk: a separate chunk, precached like the rest. */
export const loadAccess = () =>
  (accessPromise ??= import('@data/venue/tokyo-big-sight.access.json').then((m) => parseAccess(m.default)))

export type SeedInfo ={ id: string; label: string; load: () => Promise<TargetsFile> }

// Lazy so they're separate chunks (still precached by the service worker).
const seedModules = import.meta.glob<{ default: unknown }>('../../../data/events/c109/targets.seed-*.json')
const layoutModules = import.meta.glob<{ default: unknown }>('../../../data/events/c109/*.layout.json')

export const seeds: SeedInfo[] = Object.entries(seedModules).map(([path, load]) => {
  const id = path.split('/').pop()!.replace(/\.json$/, '')
  const day = id.match(/day(\d)/)?.[1]
  return {
    id,
    label: `${event.name.ja}${day ? ` ${day}日目` : ''} candidates`,
    load: async () => TargetsFile.parse((await load()).default),
  }
})

export const bundledLayouts: { id: string; load: () => Promise<LayoutFile> }[] = Object.entries(layoutModules).map(
  ([path, load]) => ({
    id: path.split('/').pop()!.replace(/\.json$/, ''),
    load: async () => LayoutFile.parse((await load()).default),
  }),
)
