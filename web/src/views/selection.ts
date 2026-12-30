// Select mode in My list (DESIGN §5.3): which rows are selected and what an action
// would change. Pure logic, tested in selection.test.ts; ListView owns the state.
//
// The selection is kept by id, but only rows on screen count. A row that a search,
// a filter or the collapsed Done section hides is never counted or acted on; it
// is still selected when it comes back.
import type { TargetItem, TargetStatus } from '../data/schemas'

export type Selection = ReadonlySet<string>
type StatusRow = Pick<TargetItem, 'id' | 'status'>

/** A new selection with `ids` switched on or off. */
export function withSelected(sel: Selection, ids: readonly string[], on: boolean): Selection {
  const next = new Set(sel)
  for (const id of ids) {
    if (on) next.add(id)
    else next.delete(id)
  }
  return next
}

/** Rows an action changes: the selected visible rows that don't have the status yet. */
export function rowsToChange<T extends StatusRow>(visible: readonly T[], sel: Selection, to: TargetStatus): T[] {
  return visible.filter((t) => sel.has(t.id) && t.status !== to)
}

/** The count in the select bar. `hidden` = selected rows that are not on screen now. */
export function selectionLabel(count: number, hidden: number): string {
  if (hidden > 0) return `${count} selected, ${hidden} hidden`
  return count === 0 ? 'Tap or drag' : `${count} selected`
}
