/** Shown wherever a typed amount cannot be read. */
export const AMOUNT_ERROR = 'Upiši iznos veći od nule, na primer 1500 ili 1.500,50.'

const PLAIN = /^(\d+[.,]?|\d*[.,]\d{1,2})$/
const DOT_GROUPS = /^[1-9]\d{0,2}(\.\d{3})+(,\d{0,2})?$/
const COMMA_GROUPS = /^[1-9]\d{0,2}(,\d{3})+\.\d{0,2}$/

/**
 * Reads an amount the way people in Serbia type it: "35.000" is thirty-five thousand,
 * "12,50" and "12.50" are twelve and a half. Anything ambiguous is refused, because a
 * wrong guess would be saved without anyone noticing.
 * @param raw text from an amount field
 * @returns the amount, or null when it cannot be read with certainty
 */
export function parseAmount(raw: string): number | null {
  const text = raw.replace(/\s/g, '')
  if (PLAIN.test(text)) return Number(text.replace(',', '.'))
  if (DOT_GROUPS.test(text)) return Number(text.replace(/\./g, '').replace(',', '.'))
  if (COMMA_GROUPS.test(text)) return Number(text.replace(/,/g, ''))
  return null
}
