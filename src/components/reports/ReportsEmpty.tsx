import { Plus } from 'lucide-react'

interface ReportsEmptyProps {
  onAdd: () => void
}

/** Shown instead of empty charts until the account has its first transaction. */
export function ReportsEmpty({ onAdd }: ReportsEmptyProps) {
  return (
    <section className="bg-[#111418] rounded-xl px-6 py-12 border border-white/5 flex flex-col items-center text-center">
      <h2 className="text-lg font-bold text-white mb-1.5">Ovde vidiš gde ti odlazi novac</h2>
      <p className="text-sm text-slate-400 mb-6">
        Čim upišeš prvu transakciju, pojaviće se grafikon po mesecima i po kategorijama.
      </p>
      <button type="button" onClick={onAdd}
        className="flex items-center gap-2 min-h-11 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 text-[#2d1600] text-sm font-bold transition-colors">
        <Plus size={16} />
        Dodaj transakciju
      </button>
    </section>
  )
}
