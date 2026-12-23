import { activeRows, rowsInTab, type DraftTab } from '../../lib/bankImport/draftReducer'
import type { DraftRow, TransactionType } from '../../lib/bankImport/types'
import { formatAmount } from '../../lib/formatAmount'
import { pluralSr } from '../../lib/pluralSr'

interface ImportBarProps {
  rows: DraftRow[]
  currency: string
  isSaving: boolean
  error: string | null
  onOpen: (tab: DraftTab) => void
  onImport: () => void
}

function sum(rows: DraftRow[], type: TransactionType): number {
  // Whole cents, so the total never shows a floating point tail.
  return rows.filter(r => r.type === type).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100
}

export function ImportBar({ rows, currency, isSaving, error, onOpen, onImport }: ImportBarProps) {
  const active = activeRows(rows)
  const duplicates = rowsInTab(rows, 'duplicates').length
  const missing = rowsInTab(rows, 'uncategorized').length
  const isReady = duplicates === 0 && missing === 0

  const left = [
    duplicates > 0 && pluralSr(duplicates, 'duplikat', 'duplikata', 'duplikata'),
    missing > 0 && pluralSr(missing, 'kategorija', 'kategorije', 'kategorija'),
  ].filter(Boolean).join(', ')

  const handleClick = (): void => {
    if (duplicates > 0) onOpen('duplicates')
    else if (missing > 0) onOpen('uncategorized')
    else onImport()
  }

  const readyLabel = active.length > 0
    ? `Uvezi ${pluralSr(active.length, 'transakciju', 'transakcije', 'transakcija')}`
    : 'Završi bez uvoza'
  const label = isSaving ? 'Uvozim...' : duplicates > 0 ? 'Proveri duplikate' : missing > 0 ? 'Izaberi kategorije' : readyLabel

  return (
    <div className="fixed z-30 inset-x-0 bottom-0 md:left-64 pb-16 md:pb-0 bg-[#111417] border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 md:px-8 pt-2 pb-3 md:py-3.5 flex flex-wrap items-center justify-between gap-x-2 md:gap-x-4 gap-y-1.5">
        {(error || left) && (
          <p role={error ? 'alert' : undefined} className={`w-full lg:w-auto lg:order-2 lg:ml-auto text-xs lg:text-sm ${error ? 'text-red-400' : 'text-slate-400'}`}>
            {error ?? `Preostalo: ${left}`}
          </p>
        )}
        <div className="flex gap-3 md:gap-7 text-xs md:text-sm text-slate-400 whitespace-nowrap">
          <span>Prihodi<b className="block text-sm md:text-base tabular-nums text-orange-400">{formatAmount(sum(active, 'income'), currency)}</b></span>
          <span>Rashodi<b className="block text-sm md:text-base tabular-nums text-red-400">{formatAmount(sum(active, 'expense'), currency)}</b></span>
        </div>
        <button
          type="button"
          onClick={handleClick}
          disabled={isSaving}
          className={`lg:order-3 min-h-11 px-3 md:px-5 rounded-xl text-sm md:text-base font-bold whitespace-nowrap transition-colors disabled:opacity-60 ${
            isReady ? 'bg-orange-500 hover:bg-orange-600 text-[#2d1600]' : 'border border-white/15 hover:bg-white/5'
          }`}
        >
          {label}
        </button>
      </div>
    </div>
  )
}
