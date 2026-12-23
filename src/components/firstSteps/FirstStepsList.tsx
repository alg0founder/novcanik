import type { FirstStep, FirstStepId } from '../../lib/firstSteps'
import { FirstStepItem } from './FirstStepItem'

const CURRENCIES = [
  { value: 'RSD', label: 'Dinar' },
  { value: '€', label: 'Evro' },
  { value: '$', label: 'Dolar' },
]

const TEXT: Record<FirstStepId, { title: string; description: string }> = {
  currency: { title: 'Izaberi valutu', description: 'U njoj vidiš sve iznose.' },
  income: { title: 'Upiši prihod', description: 'Plata ili drugi novac koji ti je legao ovog meseca.' },
  costs: { title: 'Dodaj fiksne troškove', description: 'Kirija, struja, internet i sve što plaćaš svakog meseca.' },
  split: { title: 'Podeli ono što ostane', description: 'Koliko ide na trošenje, koliko na investiranje, a koliko na davanje.' },
}

interface FirstStepsListProps {
  steps: FirstStep[]
  results: Record<FirstStepId, string>
  onChooseCurrency: (value: string) => void
  onAddIncome: () => void
  onOpenCosts: () => void
  onOpenBudget: () => void
}

export function FirstStepsList({
  steps, results, onChooseCurrency, onAddIncome, onOpenCosts, onOpenBudget,
}: FirstStepsListProps) {
  const actions: Record<FirstStepId, (() => void) | undefined> = {
    currency: undefined, income: onAddIncome, costs: onOpenCosts, split: onOpenBudget,
  }

  return (
    <ol className="@4xl:grid @4xl:grid-cols-4">
      {steps.map(({ id, isDone, isCurrent }, i) => (
        <FirstStepItem key={id} number={i + 1} {...TEXT[id]} result={results[id]}
          isDone={isDone} isCurrent={isCurrent} onOpen={actions[id]}>
          {id === 'currency' && !isDone && (
            <span role="group" aria-label="Valuta" className="flex gap-2 mt-3">
              {CURRENCIES.map(c => (
                <button key={c.value} type="button" aria-label={c.label} onClick={() => onChooseCurrency(c.value)}
                  className="flex-1 @md:flex-none @md:w-18 min-h-11 rounded-[10px] border border-orange-400/55 bg-orange-500/8 hover:bg-orange-500/20 text-[15px] font-semibold text-white transition-colors">
                  {c.value}
                </button>
              ))}
            </span>
          )}
          {id === 'costs' && isDone && (
            <button type="button" onClick={onOpenCosts}
              className="block min-h-11 -mb-2.5 text-sm font-semibold text-orange-400 hover:underline">
              Dodaj još
            </button>
          )}
        </FirstStepItem>
      ))}
    </ol>
  )
}
