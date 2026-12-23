import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { draftReducer, rowsInTab, visibleRows, type DraftAction, type DraftState } from './draftReducer.ts'
import { buildDraft, findDuplicates, flagNewDuplicates, suggestCategory } from './suggestions.ts'
import type { BankRow, CategoryMemoryEntry, ExistingTransaction } from './types.ts'

const bank = (fingerprint: string, bankNote: string, values: Partial<BankRow> = {}): BankRow => ({
  fingerprint, date: '2026-12-10', amount: 10, type: 'expense', bankName: bankNote.split(':')[0], bankNote, ...values,
})
const mem = (bank_note: string, category_id: string): CategoryMemoryEntry => ({
  type: 'expense', bank_name: bank_note.split(':')[0], bank_note, category_id,
})
const entry = (id: string, date: string, amount = 10): ExistingTransaction => ({ id, date, amount, type: 'expense', note: null })

describe('suggestCategory', () => {
  it('should prefer the same note over the same name', () => {
    assert.equal(suggestCategory(bank('1', 'Ana: Davanje'), [mem('Ana: Davanje', 'd'), mem('Ana: Investiranje', 'i')]), 'd')
  })
  it('should use the name when every earlier choice agrees', () => {
    assert.equal(suggestCategory(bank('1', 'Fix: 3/3'), [mem('Fix: 1/2', 'r'), mem('Fix: Kredit', 'r')]), 'r')
  })
  it('should not guess when earlier choices disagree', () => {
    assert.equal(suggestCategory(bank('1', 'Amazon'), [mem('Amazon', 'a'), mem('Amazon', 'b')]), '')
  })
  it('should not mix income and expense', () => {
    assert.equal(suggestCategory(bank('1', 'Lidl', { type: 'income' }), [mem('Lidl', 'h')]), '')
  })
})

describe('findDuplicates', () => {
  it('should ask about every row the entry could belong to', () => {
    const rows = [bank('doner', 'Doner', { date: '2026-12-12' }), bank('cafe', 'Cafe')]
    assert.deepEqual([...findDuplicates(rows, [entry('t', '2026-12-10')]).keys()], ['doner', 'cafe'])
  })
  it('should list the closest entry first', () => {
    const found = findDuplicates([bank('1', 'Lidl')], [entry('far', '2026-12-06'), entry('near', '2026-12-11')])
    assert.deepEqual(found.get('1')?.map(t => t.id), ['near', 'far'])
  })
  it('should ignore entries outside the window or with another amount', () => {
    assert.equal(findDuplicates([bank('1', 'Lidl')], [entry('a', '2026-12-04'), entry('b', '2026-12-10', 10.01)]).size, 0)
  })
})

describe('flagNewDuplicates', () => {
  it('should flag an entry added later and keep earlier decisions', () => {
    const [row] = buildDraft([bank('1', 'Lidl')], [], [entry('old', '2026-12-10')])
    const decided = { ...row, isUndecided: false }
    assert.equal(flagNewDuplicates([decided], [entry('old', '2026-12-10')])[0].isUndecided, false)
    const [flagged] = flagNewDuplicates([decided], [entry('old', '2026-12-10'), entry('new', '2026-12-09')])
    assert.equal(flagged.isUndecided, true)
    assert.equal(flagged.duplicate?.id, 'new')
  })
})

describe('draftReducer', () => {
  const run = (...actions: DraftAction[]): DraftState => {
    const rows = buildDraft([bank('1', 'Lidl'), bank('2', 'Lidl'), bank('3', 'Shell')], [], [entry('t', '2026-12-10')])
    const start: DraftAction = { type: 'start', rows, skippedCount: 0 }
    const state = [start, ...actions].reduce<DraftState | null>(draftReducer, null)
    assert.ok(state)
    return state
  }
  const pick: DraftAction = { type: 'setCategory', fingerprint: '1', categoryId: 'h', categoryName: 'Hrana' }

  it('should fill the same category for rows with the same note', () => {
    assert.deepEqual(run(pick).rows.map(r => r.categoryId), ['h', 'h', ''])
  })
  it('should correct auto-filled rows together with the row that filled them', () => {
    const state = run(pick, { ...pick, categoryId: 'k', categoryName: 'Kupovina' })
    assert.deepEqual(state.rows.map(r => r.categoryId), ['k', 'k', ''])
  })
  it('should leave a row chosen by hand alone', () => {
    const state = run(pick, { ...pick, fingerprint: '2', categoryId: 'x' }, { ...pick, categoryId: 'k' })
    assert.deepEqual(state.rows.map(r => r.categoryId), ['k', 'x', ''])
  })
  it('should clear a category that was deleted or has the other type', () => {
    const drop = (type: 'income' | 'expense'): DraftAction => ({ type: 'dropMissingCategories', categories: [{ id: 'h', type }] })
    assert.equal(run(pick, drop('expense')).rows[0].categoryId, 'h')
    assert.equal(run(pick, drop('income')).rows[0].categoryId, '')
  })
  it('should undo only the announced action', () => {
    const state = run({ type: 'remove', fingerprint: '3' }, { type: 'setNote', fingerprint: '1', note: 'x' }, { type: 'undo' })
    assert.equal(state.rows[2].isRemoved, false)
    assert.equal(state.rows[0].note, 'x')
  })
  it('should keep a solved row visible until the tab is opened again', () => {
    const state = run({ type: 'openTab', tab: 'uncategorized' }, pick)
    assert.equal(rowsInTab(state.rows, 'uncategorized').length, 1)
    assert.equal(visibleRows(state).length, 3)
  })
  it('should leave the duplicate decision to the user', () => {
    assert.equal(rowsInTab(run().rows, 'duplicates').length, 3)
    assert.equal(rowsInTab(run({ type: 'keep', fingerprint: '1' }).rows, 'duplicates').length, 2)
  })
})
