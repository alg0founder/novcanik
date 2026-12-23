import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { decodeBankFile, parseC24Csv } from './c24Csv.ts'

const HEADER = 'Transaktionstyp;Buchungsdatum;Karteneinsatz;Betrag;Zahlungsempfänger;IBAN;BIC;Verwendungszweck;Beschreibung;Kontonummer;Kontoname;Kategorie;Unterkategorie;Bargeldabhebung'
const line = (date: string, card: string, amount: string, name: string, purpose = ''): string =>
  `Kartenzahlung;${date};${card};${amount};${name};DE00;BIC;${purpose};;1;Konto;Shopping;Shopping;`
const file = (...lines: string[]): string => ['\uFEFF' + HEADER, ...lines].join('\n')

describe('parseC24Csv', () => {
  it('should use the booking date, not the card date', async () => {
    const [row] = await parseC24Csv(file(line('02.11.2026', '31.10.2026 15:14', '-18,60 €', 'Cafe')))
    assert.equal(row.date, '2026-11-02')
    assert.equal(row.amount, 18.6)
    assert.equal(row.type, 'expense')
  })

  it('should read thousands with and without a separator', async () => {
    const rows = await parseC24Csv(file(line('02.11.2026', '', '1300,00 €', 'A'), line('01.11.2026', '', '1.901,68\u00A0€', 'B')))
    assert.deepEqual(rows.map(r => [r.amount, r.type]), [[1300, 'income'], [1901.68, 'income']])
  })

  it('should keep fingerprints stable when a later export has more identical rows', async () => {
    const same = line('02.11.2026', '', '-2,00 €', 'Automat')
    const first = await parseC24Csv(file(same))
    const later = await parseC24Csv(file(same, same))
    assert.equal(new Set(later.map(r => r.fingerprint)).size, 2)
    assert.equal(later.filter(r => r.fingerprint === first[0].fingerprint).length, 1)
  })

  it('should handle quoted cells with separators and Windows line ends', async () => {
    const text = file(line('02.11.2026', '', '-2,00 €', '"A; ""B"""')).replace(/\n/g, '\r\n')
    assert.equal((await parseC24Csv(text))[0].bankName, 'A; "B"')
  })

  it('should reject the whole file when one line is unreadable', async () => {
    const good = line('02.11.2026', '', '-2,00 €', 'A')
    await assert.rejects(parseC24Csv(file(good, line('02.11.2026', '', '-2.00 €', 'B'))), /Stavka broj 2/)
    await assert.rejects(parseC24Csv(file(good, line('31.02.2026', '', '-2,00 €', 'B'))), /Stavka broj 2/)
  })

  it('should reject other files and empty exports', async () => {
    await assert.rejects(parseC24Csv('a,b\n1,2'), /nije C24 izvod/)
    await assert.rejects(parseC24Csv(HEADER), /nema nijedne stavke/)
  })
})

describe('decodeBankFile', () => {
  it('should fall back to windows-1252 when the file is not UTF-8', () => {
    assert.equal(decodeBankFile(new Uint8Array([0xe4, 0x80]).buffer), 'ä€')
  })
})
