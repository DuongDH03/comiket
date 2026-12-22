import { describe, expect, it } from 'vitest'
import seedJson from '@data/events/c109/targets.seed-day3.json'
import { bundledLayouts, model } from './bundled'
import { pointInPolygon } from './geo'
import { resolveTarget } from './resolve'
import { TargetItem, TargetsFile } from './schemas'

describe('bundled C109 layout (extracted from the official East-hall map PDFs)', () => {
  it('exists and validates', async () => {
    expect(bundledLayouts.map((l) => l.id)).toContain('c109.layout')
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    expect(layout.blocks.length).toBeGreaterThan(50)
  })

  it('only uses blocks from the event block index, with no overlapping runs', async () => {
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    for (const b of layout.blocks) {
      const inIndex = model.event.blockIndex.some(
        (e) => e.hall === b.hall && ('blocks' in e ? e.blocks.includes(b.block) : e.block === b.block),
      )
      expect(inIndex, `${b.hall} ${b.block}`).toBe(true)
      const seen = new Set<number>()
      for (const r of b.runs)
        for (let n = Math.min(r.from, r.to); n <= Math.max(r.from, r.to); n++) {
          expect(seen.has(n), `${b.block}${n} twice`).toBe(false)
          seen.add(n)
        }
    }
  })

  it('places every seed circle at an exact spot inside its hall', async () => {
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    const seed = TargetsFile.parse(seedJson)
    const circles = seed.items.filter((i) => i.kind === 'circle')
    expect(circles.length).toBe(523)
    // Halls with a traced layout (East, West 1/2) place every circle exactly; the rest
    // (South 1/2, not traced yet) fall back to the hall.
    const traced = new Set(layout.blocks.map((b) => b.hall))
    for (const c of circles) {
      const r = resolveTarget(c, model, layout)
      expect(r.warnings, c.id).toEqual([])
      if (!traced.has(r.hall!)) {
        expect(r.precision, c.id).toBe('hall')
        continue
      }
      expect(r.precision, c.id).toBe('space')
      const hall = model.halls.get(r.hall!)!
      expect(pointInPolygon(r.xy!, hall.polygon!), c.id).toBe(true)
    }
  })

  it('warns about blocks that do not exist on day 3', () => {
    const t = (where: string) => TargetItem.parse({ id: 'x', kind: 'circle', name: 'x', where })
    expect(resolveTarget(t('木東イ-12a'), model).warnings[0]).toMatch(/doesn't exist on day 3/)
    expect(resolveTarget(t('木東N-01a'), model).warnings[0]).toMatch(/doesn't exist on day 3/)
    expect(resolveTarget(t('水東N-01a'), model).warnings).toEqual([])
    expect(resolveTarget(t('木東ウ-12a'), model).warnings).toEqual([])
  })
})

describe('corporate booths (extracted from the official corporate booth pamphlet)', () => {
  it('places every seed booth target at its booth, in the hall event.json knows', async () => {
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    const seed = TargetsFile.parse(seedJson)
    const booths = seed.items.filter((i) => i.where?.includes('企業'))
    expect(booths.length).toBeGreaterThan(20)
    for (const b of booths) {
      const r = resolveTarget(b, model, layout)
      expect(r.precision, b.id).toBe('space')
      // a hall written on the item (from research) must agree with the drawn booth
      expect(r.warnings, b.id).toEqual([])
    }
    for (const eb of model.event.corporateBooths) {
      const lb = layout.booths.find((x) => x.no === eb.no)
      expect(lb, eb.no).toBeDefined()
      if (eb.hall) expect(lb!.hall, eb.no).toBe(eb.hall)
    }
  })

  it('keeps booths inside their hall frame, with no duplicates', async () => {
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    expect(new Set(layout.booths.map((b) => b.no)).size).toBe(layout.booths.length)
    for (const b of layout.booths) {
      expect(model.frameOf(b.hall, layout), b.no).toBeTruthy()
      const [u, v, w, h] = b.rect
      expect(u >= 0 && v >= 0 && u + w <= 1.0001 && v + h <= 1.0001, b.no).toBe(true)
    }
  })
})

describe('West 1/2 (extracted from the official W1-2 map PDF)', () => {
  it('has every West block in the index, and places spaces inside the L-shaped halls', async () => {
    const layout = await bundledLayouts.find((l) => l.id === 'c109.layout')!.load()
    for (const hall of ['W1', 'W2']) {
      const idx = model.event.blockIndex.find((e) => e.hall === hall && 'blocks' in e)
      const blocks = layout.blocks.filter((b) => b.hall === hall).map((b) => b.block)
      expect(new Set(blocks), hall).toEqual(new Set([...(idx && 'blocks' in idx ? idx.blocks : '')]))
    }
    const t = (where: string) => TargetItem.parse({ id: 'x', kind: 'circle', name: 'x', where, day: 3 })
    for (const where of ['西め-01a', '西め-73b', '西ふ-01a', '西む-52b', '西あ-15a', '西い-01a', '西ち-28b', '西き-52a']) {
      const r = resolveTarget(t(where), model, layout)
      expect(r.precision, where).toBe('space')
      expect(r.warnings, where).toEqual([])
      expect(pointInPolygon(r.xy!, model.halls.get(r.hall!)!.polygon!), where).toBe(true)
    }
  })

  it('warns that block き does not exist on day 2', () => {
    const t = (where: string) => TargetItem.parse({ id: 'x', kind: 'circle', name: 'x', where })
    expect(resolveTarget(t('水西き-10a'), model).warnings[0]).toMatch(/doesn't exist on day 2/)
    expect(resolveTarget(t('木西き-10a'), model).warnings).toEqual([])
  })
})
