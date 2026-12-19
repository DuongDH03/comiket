// Import merge (docs/DATA_FORMAT.md §5). Content comes from the incoming file;
// personal state (picked, priority, status, assignee, budget) stays local.
import type { TargetItem } from './schemas'

export type MergeReport = {
  result: TargetItem[]
  added: TargetItem[]
  changed: { before: TargetItem; after: TargetItem; fields: string[] }[]
  unchanged: number
  /** Local items not present in the import (kept). */
  localOnly: TargetItem[]
}

const PERSONAL = ['picked', 'priority', 'status', 'assignee', 'budgetYen'] as const

export type MergeMode =
  /** Re-importing a list/seed: keep my picks and ticks. */
  | 'keep-mine'
  /** Restoring my own export: the file is the truth, including ticks. */
  | 'take-theirs'

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function mergeTargets(local: readonly TargetItem[], incoming: readonly TargetItem[], mode: MergeMode = 'keep-mine'): MergeReport {
  const byId = new Map(local.map((t) => [t.id, t]))
  const seen = new Set<string>()
  const added: TargetItem[] = []
  const changed: MergeReport['changed'] = []
  let unchanged = 0
  const result: TargetItem[] = []

  for (const inc of incoming) {
    if (seen.has(inc.id)) continue // duplicate id inside the file: first wins
    seen.add(inc.id)
    const cur = byId.get(inc.id)
    if (!cur) {
      added.push(inc)
      continue
    }
    let next: TargetItem = { ...inc }
    if (mode === 'keep-mine') {
      next = { ...inc, picked: cur.picked, priority: cur.priority, assignee: cur.assignee, budgetYen: cur.budgetYen ?? inc.budgetYen }
      // status: the more advanced value wins (anything beats 'todo')
      next.status = cur.status !== 'todo' ? cur.status : inc.status
    }
    const fields = (Object.keys(next) as (keyof TargetItem)[]).filter((k) => !same(cur[k], next[k]))
    if (fields.length) changed.push({ before: cur, after: next, fields })
    else unchanged++
    byId.set(inc.id, next)
  }

  // Preserve local order, then append new ones.
  for (const t of local) result.push(byId.get(t.id)!)
  result.push(...added)
  const localOnly = local.filter((t) => !seen.has(t.id))
  return { result, added, changed, unchanged, localOnly }
}

export const personalFields = PERSONAL

/** Stable slug for ids: ascii lowercase, digits and dashes; non-ascii -> hex. */
export function slugify(s: string): string {
  const out = [...s.normalize('NFKC').toLowerCase()]
    .map((c) => (/[a-z0-9]/.test(c) ? c : /[\s\-_/.]/.test(c) ? '-' : c.codePointAt(0)!.toString(36)))
    .join('')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return out.slice(0, 60) || 'item'
}

export function uniqueId(base: string, taken: ReadonlySet<string>): string {
  let id = slugify(base)
  if (!/^[a-z0-9]/.test(id)) id = `x${id}`
  if (!taken.has(id)) return id
  for (let i = 2; ; i++) if (!taken.has(`${id}-${i}`)) return `${id}-${i}`
}
