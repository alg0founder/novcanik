interface SplitSaveBarProps {
  /** Percentage of the remainder that no slider has taken. */
  unallocated: number
  isSaving: boolean
  onSave: () => void
}

/** Lets a new user confirm the split, including the suggested one, and go back to the first steps. */
export function SplitSaveBar({ unallocated, isSaving, onSave }: SplitSaveBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 bg-[#111418] rounded-xl border border-white/5">
      <p role="status" className="text-sm text-slate-400">
        {unallocated > 0 ? `Neraspoređeno: ${unallocated}% od ostatka` : 'Sve je raspoređeno.'}
      </p>
      <button type="button" onClick={onSave} disabled={isSaving}
        className="min-h-11 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-[#2d1600] text-sm font-bold transition-colors">
        {isSaving ? 'Čuvanje...' : 'Sačuvaj podelu'}
      </button>
    </div>
  )
}
