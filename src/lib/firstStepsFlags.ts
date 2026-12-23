/**
 * Choices that leave no trace in the database because they match its defaults:
 * picking RSD, and accepting the suggested split. Kept per user on this device.
 */
export type FirstStepsFlag = 'currency-chosen' | 'split-confirmed'

const keyOf = (flag: FirstStepsFlag, userId: string): string => `novcanik-${flag}-${userId}`

export function hasFirstStepsFlag(flag: FirstStepsFlag, userId: string): boolean {
  return localStorage.getItem(keyOf(flag, userId)) !== null
}

export function setFirstStepsFlag(flag: FirstStepsFlag, userId: string): void {
  localStorage.setItem(keyOf(flag, userId), '1')
}
