import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import { useFirstSteps } from '../../hooks/useFirstSteps'
import type { FirstStepId } from '../../lib/firstSteps'
import { formatAmount } from '../../lib/formatAmount'
import { FixedCostsModal } from '../budget/FixedCostsModal'
import { FirstStepsDone } from './FirstStepsDone'
import { FirstStepsList } from './FirstStepsList'

interface FirstStepsCardProps {
  refreshKey: number
  onAddIncome: () => void
  /** The user closed the card before finishing. */
  onDismiss: () => void
  onFinish: () => void
}

export function FirstStepsCard({ refreshKey, onAddIncome, onDismiss, onFinish }: FirstStepsCardProps) {
  const navigate = useNavigate()
  const { currency } = useAuth()
  const { steps, latestIncome, budget, hasLoaded, error, chooseCurrency } = useFirstSteps(refreshKey)
  const [showCosts, setShowCosts] = useState(false)

  if (!hasLoaded) return <div aria-hidden="true" className="glass-card rounded-2xl h-96 lg:h-68 animate-pulse" />

  const openBudget = (): void => {
    navigate('/budzet')
    window.scrollTo(0, 0)
  }

  const doneCount = steps.filter(s => s.isDone).length
  const { settings, monthlyIncome, billsCosts, totalFixedCosts } = budget
  const results: Record<FirstStepId, string> = {
    currency,
    income: latestIncome
      ? `${latestIncome.categoryName ?? 'Prihod'}, ${formatAmount(latestIncome.amount, currency)}`
      : formatAmount(settings.income_override ?? 0, currency),
    costs: `${formatAmount(totalFixedCosts, currency)} mesečno`,
    split: `Trošenje ${settings.spending_pct}%, investiranje ${settings.investing_pct}%, davanje ${settings.giving_pct}%`,
  }

  // The wrapper keeps the fixed-position modal out of the card: a size container
  // would become its containing block and trap it inside.
  return (
    <div>
      <section aria-labelledby="first-steps-title" className="@container bg-[#171b1f] border border-white/8 rounded-2xl overflow-hidden">
        {doneCount === steps.length ? (
          <FirstStepsDone left={monthlyIncome > 0 ? monthlyIncome - billsCosts : null} currency={currency} onClose={onFinish} />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 pl-4.5 @md:pl-6 pr-2 pt-3 pb-4">
              <h2 id="first-steps-title" className="font-display text-xl font-bold text-white">Prvi koraci</h2>
              <span className="text-sm text-slate-400 tabular-nums">{doneCount} od {steps.length}</span>
              <button type="button" onClick={onDismiss} aria-label="Zatvori prve korake"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                <X size={18} />
              </button>
              <p className="col-span-3 pr-3 text-sm text-slate-400">Saznaj koliko ti ostaje kad platiš sve što moraš.</p>
            </div>
            <div className="h-0.5 bg-white/8">
              <div className="h-full bg-orange-500 transition-all duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
            </div>
            <FirstStepsList steps={steps} results={results}
              onChooseCurrency={value => void chooseCurrency(value)}
              onAddIncome={onAddIncome}
              onOpenCosts={() => setShowCosts(true)}
              onOpenBudget={openBudget} />
          </>
        )}
        {error && <p role="alert" className="px-4.5 @md:px-6 py-3 border-t border-white/5 text-sm text-red-400">{error}</p>}
      </section>

      {showCosts && (
        <FixedCostsModal fixedCosts={budget.fixedCosts} currency={currency}
          onAdd={budget.addFixedCost} onUpdate={budget.updateFixedCost} onDelete={budget.deleteFixedCost}
          onClose={() => setShowCosts(false)} />
      )}
    </div>
  )
}
