import type { Dispatch } from 'react'
import { Undo2, X } from 'lucide-react'

import { formatAmount } from '../../lib/formatAmount'
import type { DraftAction } from '../../lib/bankImport/draftReducer'
import type { DraftRow, ExistingTransaction } from '../../lib/bankImport/types'
import type { Category } from '../../types'
import { CategoryDropdown } from '../transactions/CategoryDropdown'
import { NoteField } from './NoteField'

const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec']
const ICON_BUTTON = 'w-11 h-11 grid place-items-center rounded-lg text-slate-400 transition-colors'
const CHOICE_BUTTON = 'flex-1 min-h-11 px-3.5 rounded-xl border border-white/15 text-sm font-semibold whitespace-nowrap hover:bg-white/5 transition-colors'

function formatDay(date: string): string {
  return `${Number(date.slice(8, 10))}. ${MONTHS_SHORT[Number(date.slice(5, 7)) - 1]}`
}

interface DuplicateChoiceProps {
  duplicate: ExistingTransaction
  currency: string
  onSkip: () => void
  onKeep: () => void
}

function DuplicateChoice({ duplicate, currency, onSkip, onKeep }: DuplicateChoiceProps) {
  const name = duplicate.note ? `„${duplicate.note}“` : 'bez opisa'
  return (
    <div className="mt-2.5 mr-1.5 lg:mt-0.5 lg:mb-2 lg:ml-20 p-3 md:py-2 md:pr-2 rounded-xl bg-white/[0.04] flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm text-slate-300">
      <span>Već je uneto: {formatDay(duplicate.date)}, {name}, {formatAmount(duplicate.amount, currency)}</span>
      <span className="flex gap-2 shrink-0">
        <button type="button" onClick={onSkip} className={CHOICE_BUTTON}>Ne uvozi</button>
        <button type="button" onClick={onKeep} className={CHOICE_BUTTON}>Ipak uvezi</button>
      </span>
    </div>
  )
}

interface DraftRowItemProps {
  row: DraftRow
  /** Categories of the same type as the row. */
  categories: Category[]
  currency: string
  dispatch: Dispatch<DraftAction>
}

export function DraftRowItem({ row, categories, currency, dispatch }: DraftRowItemProps) {
  const { fingerprint } = row
  const isIncome = row.type === 'income'

  const handleCategory = (categoryId: string): void => {
    const categoryName = categories.find(c => c.id === categoryId)?.name ?? ''
    dispatch({ type: 'setCategory', fingerprint, categoryId, categoryName })
  }

  return (
    <li className="py-2.5 pl-3.5 pr-2 lg:py-2 lg:pl-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_2.75rem] lg:grid-cols-[4rem_minmax(0,1fr)_13rem_8rem_2.75rem] gap-x-2 gap-y-1 lg:gap-4 items-start lg:items-center">
        <div className="col-start-1 row-start-1 lg:col-start-2 min-w-0">
          {row.isRemoved
            ? <p className="py-2.5 text-sm font-medium text-slate-400 break-words">{row.note || 'Bez opisa'}</p>
            : <NoteField value={row.note} onChange={note => dispatch({ type: 'setNote', fingerprint, note })} />}
        </div>
        <div className="col-span-3 row-start-2 flex items-center justify-between gap-4 pr-2 lg:contents">
          <div className={`flex-1 max-w-xs lg:max-w-none lg:col-start-3 lg:row-start-1 ${row.isRemoved ? 'hidden' : ''}`}>
            <CategoryDropdown
              categories={categories}
              value={row.categoryId}
              onChange={handleCategory}
              isFloating
              hasNoneOption={false}
              placeholder="Izaberi kategoriju"
              ariaLabel={`Kategorija za ${row.note || 'stavku bez opisa'}`}
            />
          </div>
          <span className="shrink-0 text-sm text-slate-400 whitespace-nowrap lg:col-start-1 lg:row-start-1">{formatDay(row.date)}</span>
        </div>
        <span className={`col-start-2 row-start-1 pt-2.5 lg:pt-0 lg:col-start-4 text-right text-[15px] font-bold tabular-nums whitespace-nowrap ${
          isIncome ? 'text-orange-400' : 'text-red-400'} ${row.isRemoved ? 'opacity-60' : ''}`}>
          {isIncome ? '+' : '-'}{formatAmount(row.amount, currency)}
        </span>
        <div className="col-start-3 row-start-1 lg:col-start-5">
          {row.isRemoved ? (
            <button type="button" title="Vrati" aria-label={`Vrati: ${row.note}`} onClick={() => dispatch({ type: 'restore', fingerprint })} className={`${ICON_BUTTON} hover:text-orange-400 hover:bg-orange-500/10`}>
              <Undo2 size={18} />
            </button>
          ) : (
            <button type="button" title="Ukloni" aria-label={`Ukloni: ${row.note}`} onClick={() => dispatch({ type: 'remove', fingerprint })} className={`${ICON_BUTTON} hover:text-red-400 hover:bg-red-500/10`}>
              <X size={18} />
            </button>
          )}
        </div>
      </div>
      {row.duplicate && row.isUndecided && !row.isRemoved && (
        <DuplicateChoice
          duplicate={row.duplicate}
          currency={currency}
          onSkip={() => dispatch({ type: 'remove', fingerprint })}
          onKeep={() => dispatch({ type: 'keep', fingerprint })}
        />
      )}
    </li>
  )
}
