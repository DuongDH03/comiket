// Data bundled into the app (D4): venue geometry, event facts, research seeds,
// traced layouts. Validated in dev and tests (a bad file fails loudly there, and
// bundled.test.ts proves parsing changes nothing); production builds trust their own
// bundle and skip zod at startup (D22). Files from users (import, storage) are always parsed.
import eventJson from '@data/events/c109/event.json'
import venueJson from '@data/venue/tokyo-big-sight.venue.json'
import { AccessFile, AvatarsFile, EventInfo, LayoutFile, TargetsFile, Venue, VenueContext } from './schemas'
import { buildVenueModel } from './venueModel'

/** Our own bundled JSON: parsed in dev/tests, trusted as-is in production (D22). */
const own = <T,>(schema: { parse: (x: unknown) => T }, json: unknown): T => (import.meta.env.PROD ? (json as T) : schema.parse(json))

export const venue = own(Venue, venueJson)
export const event = own(EventInfo, eventJson)
export const model = buildVenueModel(venue, event)

/** Parse the surroundings basemap and check it shares the venue's metric frame. */
export function parseContext(json: unknown, v: Venue = venue): VenueContext {
  const ctx = own(VenueContext, json)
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
  const a = own(AccessFile, json)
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
const avatarModules = import.meta.glob<{ default: unknown }>('../../../data/events/c109/*.avatars.json')

export const seeds: SeedInfo[] = Object.entries(seedModules).map(([path, load]) => {
  const id = path.split('/').pop()!.replace(/\.json$/, '')
  const day = id.match(/day(\d)/)?.[1]
  return {
    id,
    label: `${event.name.ja}${day ? ` ${day}日目` : ''} candidates`,
    load: async () => own(TargetsFile, (await load()).default),
  }
})

export const bundledLayouts: { id: string; load: () => Promise<LayoutFile> }[] = Object.entries(layoutModules).map(
  ([path, load]) => ({
    id: path.split('/').pop()!.replace(/\.json$/, ''),
    load: async () => own(LayoutFile, (await load()).default),
  }),
)

let bakedPromise: Promise<Map<string, string>> | null = null
/**
 * Profile pictures looked up at build time (D25), lower-case handle -> URL. A separate
 * chunk, precached like the rest; empty if there is no avatars file or it fails to load.
 */
export const loadBakedAvatars = () =>
  (bakedPromise ??= Promise.all(
    Object.values(avatarModules).map(async (load) => own(AvatarsFile, (await load()).default).avatars),
  )
    .then((files) => new Map(files.flatMap((f) => Object.entries(f))))
    .catch(() => new Map<string, string>()))
