const PAYPAL_PURPOSE = /^\d+\/PP\.\d+\.PP\/\.\s*(.+?),\s*Ihr Einkauf/i
const SHORT_DATE = /^\d{1,2}\.\d{1,2}\.\d{2,4}$/
const MIN_REFERENCE_DIGITS = 5
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g
const LABELS = new Set(['rechnungsnummer', 'vertrag', 'vertragsnummer', 'kundennummer', 'bearb.-nr', 'nr', 'referenz'])

/** Collapses spaces and removes account numbers, which must never be stored. */
function squash(text: string): string {
  return text.replace(/\s+/g, ' ').replace(IBAN, '').replace(/ {2,}/g, ' ').trim()
}

function isReference(word: string): boolean {
  if (SHORT_DATE.test(word)) return false
  return word.replace(/\D/g, '').length >= MIN_REFERENCE_DIGITS
}

/** Drops invoice and contract numbers; returns '' when nothing readable is left. */
function readablePurpose(purpose: string): string {
  const words = squash(purpose).split(' ')
    .filter(w => !isReference(w) && !LABELS.has(w.toLowerCase().replace(/[:.]+$/, '')))
  return words.some(w => /\p{L}{3,}/u.test(w)) ? words.join(' ') : ''
}

/**
 * Builds the name and the note shown for a bank row.
 * PayPal hides the shop in the purpose text, so the shop becomes the name.
 */
export function describeBankRow(recipient: string, purpose: string): { bankName: string; bankNote: string } {
  const name = squash(recipient) || 'Bez naziva'
  const shop = PAYPAL_PURPOSE.exec(squash(purpose))?.[1]

  if (shop) {
    const label = /^paypal\b/i.test(name) ? `${shop} (PayPal)` : name
    return { bankName: label, bankNote: label }
  }

  const text = readablePurpose(purpose)
  const isRepeat = text.toLowerCase() === name.toLowerCase()
  return { bankName: name, bankNote: (text && !isRepeat ? `${name}: ${text}` : name).slice(0, 500) }
}
