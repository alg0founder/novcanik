import type { BankRow, CategoryMemoryEntry, DraftRow, ExistingTransaction } from './types.ts'

/** Card purchases can be booked several days after the user typed them in. */
export const DUPLICATE_WINDOW_DAYS = 5

const DAY_MS = 86_400_000

function onlyCategory(entries: CategoryMemoryEntry[]): string {
  const ids = new Set(entries.map(e => e.category_id))
  return ids.size === 1 ? entries[0].category_id : ''
}

/**
 * Suggests a category from earlier choices: same note first, then same name.
 * Returns '' when nothing is known or earlier choices disagree.
 */
export function suggestCategory(row: BankRow, memory: CategoryMemoryEntry[]): string {
  const sameName = memory.filter(m => m.type === row.type && m.bank_name === row.bankName)
  const sameNote = sameName.filter(m => m.bank_note === row.bankNote)
  return onlyCategory(sameNote.length > 0 ? sameNote : sameName)
}

function dayDistance(a: string, b: string): number {
  return Math.abs(Date.parse(a) - Date.parse(b)) / DAY_MS
}

/**
 * Lists existing entries with the same amount nearby, closest first. One entry
 * may be listed for several rows: only the user knows which of them it is.
 */
export function findDuplicates(rows: BankRow[], existing: ExistingTransaction[]): Map<string, ExistingTransaction[]> {
  const matches = new Map<string, ExistingTransaction[]>()
  for (const row of rows) {
    const found = existing
      .filter(t => t.type === row.type
        && Math.round(t.amount * 100) === Math.round(row.amount * 100)
        && dayDistance(row.date, t.date) <= DUPLICATE_WINDOW_DAYS)
      .sort((a, b) => dayDistance(row.date, a.date) - dayDistance(row.date, b.date))
    if (found.length > 0) matches.set(row.fingerprint, found)
  }
  return matches
}

/** Turns bank rows into the list the user reviews. */
export function buildDraft(rows: BankRow[], memory: CategoryMemoryEntry[], existing: ExistingTransaction[]): DraftRow[] {
  const duplicates = findDuplicates(rows, existing)
  return rows.map(row => {
    const found = duplicates.get(row.fingerprint) ?? []
    return {
      ...row,
      note: row.bankNote,
      categoryId: suggestCategory(row, memory),
      filledFrom: null,
      duplicate: found[0] ?? null,
      knownEntryIds: found.map(t => t.id),
      isUndecided: found.length > 0,
      isRemoved: false,
    }
  })
}

/** Flags rows that match an entry added after the list was built; keeps earlier decisions. */
export function flagNewDuplicates(rows: DraftRow[], existing: ExistingTransaction[]): DraftRow[] {
  const duplicates = findDuplicates(rows, existing)
  return rows.map(row => {
    const added = (duplicates.get(row.fingerprint) ?? []).filter(t => !row.knownEntryIds.includes(t.id))
    if (row.isRemoved || added.length === 0) return row
    return { ...row, duplicate: added[0], isUndecided: true, knownEntryIds: [...row.knownEntryIds, ...added.map(t => t.id)] }
  })
}
