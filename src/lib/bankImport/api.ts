import { supabase } from '../supabase'
import { BankFileError, decodeBankFile, parseC24Csv } from './c24Csv'
import { buildDraft, DUPLICATE_WINDOW_DAYS, flagNewDuplicates } from './suggestions'
import type { BankRow, CategoryMemoryEntry, DraftRow, ExistingTransaction } from './types'

const PAGE_SIZE = 1000
const MAX_FILE_BYTES = 2_000_000
const MAX_ROWS = 2000
const UNIQUE_VIOLATION = '23505'

interface HandledItem {
  fingerprint: string
  transaction_id: string | null
}

interface PageResult<T> {
  data: T[] | null
  error: { message: string } | null
}

/** Reads every page: Supabase cuts a plain select at 1000 rows without an error. */
async function fetchAll<T>(getPage: (from: number, to: number) => PromiseLike<PageResult<T>>): Promise<T[]> {
  const all: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await getPage(from, from + PAGE_SIZE - 1)
    if (error) throw new Error(`bank import query failed: ${error.message}`)
    all.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) return all
  }
}

function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Whether the import is switched on for the signed-in account. */
export async function fetchBankImportAccess(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('bank_import_access').select('user_id').eq('user_id', userId).maybeSingle()
  // Hidden on error too: the button is an extra, and the database checks access again.
  return !error && data !== null
}

/** Loads what the database already knows about the period: handled lines and manual entries. */
async function fetchKnown(rows: BankRow[]): Promise<{ items: HandledItem[]; manual: ExistingTransaction[] }> {
  const from = shiftDays(rows[rows.length - 1].date, -DUPLICATE_WINDOW_DAYS)
  const to = shiftDays(rows[0].date, DUPLICATE_WINDOW_DAYS)
  const [items, transactions] = await Promise.all([
    fetchAll<HandledItem>((a, b) => supabase.from('bank_import_items')
      .select('fingerprint, transaction_id').gte('booked_on', from).lte('booked_on', to)
      .order('fingerprint').range(a, b)),
    fetchAll<ExistingTransaction>((a, b) => supabase.from('transactions')
      .select('id, date, amount, type, note').gte('date', from).lte('date', to)
      .order('id').range(a, b)),
  ])
  // Only entries typed in by hand can be duplicates of a new bank line.
  const importedIds = new Set(items.map(i => i.transaction_id))
  return { items, manual: transactions.filter(t => !importedIds.has(t.id)) }
}

/**
 * Checks the list against entries added since the file was read.
 * @returns the rows, with new possible duplicates waiting for a decision
 */
export async function recheckDuplicates(rows: DraftRow[]): Promise<DraftRow[]> {
  return flagNewDuplicates(rows, (await fetchKnown(rows)).manual)
}

/** True when every line is already stored, e.g. the reply to a finished import got lost. */
async function isFullySaved(rows: DraftRow[]): Promise<boolean> {
  try {
    const saved = new Set((await fetchKnown(rows)).items.map(i => i.fingerprint))
    return rows.every(r => saved.has(r.fingerprint))
  } catch {
    // Still offline: the caller reports the import as unfinished.
    return false
  }
}

/**
 * Reads the bank file and prepares the list for review. The file itself never
 * leaves the browser.
 */
export async function loadDraft(file: File): Promise<{ rows: DraftRow[]; skippedCount: number }> {
  if (file.size > MAX_FILE_BYTES) throw new BankFileError('Fajl je prevelik za izvod iz banke.')
  const bankRows = await parseC24Csv(decodeBankFile(await file.arrayBuffer()))
  if (bankRows.length === 0) throw new BankFileError('U izvodu nema nijedne stavke.')
  if (bankRows.length > MAX_ROWS) throw new BankFileError('Izvod ima previše stavki. Izvezi kraći period.')

  const [{ items, manual }, memory] = await Promise.all([
    fetchKnown(bankRows),
    fetchAll<CategoryMemoryEntry>((a, b) => supabase.from('bank_category_memory')
      .select('type, bank_name, bank_note, category_id')
      .order('type').order('bank_name').order('bank_note').order('category_id').range(a, b)),
  ])

  const handled = new Set(items.map(i => i.fingerprint))
  const fresh = bankRows.filter(r => !handled.has(r.fingerprint))
  if (fresh.length === 0) throw new BankFileError('Sve stavke iz ovog izvoda su već obrađene.')

  return { rows: buildDraft(fresh, memory, manual), skippedCount: bankRows.length - fresh.length }
}

/**
 * Saves the reviewed list in one database transaction.
 * @returns an error message for the UI, or null on success
 */
export async function saveImport(rows: DraftRow[]): Promise<string | null> {
  const { error } = await supabase.rpc('import_bank_transactions', {
    p_rows: rows.map(r => ({
      status: r.isRemoved ? 'removed' : 'imported',
      fingerprint: r.fingerprint,
      date: r.date,
      amount: r.amount,
      type: r.type,
      note: r.note,
      bank_name: r.bankName,
      bank_note: r.bankNote,
      category_id: r.categoryId || null,
    })),
  })
  if (!error) return null
  // No code means the reply never arrived, so the import may have gone through.
  const isUnclear = !error.code || error.code === UNIQUE_VIOLATION
  if (isUnclear && await isFullySaved(rows)) return null
  if (error.code === UNIQUE_VIOLATION) return 'Neke stavke su u međuvremenu već uvezene. Izaberi fajl ponovo.'
  return error.code
    ? 'Uvoz nije uspeo i ništa nije upisano. Pokušaj ponovo.'
    : 'Nema odgovora od servera. Pokušaj ponovo, ništa neće biti upisano dvaput.'
}
