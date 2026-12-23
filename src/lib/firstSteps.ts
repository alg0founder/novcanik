export type FirstStepId = 'currency' | 'income' | 'costs' | 'split'

export interface FirstStepsInput {
  isCurrencyChosen: boolean
  hasIncome: boolean
  hasFixedCosts: boolean
  hasSavedSplit: boolean
}

interface SavedSplit {
  /** Whether the account has a saved budget row at all. */
  hasSavedSettings: boolean
  isConfirmedHere: boolean
  hasIncomeOverride: boolean
  isDefaultSplit: boolean
}

/**
 * Tells a chosen split from one that was only written along with a typed-in income:
 * both live in the same database row, so the row alone proves nothing.
 */
export function isSplitChosen(saved: SavedSplit): boolean {
  if (saved.isConfirmedHere) return true
  return saved.hasSavedSettings && (!saved.hasIncomeOverride || !saved.isDefaultSplit)
}

export interface FirstStep {
  id: FirstStepId
  isDone: boolean
  /** The first unfinished step; exactly one, or none when all are done. */
  isCurrent: boolean
}

/**
 * Decides which first steps are done and which one comes next.
 * An entered income also settles the currency: the amount was typed in the one shown.
 * @param input what the account already contains
 * @returns the four steps in display order
 */
export function getFirstSteps(input: FirstStepsInput): FirstStep[] {
  const done: [FirstStepId, boolean][] = [
    ['currency', input.isCurrencyChosen || input.hasIncome],
    ['income', input.hasIncome],
    ['costs', input.hasFixedCosts],
    ['split', input.hasSavedSplit],
  ]
  const current = done.findIndex(([, isDone]) => !isDone)
  return done.map(([id, isDone], i) => ({ id, isDone, isCurrent: i === current }))
}
