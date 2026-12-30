import { describe, expect, it } from 'vitest'
import { rowsToChange, selectionLabel, withSelected } from './selection'

const rows = [
  { id: 'a', status: 'todo' },
  { id: 'b', status: 'got' },
  { id: 'c', status: 'soldout' },
  { id: 'd', status: 'todo' },
] as const

describe('selection', () => {
  it('switches ids on and off without touching the old set', () => {
    const s = new Set(['a'])
    expect([...withSelected(s, ['b', 'c'], true)]).toEqual(['a', 'b', 'c'])
    expect([...withSelected(s, ['a', 'x'], false)]).toEqual([])
    expect([...s]).toEqual(['a'])
  })

  it('an action changes only selected rows that do not have the status yet', () => {
    const all = new Set(['a', 'b', 'c', 'd'])
    expect(rowsToChange(rows, all, 'got').map((r) => r.id)).toEqual(['a', 'c', 'd'])
    expect(rowsToChange(rows, all, 'todo').map((r) => r.id)).toEqual(['b', 'c'])
    expect(rowsToChange(rows, new Set(['a']), 'todo')).toEqual([])
    expect(rowsToChange(rows, new Set(), 'got')).toEqual([])
  })

  it('never acts on selected rows that are not visible', () => {
    expect(rowsToChange(rows.slice(0, 1), new Set(['a', 'c', 'd']), 'got').map((r) => r.id)).toEqual(['a'])
  })

  it('says how many are selected and how many of them are hidden', () => {
    expect(selectionLabel(0, 0)).toBe('Tap or drag')
    expect(selectionLabel(3, 0)).toBe('3 selected')
    expect(selectionLabel(0, 2)).toBe('0 selected, 2 hidden')
  })
})
