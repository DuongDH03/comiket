import { describe, expect, it } from 'vitest'
import { flightWords, glyphOf, placeChips, spreadChips } from './flightGlyph'

describe('flight chips (D23)', () => {
  it('say up, down, or neither when the data does not know; a lift is a lift', () => {
    expect(glyphOf({ kind: 'steps', dir: 'up' })).toBe('up')
    expect(glyphOf({ kind: 'esc', dir: 'down' })).toBe('down')
    expect(glyphOf({ kind: 'steps', dir: null })).toBe('steps')
    expect(glyphOf({ kind: 'lift', dir: 'up' })).toBe('lift')
    expect(flightWords({ n: 2, kind: 'steps', dir: null })).toBe('2: stairs, direction unknown')
    expect(flightWords({ n: 1, kind: 'esc', dir: 'up' })).toBe('1: escalator up')
  })

  it('slide apart in the strip and stay inside it', () => {
    expect(spreadChips([100, 105, 300], 320)).toEqual([100, 130, 300])
    // Crowded at the right end: pushed back left, still 30 px apart.
    expect(spreadChips([310, 315], 320)).toEqual([275, 305])
    expect(spreadChips([0], 320)).toEqual([15])
  })

  it('step down on the map when a short flight would hide the next one', () => {
    const s = 0.5
    const spots = placeChips([{ xy: [0, 0] }, { xy: [2, 1] }, { xy: [100, 0] }], s)
    expect(spots[0]).toEqual([0, 0])
    expect(spots[1]![1]).toBeGreaterThanOrEqual(21 * s)
    expect(spots[2]).toEqual([100, 0])
  })
})
