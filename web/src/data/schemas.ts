// zod mirrors of /schemas/*.schema.json (docs/DATA_FORMAT.md). Every file that
// enters the app goes through these at the boundary; inside, trust the types.
import { z } from 'zod'

export const XY = z.tuple([z.number(), z.number()])
export type XY = z.infer<typeof XY>

export const Frame = z.object({
  origin: XY,
  angleDeg: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
})
export type Frame = z.infer<typeof Frame>

const Names = z.object({ ja: z.string(), en: z.string() })

export const VenueFeature = z.object({
  id: z.string(),
  kind: z.enum(['hall', 'building', 'corridor', 'area', 'station']),
  name: Names,
  zone: z.enum(['east', 'west-south', 'other']).optional(),
  level: z.number().int().nullable().optional(),
  osm: z.string().nullable().optional(),
  polygon: z.array(XY).nullable().optional(),
  centroid: XY.nullable().optional(),
  areaM2: z.number().nullable().optional(),
  frame: Frame.nullable().optional(),
  point: XY.optional(),
  note: z.string().optional(),
})
export type VenueFeature = z.infer<typeof VenueFeature>

export const Venue = z.object({
  schema: z.literal('venue/1'),
  id: z.string(),
  name: Names,
  attribution: z.string(),
  frame: z.object({
    origin: z.object({ lat: z.number(), lng: z.number() }),
    mPerDegLat: z.number(),
    mPerDegLng: z.number(),
  }),
  features: z.array(VenueFeature),
})
export type Venue = z.infer<typeof Venue>

/** Flat coordinates [x0, y0, x1, y1, ...] in venue metres (rings are implicitly closed). */
const Flat = z.array(z.number()).refine((a) => a.length >= 4 && a.length % 2 === 0, 'need >= 2 points as x,y pairs')
/** A polygon: outer ring first, then holes. */
const Poly = z.array(Flat).min(1)

/** The basemap around the venue (tools/venue/build_context.py, OSM). Same metric frame as the venue. */
export const VenueContext = z.object({
  schema: z.literal('venue-context/1'),
  venue: z.string(),
  attribution: z.string(),
  origin: z.object({ lat: z.number(), lng: z.number() }),
  /** Data rectangle [x0, y0, x1, y1]: everything outside it is unknown. */
  rect: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  land: z.array(Poly),
  water: z.array(Poly),
  green: z.array(Poly),
  plaza: z.array(Poly),
  buildings: z.array(Poly),
  roads: z.object({
    major: z.array(Flat),
    minor: z.array(Flat),
    service: z.array(Flat),
    foot: z.array(Flat),
    deck: z.array(Flat),
  }),
  rail: z.array(Flat),
  stations: z.array(
    z.object({
      id: z.string(),
      name: Names,
      line: Names,
      ref: z.string().nullable().optional(),
      at: XY,
      entrances: z.array(XY).default([]),
    }),
  ),
  labels: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['landmark', 'park', 'water']),
      name: Names,
      rank: z.number().int().min(1).max(3),
      at: XY,
    }),
  ),
})
export type VenueContext = z.infer<typeof VenueContext>

/** A walking-network way kind: footway, street, steps, escalator, lift. */
export const WalkKind = z.enum(['foot', 'road', 'steps', 'esc', 'lift'])
export type WalkKind = z.infer<typeof WalkKind>

const NodeIdx = z.number().int().nonnegative()

/**
 * The venue in 3D and the walk in from the stations (tools/venue/build_access.py,
 * OSM). Same metric frame as the venue; z is metres above the street.
 */
export const AccessFile = z
  .object({
    schema: z.literal('access/1'),
    venue: z.string(),
    attribution: z.string(),
    origin: z.object({ lat: z.number(), lng: z.number() }),
    /** Height of the 4F exhibition floor, metres: the app maps real heights onto its 4F diagram with it. */
    floor4M: z.number().positive(),
    /** One deck storey, metres. */
    deckM: z.number().positive(),
    volumes: z.array(
      z.object({
        id: z.string(),
        role: z.enum(['tower', 'hall', 'deck', 'building']),
        /** Tower parts: what they are (the landmark is drawn part by part). */
        part: z.enum(['pyramid', 'column', 'glass', 'podium', 'roof']).optional(),
        name: z.string().optional(),
        z0: z.number(),
        z1: z.number(),
        /** Height estimated (from building:levels or a default), not tagged. */
        est: z.boolean().optional(),
        poly: Flat,
      }),
    ),
    /** Network nodes as [x, y, z, x, y, z, ...]. */
    nodes: z.array(z.number()).refine((a) => a.length % 3 === 0, 'nodes are x,y,z triples'),
    /** Nodes whose height was inferred (through steps), not anchored by tags. */
    inferred: z.array(NodeIdx).default([]),
    ways: z.array(
      z.object({
        k: WalkKind,
        n: z.array(NodeIdx).min(2),
        /** The height change across this way is inferred. */
        inf: z.literal(1).optional(),
        dir: z.enum(['up', 'down']).optional(),
      }),
    ),
    starts: z.array(z.object({ id: z.string(), name: Names, at: XY, nodes: z.array(NodeIdx).min(1) })),
    goals: z.array(z.object({ id: z.string(), name: Names, nodes: z.array(NodeIdx).min(1) })),
  })
  .refine((a) => {
    const n = a.nodes.length / 3
    const ok = (i: number) => i < n
    return a.ways.every((w) => w.n.every(ok)) && a.starts.every((s) => s.nodes.every(ok)) && a.goals.every((g) => g.nodes.every(ok)) && a.inferred.every(ok)
  }, 'a node index is out of range')
export type AccessFile = z.infer<typeof AccessFile>

export const Confidence = z.enum(['confirmed', 'likely', 'reported', 'unverified'])
export type Confidence = z.infer<typeof Confidence>

export const BlockIndexEntry = z.union([
  z.object({ hall: z.string(), area: z.string(), blocks: z.string().min(1) }),
  z.object({
    hall: z.string(),
    area: z.string(),
    block: z.string().length(1),
    from: z.number().int().min(1),
    to: z.number().int().min(1),
  }),
])
export type BlockIndexEntry = z.infer<typeof BlockIndexEntry>

export const HallUse = z.enum(['circles', 'corporate', 'cosplay', 'closed'])
export type HallUse = z.infer<typeof HallUse>

export const EventDay = z.object({
  day: z.number().int().min(1),
  date: z.string(),
  weekdayJa: z.enum(['月', '火', '水', '木', '金', '土', '日']),
})
export type EventDay = z.infer<typeof EventDay>

export const CorporateBooth = z.object({
  no: z.string(),
  name: z.string(),
  hall: z.string().nullable(),
  hallHint: z.string().optional(),
  days: z.array(z.number().int()).nullable().optional(),
  confidence: Confidence,
  source: z.string(),
  note: z.string().optional(),
})
export type CorporateBooth = z.infer<typeof CorporateBooth>

export const EventInfo = z.object({
  schema: z.literal('event/1'),
  id: z.string(),
  name: z.object({ ja: z.string(), en: z.string().optional() }),
  venue: z.string(),
  timezone: z.string(),
  checkedOn: z.string().optional(),
  days: z.array(EventDay).min(1),
  hours: z
    .array(
      z.object({
        what: z.string(),
        days: z.array(z.number().int()),
        open: z.string().nullable().optional(),
        close: z.string(),
        source: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .default([]),
  halls: z.array(z.object({ hall: z.string(), use: z.array(HallUse), note: z.string().optional() })),
  blockIndex: z.array(BlockIndexEntry),
  /** Blocks that don't exist on some days (e.g. C109 Day 3: E1 イ, E7 N/O). */
  closedBlocks: z
    .array(
      z.object({
        days: z.array(z.number().int()),
        hall: z.string(),
        area: z.string(),
        blocks: z.string().min(1),
        source: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .default([]),
  genres: z.record(z.string(), z.object({ ja: z.string(), note: z.string().optional() })).default({}),
  genrePlacement: z
    .array(z.object({ day: z.number().int(), hall: z.string(), genres: z.array(z.string()) }))
    .default([]),
  corporateBooths: z.array(CorporateBooth).default([]),
  sources: z.record(z.string(), z.string()).default({}),
})
export type EventInfo = z.infer<typeof EventInfo>

const HHMM = z.string().regex(/^[0-2][0-9]:[0-5][0-9]$/)

export const TargetKind = z.enum(['circle', 'corporate', 'cosplayer', 'area', 'other'])
export type TargetKind = z.infer<typeof TargetKind>
export const TargetStatus = z.enum(['todo', 'got', 'soldout', 'skipped'])
export type TargetStatus = z.infer<typeof TargetStatus>
export const Priority = z.union([z.literal(1), z.literal(2), z.literal(3)])
export type Priority = z.infer<typeof Priority>

export const TargetItem = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  kind: TargetKind,
  name: z.string().min(1),
  nameAlt: z.string().nullable().default(null),
  author: z.string().nullable().default(null),
  day: z.number().int().min(1).nullable().default(null),
  where: z.string().nullable().default(null),
  hall: z.string().regex(/^[EWS][0-9]$/).nullable().default(null),
  priority: Priority.default(2),
  picked: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  times: z
    .array(z.object({ start: HHMM, end: HHMM.nullable().optional(), label: z.string().optional() }))
    .default([]),
  notes: z.string().default(''),
  links: z.array(z.string()).default([]),
  budgetYen: z.number().int().min(0).nullable().default(null),
  status: TargetStatus.default('todo'),
  assignee: z.string().nullable().default(null),
  source: z
    .object({
      confidence: Confidence,
      checkedOn: z.string().optional(),
      urls: z.array(z.string()).default([]),
    })
    .optional(),
})
export type TargetItem = z.infer<typeof TargetItem>
export type TargetItemInput = z.input<typeof TargetItem>

export const TargetsFile = z.object({
  $schema: z.string().optional(),
  schema: z.literal('targets/1'),
  event: z.string().regex(/^[a-z0-9-]+$/),
  exportedAt: z.string().nullable().optional(),
  note: z.string().optional(),
  items: z.array(TargetItem),
})
export type TargetsFile = z.infer<typeof TargetsFile>

/** Baked X profile pictures for the seed's handles (D25): lower-case handle -> pbs.twimg.com URL. */
export const AvatarsFile = z.object({
  $schema: z.string().optional(),
  schema: z.literal('avatars/1'),
  event: z.string(),
  checkedOn: z.string(),
  source: z.string().optional(),
  avatars: z.record(z.string(), z.string().regex(/^https:\/\/pbs\.twimg\.com\/profile_images\/\d+\/[^/?#\s]+$/)),
})
export type AvatarsFile = z.infer<typeof AvatarsFile>

const UV = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)])

export const LayoutFile = z.object({
  $schema: z.string().optional(),
  schema: z.literal('layout/1'),
  event: z.string(),
  venue: z.string(),
  basedOn: z.string().nullable().optional(),
  hallFrames: z.record(z.string(), Frame).default({}),
  blocks: z.array(
    z.object({
      hall: z.string(),
      block: z.string().length(1),
      runs: z
        .array(z.object({ from: z.number().int().min(1), to: z.number().int().min(1), a: UV, b: UV }))
        .min(1),
    }),
  ),
  booths: z
    .array(
      z.object({
        no: z.string(),
        hall: z.string(),
        rect: z.tuple([z.number(), z.number(), z.number(), z.number()]),
      }),
    )
    .default([]),
  pois: z
    .array(
      z.object({
        id: z.string(),
        kind: z.enum(['toilet', 'exit', 'entrance', 'stairs', 'meeting', 'info', 'other']),
        label: z.string().optional(),
        hall: z.string(),
        at: UV,
      }),
    )
    .default([]),
})
export type LayoutFile = z.infer<typeof LayoutFile>

/** Human-readable list of zod issues, for import previews. */
export function formatIssues(err: z.ZodError, max = 8): string[] {
  return err.issues.slice(0, max).map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
}
