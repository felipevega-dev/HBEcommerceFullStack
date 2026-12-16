/** Digits for wa.me, or null when the number is missing or too short to be real. */
export function normalizeWhatsAppNumber(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '')
  // Chilean mobile typed without country code, e.g. 9 1234 5678.
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`
  return digits.length >= 10 && digits.length <= 15 ? digits : null
}

export function buildWhatsAppUrl(number: string, message?: string) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}
