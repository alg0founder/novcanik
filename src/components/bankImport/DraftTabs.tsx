import { rowsInTab, type DraftTab } from '../../lib/bankImport/draftReducer'
import type { DraftRow } from '../../lib/bankImport/types'

const TABS: { id: DraftTab; label: string; isTodo: boolean }[] = [
  { id: 'all', label: 'Za uvoz', isTodo: false },
  { id: 'uncategorized', label: 'Bez kategorije', isTodo: true },
  { id: 'duplicates', label: 'Mogući duplikati', isTodo: true },
  { id: 'removed', label: 'Uklonjeno', isTodo: false },
]

interface DraftTabsProps {
  rows: DraftRow[]
  current: DraftTab
  onOpen: (tab: DraftTab) => void
}

export function DraftTabs({ rows, current, onOpen }: DraftTabsProps) {
  return (
    <div className="flex gap-1 p-1 mb-3.5 rounded-xl bg-[#1a1f24]">
      {TABS.map(({ id, label, isTodo }) => {
        const count = rowsInTab(rows, id).length
        return (
          <button
            key={id}
            type="button"
            aria-pressed={current === id}
            onClick={() => onOpen(id)}
            className={`flex-1 min-w-0 min-h-13 md:min-h-11 px-0.5 rounded-lg flex flex-col md:flex-row items-center justify-center md:gap-2 text-xs md:text-sm leading-tight font-medium transition-colors ${
              current === id ? 'bg-[#2a3138] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>{label}</span>
            <b className={`text-base md:text-sm tabular-nums ${isTodo && count > 0 ? 'text-orange-400' : ''}`}>{count}</b>
          </button>
        )
      })}
    </div>
  )
}
