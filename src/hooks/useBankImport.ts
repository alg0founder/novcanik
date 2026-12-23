import { createContext, useContext, type Dispatch } from 'react'

import type { DraftAction, DraftState } from '../lib/bankImport/draftReducer'

export interface BankImportContextType {
  /** Null while it is still being checked. */
  hasAccess: boolean | null
  draft: DraftState | null
  dispatch: Dispatch<DraftAction>
  isSaving: boolean
  saveError: string | null
  /** Saves the open draft; null when it was not saved. */
  importDraft: () => Promise<ImportResult | null>
}

export const BankImportContext = createContext<BankImportContextType | undefined>(undefined)

export function useBankImport(): BankImportContextType {
  const context = useContext(BankImportContext)
  if (!context) throw new Error('useBankImport must be used within BankImportProvider')
  return context
}

export interface ImportResult {
  count: number
  /** ISO date of the newest imported row; its month is opened after the import. */
  month: string | null
}

/** Reads the result the import page hands over through the router state. */
export function readImportResult(state: unknown): ImportResult | null {
  if (typeof state !== 'object' || state === null || !('importResult' in state)) return null
  const result = state.importResult
  if (typeof result !== 'object' || result === null || !('count' in result) || !('month' in result)) return null
  const { count, month } = result
  return typeof count === 'number' && (month === null || typeof month === 'string') ? { count, month } : null
}
