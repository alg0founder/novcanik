import { pluralSr } from '../pluralSr.ts'
import type { DraftRow, TransactionType } from './types.ts'

export type DraftTab = 'all' | 'uncategorized' | 'duplicates' | 'removed'

interface Patch {
  fingerprint: string
  values: Partial<Pick<DraftRow, 'categoryId' | 'filledFrom' | 'isRemoved' | 'isUndecided'>>
}

export interface DraftNotice {
  text: string
  undo: Patch[]
}

export interface DraftState {
  rows: DraftRow[]
  /** Rows of this file that were handled in an earlier import. */
  skippedCount: number
  tab: DraftTab
  /** Rows pinned to a to-do tab, so a row does not vanish the moment it is solved. */
  pinned: string[]
  notice: DraftNotice | null
}

export type DraftAction =
  | { type: 'start'; rows: DraftRow[]; skippedCount: number }
  | { type: 'openTab'; tab: DraftTab }
  | { type: 'setNote'; fingerprint: string; note: string }
  | { type: 'setCategory'; fingerprint: string; categoryId: string; categoryName: string }
  | { type: 'replaceRows'; rows: DraftRow[] }
  | { type: 'dropMissingCategories'; categories: { id: string; type: TransactionType }[] }
  | { type: 'remove' | 'restore' | 'keep'; fingerprint: string }
  | { type: 'undo' | 'dismissNotice' | 'clear' }

export const activeRows = (rows: DraftRow[]): DraftRow[] => rows.filter(r => !r.isRemoved)

/** Rows that belong to a tab right now, regardless of pinning. */
export function rowsInTab(rows: DraftRow[], tab: DraftTab): DraftRow[] {
  if (tab === 'removed') return rows.filter(r => r.isRemoved)
  if (tab === 'uncategorized') return activeRows(rows).filter(r => !r.categoryId)
  if (tab === 'duplicates') return activeRows(rows).filter(r => r.isUndecided)
  return activeRows(rows)
}

/** Rows to render: to-do tabs keep solved rows until the tab is opened again. */
export function visibleRows({ rows, tab, pinned }: DraftState): DraftRow[] {
  if (tab === 'all' || tab === 'removed') return rowsInTab(rows, tab)
  return activeRows(rows).filter(r => pinned.includes(r.fingerprint))
}

function applyPatches(rows: DraftRow[], patches: Patch[]): DraftRow[] {
  const byId = new Map(patches.map(p => [p.fingerprint, p.values]))
  return rows.map(r => byId.has(r.fingerprint) ? { ...r, ...byId.get(r.fingerprint) } : r)
}

function setCategory(state: DraftState, action: Extract<DraftAction, { type: 'setCategory' }>): DraftState {
  const target = state.rows.find(r => r.fingerprint === action.fingerprint)
  if (!target) return state

  const alike = activeRows(state.rows).filter(r =>
    r !== target && (!r.categoryId || r.filledFrom === target.fingerprint) && r.type === target.type && r.bankNote === target.bankNote)
  const changed = [target, ...alike]
  const rows = applyPatches(state.rows, changed.map(r => ({
    fingerprint: r.fingerprint,
    values: { categoryId: action.categoryId, filledFrom: r === target ? null : target.fingerprint },
  })))
  if (alike.length === 0) return { ...state, rows, notice: null }

  return {
    ...state,
    rows,
    notice: {
      text: `${action.categoryName}: upisano i za još ${pluralSr(alike.length, 'stavku', 'stavke', 'stavki')} „${target.bankNote}“.`,
      undo: changed.map(r => ({ fingerprint: r.fingerprint, values: { categoryId: r.categoryId, filledFrom: r.filledFrom } })),
    },
  }
}

/** Clears categories deleted elsewhere in the app; the database would reject them. */
function dropMissing(state: DraftState, categories: { id: string; type: TransactionType }[]): DraftState {
  const isMissing = (r: DraftRow): boolean =>
    r.categoryId !== '' && !categories.some(c => c.id === r.categoryId && c.type === r.type)
  if (!state.rows.some(isMissing)) return state
  return { ...state, notice: null, rows: state.rows.map(r => isMissing(r) ? { ...r, categoryId: '', filledFrom: null } : r) }
}

export function draftReducer(state: DraftState | null, action: DraftAction): DraftState | null {
  if (action.type === 'start') {
    return { rows: action.rows, skippedCount: action.skippedCount, tab: 'all', pinned: [], notice: null }
  }
  if (!state || action.type === 'clear') return null

  switch (action.type) {
    case 'openTab':
      return { ...state, tab: action.tab, pinned: rowsInTab(state.rows, action.tab).map(r => r.fingerprint) }
    case 'setNote':
      return { ...state, rows: state.rows.map(r => r.fingerprint === action.fingerprint ? { ...r, note: action.note } : r) }
    case 'setCategory':
      return setCategory(state, action)
    case 'replaceRows':
      return { ...state, notice: null, rows: action.rows }
    case 'dropMissingCategories':
      return dropMissing(state, action.categories)
    case 'remove':
      return {
        ...state,
        rows: applyPatches(state.rows, [{ fingerprint: action.fingerprint, values: { isRemoved: true } }]),
        notice: { text: 'Stavka je uklonjena.', undo: [{ fingerprint: action.fingerprint, values: { isRemoved: false } }] },
      }
    case 'restore':
      return { ...state, notice: null, rows: applyPatches(state.rows, [{ fingerprint: action.fingerprint, values: { isRemoved: false } }]) }
    case 'keep':
      return {
        ...state,
        rows: applyPatches(state.rows, [{ fingerprint: action.fingerprint, values: { isUndecided: false } }]),
        notice: { text: 'Stavka ostaje za uvoz.', undo: [{ fingerprint: action.fingerprint, values: { isUndecided: true } }] },
      }
    case 'undo':
      return { ...state, notice: null, rows: applyPatches(state.rows, state.notice?.undo ?? []) }
    case 'dismissNotice':
      return { ...state, notice: null }
  }
}
