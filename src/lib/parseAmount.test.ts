import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { parseAmount } from './parseAmount.ts'

const check = (cases: [string, number | null][]): void => {
  for (const [text, expected] of cases) assert.equal(parseAmount(text), expected, `"${text}"`)
}

describe('parseAmount', () => {
  it('should treat a dot before three digits as a thousands separator', () => {
    check([['35.000', 35000], ['1.234.567', 1234567], ['1.850,50', 1850.5], ['120.000,5', 120000.5]])
  })
  it('should read plain and decimal amounts', () => {
    check([['35000', 35000], ['12,50', 12.5], ['12.50', 12.5], ['12.5', 12.5], ['0,99', 0.99], ['0', 0], [',5', 0.5]])
  })
  it('should ignore spaces and an unfinished decimal part', () => {
    check([[' 35 000 ', 35000], ['35000,', 35000], ['1.500,', 1500]])
  })
  it('should read the English format when both separators make it certain', () => {
    check([['1,850.50', 1850.5]])
  })
  it('should refuse text that is unclear or not an amount', () => {
    check([['', null], ['abc', null], ['12a', null], ['-5', null], ['1,234', null], ['0.500', null], ['1.23.456', null], ['1.2345', null], ['.', null], ['1e5', null]])
  })
  it('should read back what the edit form fills in from a saved amount', () => {
    for (const saved of [0.5, 7.9, 1234.56, 35000]) assert.equal(parseAmount(String(saved)), saved)
  })
})
