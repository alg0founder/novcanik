import { useCallback, type Dispatch } from 'react'

import { visibleRows, type DraftAction, type DraftState, type DraftTab } from '../../lib/bankImport/draftReducer'
import type { Category } from '../../types'
import { DraftRowItem } from './DraftRowItem'
import { DraftTabs } from './DraftTabs'
import { ImportBar } from './ImportBar'
import { UndoNotice } from './UndoNotice'

const EMPTY_TEXT: Record<DraftTab, string> = {
  all: 'Nema stavki za uvoz.',
  uncategorized: 'Sve stavke imaju kategoriju.',
  duplicates: 'Nema duplikata.',
  removed: 'Ništa nije uklonjeno.',
}

interface DraftReviewProps {
  draft: DraftState
  dispatch: Dispatch<DraftAction>
  categories: Category[]
  currency: string
  isSaving: boolean
  error: string | null
  onImport: () => void
}

export function DraftReview({ draft, dispatch, categories, currency, isSaving, error, onImport }: DraftReviewProps) {
  const rows = visibleRows(draft)
  const byType = {
    income: categories.filter(c => c.type === 'income'),
    expense: categories.filter(c => c.type === 'expense'),
  }
  const handleOpen = (tab: DraftTab): void => {
    dispatch({ type: 'openTab', tab })
    window.scrollTo(0, 0)
  }
  const handleExpire = useCallback(() => dispatch({ type: 'dismissNotice' }), [dispatch])

  return (
    <fieldset disabled={isSaving} className="min-w-0 pb-32 md:pb-20">
      <DraftTabs rows={draft.rows} current={draft.tab} onOpen={handleOpen} />
      {rows.length > 0 ? (
        <ul className="bg-[#111418] rounded-xl border border-white/5 divide-y divide-white/5">
          {rows.map(row => (
            <DraftRowItem key={row.fingerprint} row={row} categories={byType[row.type]} currency={currency} dispatch={dispatch} />
          ))}
        </ul>
      ) : (
        <p className="py-14 text-center text-sm text-slate-400 bg-[#111418] rounded-xl border border-white/5">{EMPTY_TEXT[draft.tab]}</p>
      )}
      {draft.notice && <UndoNotice notice={draft.notice} onUndo={() => dispatch({ type: 'undo' })} onExpire={handleExpire} />}
      <ImportBar rows={draft.rows} currency={currency} isSaving={isSaving} error={error} onOpen={handleOpen} onImport={onImport} />
    </fieldset>
  )
}
