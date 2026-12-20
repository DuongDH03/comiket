import { describe, expect, it } from 'vitest'
import { autoScrollStep, beginStroke, createOverlay, indexAtY, moveStroke, strokeChanged, strokeValueAt } from './stroke'

const F = false
const T = true

describe('stroke', () => {
  it('the press flips the first row and sets the value', () => {
    const s = beginStroke([F, F, T], 0)
    expect(s.value).toBe(true)
    expect(strokeChanged(s)).toEqual([0])
    expect(beginStroke([F, F, T], 2).value).toBe(false)
  })

  it('a stroke over 8 rows sets all 8, skipping rows already at the value', () => {
    const before = [F, F, T, F, F, F, F, F, F, F]
    let s = beginStroke(before, 0)
    const entered: number[] = []
    for (let i = 1; i <= 7; i++) {
      const r = moveStroke(s, i)
      s = r.stroke
      entered.push(...r.entered)
    }
    expect(entered).toEqual([1, 3, 4, 5, 6, 7])
    expect(strokeChanged(s)).toEqual([0, 1, 3, 4, 5, 6, 7])
    for (let i = 0; i <= 7; i++) expect(strokeValueAt(s, i)).toBe(true)
    expect(strokeValueAt(s, 8)).toBe(false)
  })

  it('a jump fills every row in between, in finger order', () => {
    const s = beginStroke([F, F, F, F, F, F], 1)
    const r = moveStroke(s, 5)
    expect(r.entered).toEqual([2, 3, 4, 5])
    const up = moveStroke(s, 0)
    expect(up.entered).toEqual([0])
  })

  it('a stroke that starts on a set row clears', () => {
    const s0 = beginStroke([T, T, F, T], 0)
    expect(s0.value).toBe(false)
    const s = moveStroke(s0, 3).stroke
    expect(strokeChanged(s)).toEqual([0, 1, 3])
    expect([0, 1, 2, 3].map((i) => strokeValueAt(s, i))).toEqual([F, F, F, F])
  })

  it('dragging back restores rows to how they were before the stroke', () => {
    const before = [F, T, F, F, F, F]
    let s = moveStroke(beginStroke(before, 0), 5).stroke
    const back = moveStroke(s, 2)
    expect(back.left).toEqual([5, 4, 3])
    s = back.stroke
    expect([0, 1, 2, 3, 4, 5].map((i) => strokeValueAt(s, i))).toEqual([T, T, T, F, F, F])
    // Back to the anchor: only the anchor stays flipped.
    s = moveStroke(s, 0).stroke
    expect(strokeChanged(s)).toEqual([0])
  })

  it('crossing over the anchor applies above and restores below', () => {
    let s = beginStroke([F, F, F, F, F], 2)
    s = moveStroke(s, 4).stroke
    const r = moveStroke(s, 0)
    expect(r.entered).toEqual([1, 0])
    expect(r.left).toEqual([4, 3])
    expect(strokeChanged(r.stroke)).toEqual([0, 1, 2])
  })

  it('clamps the finger to the rows', () => {
    const s = moveStroke(beginStroke([F, F, F], 1), 99).stroke
    expect(s.current).toBe(2)
    expect(moveStroke(s, -5).stroke.current).toBe(0)
  })
})

describe('indexAtY', () => {
  // rows 66 high from y=100, with a 50 px section header gap before row 3
  const tops = [100, 166, 232, 348, 414]
  const topOf = (i: number) => tops[i] ?? 0
  it('finds the row under the finger', () => {
    expect(indexAtY(5, topOf, 120)).toBe(0)
    expect(indexAtY(5, topOf, 166)).toBe(1)
    expect(indexAtY(5, topOf, 300)).toBe(2) // in the gap: the row above
    expect(indexAtY(5, topOf, 420)).toBe(4)
    expect(indexAtY(5, topOf, 9999)).toBe(4)
    expect(indexAtY(5, topOf, 0)).toBe(0)
  })
})

describe('autoScrollStep', () => {
  it('scrolls only near the edges, faster deeper in', () => {
    expect(autoScrollStep(300, 100, 600)).toBe(0)
    expect(autoScrollStep(150, 100, 600)).toBeLessThan(0)
    expect(autoScrollStep(120, 100, 600)).toBeLessThan(autoScrollStep(150, 100, 600))
    expect(autoScrollStep(20, 100, 600)).toBe(-20)
    expect(autoScrollStep(560, 100, 600)).toBeGreaterThan(0)
    expect(autoScrollStep(700, 100, 600)).toBe(20)
  })
})

describe('overlay', () => {
  it('notifies only on change', () => {
    const o = createOverlay()
    let n = 0
    const off = o.subscribe(() => n++)
    o.set('a', true)
    o.set('b', true)
    expect(o.get('a')).toBe(true)
    expect(n).toBe(0)
    o.flush()
    o.flush()
    expect(n).toBe(1)
    o.set('a', true)
    o.flush()
    expect(n).toBe(1)
    o.set('a', undefined)
    expect(o.get('a')).toBeUndefined()
    o.flush()
    expect(n).toBe(2)
    o.clear()
    o.clear()
    expect(n).toBe(3)
    off()
    o.set('c', true)
    o.flush()
    expect(n).toBe(3)
  })
})
