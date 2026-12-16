import { describe, expect, it } from 'vitest'
import { parseSizeGuide, recommendSize } from '../size-guide'
import { normalizeWhatsAppNumber } from '../whatsapp'

const rows = parseSizeGuide(
  'Talla; cuello; pecho; largo\nM; 28-32; 40-46; 32\nS; 24-28; 34-40; 27\n\nL; 32-36',
)

describe('size guide', () => {
  it('reads one size per line and skips headers and incomplete lines', () => {
    expect(rows).toEqual([
      { size: 'M', neck: '28-32', chest: '40-46', back: '32' },
      { size: 'S', neck: '24-28', chest: '34-40', back: '27' },
    ])
    expect(parseSizeGuide('')).toEqual([])
  })

  it('recommends the smallest size that fits every measurement', () => {
    expect(recommendSize(rows, { chest: 38 })).toBe('S')
    expect(recommendSize(rows, { chest: 38, neck: 30 })).toBe('M')
    expect(recommendSize(rows, { chest: 60 })).toBeNull()
    expect(recommendSize(rows, {})).toBeNull()
  })
})

describe('normalizeWhatsAppNumber', () => {
  it('accepts Chilean numbers with or without country code and rejects partial ones', () => {
    expect(normalizeWhatsAppNumber('+56 9 1234 5678')).toBe('56912345678')
    expect(normalizeWhatsAppNumber('9 1234 5678')).toBe('56912345678')
    expect(normalizeWhatsAppNumber('1234')).toBeNull()
    expect(normalizeWhatsAppNumber('')).toBeNull()
  })
})
