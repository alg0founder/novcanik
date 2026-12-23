import { Check } from 'lucide-react'

import { formatAmount } from '../../lib/formatAmount'

interface FirstStepsDoneProps {
  /** This month's income minus bills, or null when there is no income this month. */
  left: number | null
  currency: string
  onClose: () => void
}

export function FirstStepsDone({ left, currency, onClose }: FirstStepsDoneProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 px-4.5 @md:px-6 py-5">
      <span className="w-10 h-10 rounded-full bg-green-400/15 text-green-400 flex items-center justify-center shrink-0">
        <Check size={20} aria-hidden="true" />
      </span>
      <div className="flex-1 basis-55">
        <h2 id="first-steps-title" className="font-display text-lg font-semibold text-white">Sve je spremno</h2>
        {left !== null && (
          <p className="text-sm text-slate-300">
            {left >= 0 ? 'Kad platiš račune, ostaje ti ' : 'Računi su ti ovog meseca veći od prihoda za '}
            <strong className="text-white">{formatAmount(Math.abs(left), currency)}</strong>
            {left >= 0 ? ' ovog meseca.' : '.'}
          </p>
        )}
        <p className="text-sm text-slate-400">
          Fiksne troškove i podelu menjaš u Budžetu, a valutu i kategorije u Podešavanjima.
        </p>
      </div>
      <button type="button" onClick={onClose}
        className="w-full @md:w-auto min-h-11 px-6 rounded-xl border border-white/15 hover:bg-white/5 text-sm font-bold text-[#e1e2e7] transition-colors">
        U redu
      </button>
    </div>
  )
}
