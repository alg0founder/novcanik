import { useCallback, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react'

import { useAuth } from '../hooks/useAuth'
import { BankImportContext, type ImportResult } from '../hooks/useBankImport'
import { fetchBankImportAccess, recheckDuplicates, saveImport } from '../lib/bankImport/api'
import { activeRows, draftReducer, rowsInTab, type DraftAction } from '../lib/bankImport/draftReducer'

const BANK_CURRENCY = '€'

/** Holds the unfinished import, so opening another page does not lose the review. */
export function BankImportProvider({ children }: { children: ReactNode }) {
  const { user, currency } = useAuth()
  const userId = user?.id
  const [hasAccess, setHasAccess] = useState<boolean | null>(null)
  const [draft, rawDispatch] = useReducer(draftReducer, null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const dispatch: Dispatch<DraftAction> = useCallback(action => {
    if (action.type === 'start') setSaveError(null)
    rawDispatch(action)
  }, [])

  // Checks access once per signed-in account.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchBankImportAccess(userId)
      .then(result => { if (!cancelled) setHasAccess(result) })
      // Offline: the feature stays hidden until the next load.
      .catch(() => { if (!cancelled) setHasAccess(false) })
    return () => { cancelled = true }
  }, [userId])

  const importDraft = async (): Promise<ImportResult | null> => {
    if (!draft || isSaving) return null
    if (currency !== BANK_CURRENCY) { setSaveError('Izvod je u evrima. Prvo u Podešavanjima izaberi valutu €.'); return null }
    setIsSaving(true)
    setSaveError(null)
    try {
      const rows = await recheckDuplicates(draft.rows)
      if (rowsInTab(rows, 'duplicates').length > 0) {
        rawDispatch({ type: 'replaceRows', rows })
        rawDispatch({ type: 'openTab', tab: 'duplicates' })
        return null
      }
      const message = await saveImport(rows)
      if (message) { setSaveError(message); return null }
      rawDispatch({ type: 'clear' })
      const imported = activeRows(rows)
      return { count: imported.length, month: imported[0]?.date ?? null }
    } catch {
      setSaveError('Uvoz nije počeo. Proveri internet i pokušaj ponovo.')
      return null
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <BankImportContext.Provider value={{ hasAccess, draft, dispatch, isSaving, saveError, importDraft }}>
      {children}
    </BankImportContext.Provider>
  )
}
