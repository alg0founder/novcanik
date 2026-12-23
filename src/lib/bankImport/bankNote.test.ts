import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { describeBankRow } from './bankNote.ts'

describe('describeBankRow', () => {
  const cases: [string, string, string][] = [
    ['Lidl', '', 'Lidl'],
    ['Hrana', 'Hrana', 'Hrana'],
    ['Fixkosten', 'Fixni računi 1/2', 'Fixkosten: Fixni računi 1/2'],
    ['PayPal Europe S.a.r.l. et Cie S.C.A', '1000000000001/PP.1093.PP/. Muster GmbH, Ihr Einkauf bei Muster GmbH', 'Muster GmbH (PayPal)'],
    ['Zalando', '1000000000002/PP.1093.PP/. Zalando SE, Ihr Einkauf bei Zalando SE', 'Zalando'],
    ['Dr. Muster', 'Rechnungsnummer: 1/2345/6', 'Dr. Muster'],
    ['Versicherung', 'Vertrag AB-1234567890              Bearb.-Nr. AB    2026-12345678', 'Versicherung'],
    ['Finanzamt', '111/2222/3333 Einkommensteuer 2024 Restbetrag', 'Finanzamt: Einkommensteuer 2024 Restbetrag'],
    ['Ana', 'Poklon na DE89 3704 0044 0532 0130 00', 'Ana: Poklon na'],
    ['Ana', 'DE89370400440532013000', 'Ana'],
    ['Firma', 'Auslagenersatz Baumarkt 10.11.26', 'Firma: Auslagenersatz Baumarkt 10.11.26'],
  ]
  for (const [name, purpose, expected] of cases) {
    it(`should write "${expected}" when the bank sends "${name}"`, () => {
      assert.equal(describeBankRow(name, purpose).bankNote, expected)
    })
  }
})
