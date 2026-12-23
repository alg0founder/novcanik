export type TransactionType = 'income' | 'expense'

/** One booked line of the bank export, reduced to what the app needs (no IBAN). */
export interface BankRow {
  fingerprint: string
  /** Booking date (Buchungsdatum), ISO format. */
  date: string
  /** Always positive; the sign lives in `type`. */
  amount: number
  type: TransactionType
  /** Readable counterparty name, used as the fallback key for category memory. */
  bankName: string
  /** Name plus the purpose when it says something; default for the note field. */
  bankNote: string
}

export interface CategoryMemoryEntry {
  type: TransactionType
  bank_name: string
  bank_note: string
  category_id: string
}

export interface ExistingTransaction {
  id: string
  date: string
  amount: number
  type: TransactionType
  note: string | null
}

export interface DraftRow extends BankRow {
  note: string
  categoryId: string
  /** Row whose choice filled this category in, so a correction there reaches this row. */
  filledFrom: string | null
  duplicate: ExistingTransaction | null
  /** Every existing entry already shown to or checked for the user. */
  knownEntryIds: string[]
  /** True while the user has not decided whether the possible duplicate is imported. */
  isUndecided: boolean
  isRemoved: boolean
}
