// D22: production builds skip zod for our own bundled JSON. That's only safe if
// parsing would change no value the app reads: no defaults, no transforms, nothing
// coerced. (Parsing also drops keys the schema doesn't declare, e.g. polygonLatLng;
// the app never reads those, so keeping them is harmless.) This test is that
// guarantee, and the validation the production build no longer does.
import { describe, expect, it } from 'vitest'
import accessJson from '@data/venue/tokyo-big-sight.access.json'
import contextJson from '@data/venue/tokyo-big-sight.context.json'
import venueJson from '@data/venue/tokyo-big-sight.venue.json'
import eventJson from '@data/events/c109/event.json'
import { AccessFile, AvatarsFile, EventInfo, LayoutFile, TargetsFile, Venue, VenueContext } from './schemas'

type Schema = { parse: (x: unknown) => unknown }
const seeds = import.meta.glob<{ default: unknown }>('../../../data/events/c109/targets.seed-*.json', { eager: true })
const layouts = import.meta.glob<{ default: unknown }>('../../../data/events/c109/*.layout.json', { eager: true })
const avatars = import.meta.glob<{ default: unknown }>('../../../data/events/c109/*.avatars.json', { eager: true })

const files: [string, Schema, unknown][] = [
  ['venue', Venue, venueJson],
  ['context', VenueContext, contextJson],
  ['access', AccessFile, accessJson],
  ['event', EventInfo, eventJson],
  ...Object.entries(seeds).map(([p, m]): [string, Schema, unknown] => [p.split('/').pop()!, TargetsFile, m.default]),
  ...Object.entries(layouts).map(([p, m]): [string, Schema, unknown] => [p.split('/').pop()!, LayoutFile, m.default]),
  ...Object.entries(avatars).map(([p, m]): [string, Schema, unknown] => [p.split('/').pop()!, AvatarsFile, m.default]),
]

describe('bundled data needs no parsing (safe to trust in production)', () => {
  it('covers the seeds and layouts', () => {
    expect(Object.keys(seeds).length).toBeGreaterThan(0)
    expect(Object.keys(layouts).length).toBeGreaterThan(0)
    expect(Object.keys(avatars).length).toBeGreaterThan(0)
  })
  it('bakes avatars only under lower-case handles', () => {
    for (const m of Object.values(avatars)) for (const h of Object.keys((m.default as { avatars: object }).avatars)) expect(h).toBe(h.toLowerCase())
  })
  it.each(files)('%s: valid, and every parsed value is already in the raw file unchanged', (_, schema, raw) => {
    const parsed = schema.parse(raw) as object
    expect(raw).toMatchObject(parsed)
  })
})
