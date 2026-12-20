// Drag-to-paint over a column of toggles (the List's star / tick column, DESIGN §5.3).
// The press on the first toggle flips it and sets the stroke's value; every row
// between that anchor and the finger gets the same value; rows the finger leaves
// again go back to how they were before the stroke. Pure logic, tested in
// stroke.test.ts; ListView owns the pointer events and the store commit.

export type Stroke = {
  /** Each row's value before the stroke, in visual (DOM) order. */
  readonly before: readonly boolean[]
  /** Index of the row the stroke started on. */
  readonly anchor: number
  /** Index of the row under the finger now. */
  readonly current: number
  /** What the stroke sets: the opposite of the anchor's value before. */
  readonly value: boolean
}

export function beginStroke(before: readonly boolean[], anchor: number): Stroke {
  return { before, anchor, current: anchor, value: !before[anchor] }
}

/** Rows the stroke covers right now, inclusive, low to high. */
export function strokeRange(s: Stroke): [number, number] {
  return s.anchor <= s.current ? [s.anchor, s.current] : [s.current, s.anchor]
}

/** Indices the stroke changes right now (covered and not already at the stroke's value). */
export function strokeChanged(s: Stroke): number[] {
  const [lo, hi] = strokeRange(s)
  const out: number[] = []
  for (let i = lo; i <= hi; i++) if (s.before[i] !== s.value) out.push(i)
  return out
}

/** The value row `i` shows during the stroke. */
export function strokeValueAt(s: Stroke, i: number): boolean {
  const [lo, hi] = strokeRange(s)
  return i >= lo && i <= hi ? s.value : (s.before[i] ?? false)
}

/**
 * Move the finger to row `index`. Returns the new stroke plus the rows that just
 * took the stroke's value (`entered`, in the order the finger reached them) and
 * the rows that went back to their value before the stroke (`left`).
 */
export function moveStroke(s: Stroke, index: number): { stroke: Stroke; entered: number[]; left: number[] } {
  const n = s.before.length
  const to = Math.max(0, Math.min(n - 1, index))
  if (to === s.current) return { stroke: s, entered: [], left: [] }
  const next: Stroke = { ...s, current: to }
  const [lo0, hi0] = strokeRange(s)
  const [lo1, hi1] = strokeRange(next)
  const inOld = (i: number) => i >= lo0 && i <= hi0
  const inNew = (i: number) => i >= lo1 && i <= hi1
  const entered: number[] = []
  const left: number[] = []
  // Walk from the old finger row to the new one, so `entered` follows the finger.
  const step = to > s.current ? 1 : -1
  for (let i = s.current; i !== to + step; i += step) {
    if (s.before[i] === s.value) continue
    if (inNew(i) && !inOld(i)) entered.push(i)
    else if (inOld(i) && !inNew(i)) left.push(i)
  }
  return { stroke: next, entered, left }
}

/**
 * The row under `y`: the last row whose top is at or above `y` (rows are in
 * visual order, so their tops only grow). Above the first row gives 0.
 */
export function indexAtY(count: number, topOf: (i: number) => number, y: number): number {
  let lo = 0
  let hi = count - 1
  let found = 0
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (topOf(mid) <= y) {
      found = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return found
}

/**
 * Auto-scroll step in px per frame while the finger is held near the top or
 * bottom edge of the visible rows: negative scrolls up, 0 means outside the
 * zones. It grows with the depth into the zone and caps past the edge.
 */
export function autoScrollStep(y: number, top: number, bottom: number, zone = 56, max = 20): number {
  if (bottom - top < zone * 2) zone = Math.max(8, (bottom - top) / 3)
  const up = top + zone - y
  if (up > 0) return -Math.round(2 + (max - 2) * Math.min(1, up / zone))
  const down = y - (bottom - zone)
  if (down > 0) return Math.round(2 + (max - 2) * Math.min(1, down / zone))
  return 0
}

/**
 * Per-row overrides shown while a stroke is live, read by each row through
 * useSyncExternalStore, so only the rows whose value changes re-render (the
 * list can hold 229 rows). The store itself is written once, at the end.
 */
export type Overlay = {
  get: (id: string) => boolean | undefined
  /** Stage a value (undefined drops the override); rows see it on `flush`. */
  set: (id: string, value: boolean | undefined) => void
  /** Tell the rows, once, if anything changed since the last flush. */
  flush: () => void
  clear: () => void
  subscribe: (fn: () => void) => () => void
}

export function createOverlay(): Overlay {
  const values = new Map<string, boolean>()
  const subs = new Set<() => void>()
  let dirty = false
  const emit = () => {
    dirty = false
    subs.forEach((fn) => fn())
  }
  return {
    get: (id) => values.get(id),
    set(id, value) {
      if (values.get(id) === value) return
      if (value === undefined) values.delete(id)
      else values.set(id, value)
      dirty = true
    },
    flush() {
      if (dirty) emit()
    },
    clear() {
      if (!values.size && !dirty) return
      values.clear()
      emit()
    },
    subscribe(fn) {
      subs.add(fn)
      return () => {
        subs.delete(fn)
      }
    },
  }
}
