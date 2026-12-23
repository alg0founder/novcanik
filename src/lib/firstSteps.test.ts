import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { getFirstSteps, isSplitChosen, type FirstStepsInput } from './firstSteps.ts'

const NEW: FirstStepsInput = { isCurrencyChosen: false, hasIncome: false, hasFixedCosts: false, hasSavedSplit: false }
const done = (input: Partial<FirstStepsInput>): string[] =>
  getFirstSteps({ ...NEW, ...input }).filter(s => s.isDone).map(s => s.id)
const current = (input: Partial<FirstStepsInput>): string | undefined =>
  getFirstSteps({ ...NEW, ...input }).find(s => s.isCurrent)?.id

describe('getFirstSteps', () => {
  it('should start with the currency when the account is empty', () => {
    assert.deepEqual(done({}), [])
    assert.equal(current({}), 'currency')
  })
  it('should settle the currency when an income was entered first', () => {
    assert.deepEqual(done({ hasIncome: true }), ['currency', 'income'])
    assert.equal(current({ hasIncome: true }), 'costs')
  })
  it('should point to the first gap when steps are done out of order', () => {
    assert.equal(current({ isCurrencyChosen: true, hasFixedCosts: true }), 'income')
  })
  it('should have no current step when everything is done', () => {
    assert.equal(current({ hasIncome: true, hasFixedCosts: true, hasSavedSplit: true }), undefined)
  })
})

describe('isSplitChosen', () => {
  const saved = { hasSavedSettings: true, isConfirmedHere: false, hasIncomeOverride: false, isDefaultSplit: true }
  it('should not count a row written only because an income was typed in', () => {
    assert.equal(isSplitChosen({ ...saved, hasIncomeOverride: true }), false)
  })
  it('should count a changed split even next to a typed-in income', () => {
    assert.equal(isSplitChosen({ ...saved, hasIncomeOverride: true, isDefaultSplit: false }), true)
  })
  it('should count the suggested split once it was confirmed', () => {
    assert.equal(isSplitChosen({ ...saved, hasIncomeOverride: true, isConfirmedHere: true }), true)
    assert.equal(isSplitChosen(saved), true)
  })
  it('should not count an account without a saved budget', () => {
    assert.equal(isSplitChosen({ ...saved, hasSavedSettings: false }), false)
  })
})
