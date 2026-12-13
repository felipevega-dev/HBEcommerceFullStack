import { afterEach, describe, expect, it } from 'vitest'
import {
  buildParcelMetrics,
  getBlueExpressConfig,
  getBlueExpressTrackingUrl,
  isBlueExpressConfigured,
  isBlueExpressCourier,
} from '../blue-express'

const ENV_KEYS = [
  'BLUE_EXPRESS_API_KEY',
  'BLUE_EXPRESS_ACCOUNT_CODE',
  'BLUE_EXPRESS_ORIGIN_COMMUNE_CODE',
  'BLUE_EXPRESS_API_BASE_URL',
] as const

describe('Blue Express shipping foundation', () => {
  afterEach(() => {
    for (const key of ENV_KEYS) {
      delete process.env[key]
    }
  })

  it('calculates physical and volumetric weight from explicit product dimensions', () => {
    const parcel = buildParcelMetrics([
      { quantity: 2, weightGrams: 500, lengthCm: 30, widthCm: 20, heightCm: 10 },
      { quantity: 1, weightGrams: 400, lengthCm: 25, widthCm: 25, heightCm: 8 },
    ])

    expect(parcel.usedFallbackDefaults).toBe(false)
    expect(parcel.physicalWeightKg).toBe(1.4)
    expect(parcel.lengthCm).toBe(30)
    expect(parcel.widthCm).toBe(25)
    expect(parcel.heightCm).toBe(28)
    // (30 * 25 * 28) / 4000 = 5.25 kg
    expect(parcel.volumetricWeightKg).toBe(5.25)
    expect(parcel.billableWeightKg).toBe(5.25)
  })

  it('uses fallback defaults when product dimensions are missing', () => {
    const parcel = buildParcelMetrics([{ quantity: 1 }])

    expect(parcel.usedFallbackDefaults).toBe(true)
    expect(parcel.physicalWeightKg).toBe(0.35)
    expect(parcel.billableWeightKg).toBeGreaterThanOrEqual(0.35)
  })

  it('detects Blue Express credentials only when all required env vars are set', () => {
    expect(isBlueExpressConfigured()).toBe(false)
    expect(getBlueExpressConfig()).toBeNull()

    process.env.BLUE_EXPRESS_API_KEY = 'secret-key'
    process.env.BLUE_EXPRESS_ACCOUNT_CODE = 'HB-001'
    process.env.BLUE_EXPRESS_ORIGIN_COMMUNE_CODE = 'SCL'

    expect(isBlueExpressConfigured()).toBe(true)
    expect(getBlueExpressConfig()).toEqual({
      apiBaseUrl: 'https://bx-api.blue.cl',
      apiKey: 'secret-key',
      accountCode: 'HB-001',
      originCommuneCode: 'SCL',
    })
  })

  it('builds a clean tracking URL for Blue Express numbers', () => {
    expect(getBlueExpressTrackingUrl(' 123456789 ')).toBe(
      'https://www.blue.cl/seguimiento/?n_seguimiento=123456789',
    )
  })

  it('matches Blue Express courier names regardless of spacing or casing', () => {
    expect(isBlueExpressCourier('Blue Express')).toBe(true)
    expect(isBlueExpressCourier('bluexpress')).toBe(true)
    expect(isBlueExpressCourier('Starken')).toBe(false)
    expect(isBlueExpressCourier(null)).toBe(false)
  })
})
