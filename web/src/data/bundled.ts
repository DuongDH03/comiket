// Data bundled into the app (D4): venue geometry, event facts, research seeds,
// traced layouts. Validated at load; a bad file fails loudly in dev/tests.
import eventJson from '@data/events/c109/event.json'
import venueJson from '@data/venue/tokyo-big-sight.venue.json'
import { EventInfo, LayoutFile, TargetsFile, Venue } from './schemas'
import { buildVenueModel } from './venueModel'

export const venue = Venue.parse(venueJson)
export const event = EventInfo.parse(eventJson)
export const model = buildVenueModel(venue, event)

export type SeedInfo = { id: string; label: string; load: () => Promise<TargetsFile> }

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
