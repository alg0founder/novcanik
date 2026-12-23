import { describeBankRow } from './bankNote.ts'
import type { BankRow } from './types.ts'

const COLUMNS = ['Buchungsdatum', 'Karteneinsatz', 'Betrag', 'Zahlungsempfänger', 'Verwendungszweck', 'Beschreibung'] as const
type Column = typeof COLUMNS[number]
type RawRow = Record<Column, string>

/** Error whose message is safe and meaningful to show to the user. */
export class BankFileError extends Error {}

/** Decodes the export; C24 writes UTF-8, the fallback covers a file re-saved in Excel. */
export function decodeBankFile(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    return new TextDecoder('windows-1252').decode(buffer)
  }
}

/** Splits semicolon-separated text into cells, honouring quoted cells. */
function splitCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let isQuoted = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (isQuoted) {
      if (ch !== '"') cell += ch
      else if (text[i + 1] === '"') { cell += '"'; i++ }
      else isQuoted = false
    } else if (ch === '"' && cell === '') isQuoted = true
    else if (ch === ';') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (ch !== '\r') cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim()))
}

function readRows(text: string): RawRow[] {
  const [header = [], ...body] = splitCsv(text.replace(/^\uFEFF/, ''))
  const index = COLUMNS.map(name => header.findIndex(h => h.trim() === name))
  if (index.includes(-1)) {
    throw new BankFileError('Ovo nije C24 izvod u formatu CSV (Semikolon-separiert).')
  }
  if (body.length === 0) throw new BankFileError('U izvodu nema nijedne stavke.')
  // Every column name is assigned by the map above, so the record is complete.
  return body.map(cells => Object.fromEntries(COLUMNS.map((name, i) => [name, (cells[index[i]] ?? '').trim()])) as RawRow)
}

function parseDate(value: string): string | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
  if (!m) return null
  const iso = `${m[3]}-${m[2]}-${m[1]}`
  const parsed = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(iso) ? iso : null
}

function parseAmount(value: string): number | null {
  const plain = value.replace(/[\s\u00A0\u202F]/g, '').replace('\u2212', '-')
  const m = /^([+-]?)(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})€$/.exec(plain)
  if (!m) return null
  const amount = Number(`${m[2].replace(/\./g, '')}.${m[3]}`)
  return m[1] === '-' ? -amount : amount
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Parses a C24 export into bank rows, newest first as in the file.
 * Any unreadable line rejects the whole file: a skipped line would make the
 * month wrong without anyone noticing.
 */
export async function parseC24Csv(text: string): Promise<BankRow[]> {
  const raw = readRows(text)
  const seen = new Map<string, number>()
  const result: BankRow[] = []

  // Oldest first, so the counter of identical rows stays the same when a later
  // export has more rows on top. The bank gives no transaction id.
  for (let i = raw.length - 1; i >= 0; i--) {
    const row = raw[i]
    const date = parseDate(row.Buchungsdatum)
    const amount = parseAmount(row.Betrag)
    if (date === null || amount === null) {
      throw new BankFileError(`Stavka broj ${i + 1} u izvodu nema čitljiv datum ili iznos. Ništa nije učitano.`)
    }
    // Zero lines are card checks; no money moved.
    if (amount === 0) continue

    const key = JSON.stringify([date, row.Karteneinsatz, amount, row.Zahlungsempfänger, row.Verwendungszweck, row.Beschreibung])
    const occurrence = seen.get(key) ?? 0
    seen.set(key, occurrence + 1)

    result.push({
      fingerprint: await sha256(`${key}#${occurrence}`),
      date,
      amount: Math.abs(amount),
      type: amount > 0 ? 'income' : 'expense',
      ...describeBankRow(row.Zahlungsempfänger, row.Verwendungszweck),
    })
  }
  return result.reverse().sort((a, b) => b.date.localeCompare(a.date))
}
