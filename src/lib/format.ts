const NBSP = '\u00a0'

/** "R 12 345.67", whatever the browser locale. Negative amounts get a leading minus sign. */
export function formatRand(value: number): string {
  const cents = Math.round(Math.abs(value) * 100)
  const negative = value < 0 && cents !== 0
  const whole = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  const fraction = (cents % 100).toString().padStart(2, '0')
  return `${negative ? '\u2212' : ''}R${NBSP}${whole}.${fraction}`
}

/** A plain "12345.67" for putting a calculated amount into an input. */
export function formatPlain(value: number): string {
  return value.toFixed(2)
}

/**
 * Parses an amount typed by a person. Accepts "12345.67", "12345,67",
 * "12 345.67", "12,345.67" and a leading "R". Returns undefined when the text
 * is not a number.
 */
export function parseAmount(text: string): number | undefined {
  let s = text.replace(/[\s\u00a0]/g, '').replace(/^R/i, '')
  if (s === '') return undefined
  const commas = (s.match(/,/g) ?? []).length
  if (s.includes('.')) {
    // Dot is the decimal separator; commas can only be thousands separators.
    s = s.replace(/,/g, '')
  } else if (commas === 1 && !/,\d{3}$/.test(s)) {
    // A single comma not followed by exactly three digits is a decimal comma.
    s = s.replace(',', '.')
  } else {
    s = s.replace(/,/g, '')
  }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return undefined
  const value = Number(s)
  return Number.isFinite(value) ? value : undefined
}

/** Parses a whole number such as an age. */
export function parseWhole(text: string): number | undefined {
  const s = text.trim()
  if (!/^-?\d+$/.test(s)) return undefined
  return Number(s)
}
