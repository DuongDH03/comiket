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
    expect(circles.length).toBe(49)
    for (const c of circles) {
      const r = resolveTarget(c, model, layout)
      expect(r.precision, c.id).toBe('space')
      expect(r.warnings, c.id).toEqual([])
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
