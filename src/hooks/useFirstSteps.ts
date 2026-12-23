import { useEffect, useState } from 'react'

import { supabase } from '../lib/supabase'
import { getFirstSteps, isSplitChosen, type FirstStep } from '../lib/firstSteps'
import { hasFirstStepsFlag, setFirstStepsFlag } from '../lib/firstStepsFlags'
import { useAuth } from './useAuth'
import { DEFAULT_SETTINGS, useBudzet } from './useBudzet'

interface LatestIncome {
  amount: number
  categoryName: string | null
}

interface RawIncome {
  amount: number
  categories: { name: string } | null
}

export interface FirstStepsData {
  steps: FirstStep[]
  latestIncome: LatestIncome | null
  budget: ReturnType<typeof useBudzet>
  /** False only before the first load; later refreshes keep the card on screen. */
  hasLoaded: boolean
  error: string | null
  chooseCurrency: (value: string) => Promise<void>
}

/**
 * Loads what the "Prvi koraci" card needs. Steps are derived from real data, so they
 * tick themselves no matter where in the app the user did the work.
 * @param refreshKey change it to load again
 */
export function useFirstSteps(refreshKey: number): FirstStepsData {
  const { user, currency, setCurrency } = useAuth()
  const budget = useBudzet(refreshKey)
  const [latestIncome, setLatestIncome] = useState<LatestIncome | null>(null)
  const [isIncomeLoaded, setIsIncomeLoaded] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [incomeError, setIncomeError] = useState<string | null>(null)
  const [currencyError, setCurrencyError] = useState<string | null>(null)
  const [isCurrencyChosen, setIsCurrencyChosen] = useState(
    () => !!user && hasFirstStepsFlag('currency-chosen', user.id),
  )

  // Loads the newest income from any month: the step must stay done when the month turns.
  useEffect(() => {
    if (!user) return
    let cancelled = false

    const load = async (): Promise<void> => {
      const { data, error } = await supabase
        .from('transactions')
        .select('amount, categories(name)')
        .eq('type', 'income')
        .order('created_at', { ascending: false })
        .limit(1)
      if (cancelled) return
      setIncomeError(error ? 'Greška pri učitavanju prihoda.' : null)
      if (!error) {
        // supabase-js types the joined category as an array; for this relation it is one row.
        const row = (data as unknown as RawIncome[])[0]
        setLatestIncome(row ? { amount: row.amount, categoryName: row.categories?.name ?? null } : null)
      }
      setIsIncomeLoaded(true)
    }

    void load()
    return () => { cancelled = true }
  }, [user, refreshKey])

  if (!hasLoaded && isIncomeLoaded && !budget.loading) setHasLoaded(true)

  const chooseCurrency = async (value: string): Promise<void> => {
    if (!user) return
    setCurrencyError(null)
    const { error } = await supabase.from('settings').update({ currency: value }).eq('id', user.id)
    if (error) { setCurrencyError('Valuta nije sačuvana. Pokušaj ponovo.'); return }
    setFirstStepsFlag('currency-chosen', user.id)
    setCurrency(value)
    setIsCurrencyChosen(true)
  }

  const { settings } = budget
  const steps = getFirstSteps({
    isCurrencyChosen: isCurrencyChosen || currency !== 'RSD',
    hasIncome: latestIncome !== null || settings.income_override !== null,
    hasFixedCosts: budget.fixedCosts.length > 0,
    hasSavedSplit: isSplitChosen({
      hasSavedSettings: budget.hasSavedSettings,
      isConfirmedHere: !!user && hasFirstStepsFlag('split-confirmed', user.id),
      hasIncomeOverride: settings.income_override !== null,
      isDefaultSplit: settings.spending_pct === DEFAULT_SETTINGS.spending_pct
        && settings.investing_pct === DEFAULT_SETTINGS.investing_pct
        && settings.giving_pct === DEFAULT_SETTINGS.giving_pct,
    }),
  })

  return { steps, latestIncome, budget, hasLoaded, error: budget.error ?? incomeError ?? currencyError, chooseCurrency }
}
