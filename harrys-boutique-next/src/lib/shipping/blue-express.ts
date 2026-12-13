/**
 * Blue Express (cuenta empresa / ecommerce) shipping foundation.
 *
 * Centralizes package weight/volumetric calculations, configuration detection,
 * and typed contracts so checkout quoting and admin label generation can plug
 * into the official Blue Express credentials without touching order logic.
 */

export const BLUE_EXPRESS_COURIER_NAME = 'Blue Express'

/** Standard volumetric divisor in cm^3/kg used by Chilean couriers (e.g. Blue Express). */
export const DEFAULT_VOLUMETRIC_DIVISOR = 4000

/** Conservative fallback per-item parcel defaults for pet apparel when dimensions are not set yet. */
export const DEFAULT_ITEM_PARCEL_METRICS: ParcelDimensions = {
  weightGrams: 350,
  lengthCm: 25,
  widthCm: 20,
  heightCm: 6,
}

export interface ParcelDimensions {
  weightGrams: number
  lengthCm: number
  widthCm: number
  heightCm: number
}

export interface ShippingPackageItem {
  quantity: number
  weightGrams?: number | null
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
}

export interface AggregatedParcel {
  physicalWeightKg: number
  volumetricWeightKg: number
  billableWeightKg: number
  lengthCm: number
  widthCm: number
  heightCm: number
  usedFallbackDefaults: boolean
}

export interface BlueExpressConfig {
  apiBaseUrl: string
  apiKey: string
  accountCode: string
  originCommuneCode: string
}

export interface BlueExpressQuoteRequest {
  destinationCommuneCode: string
  parcel: AggregatedParcel
  declaredValueClp: number
}

export interface BlueExpressQuoteOption {
  serviceCode: string
  serviceName: string
  priceClp: number
  estimatedBusinessDays?: number
}

export function getBlueExpressConfig(): BlueExpressConfig | null {
  const apiKey = process.env.BLUE_EXPRESS_API_KEY?.trim()
  const accountCode = process.env.BLUE_EXPRESS_ACCOUNT_CODE?.trim()
  const originCommuneCode = process.env.BLUE_EXPRESS_ORIGIN_COMMUNE_CODE?.trim()
  const apiBaseUrl = process.env.BLUE_EXPRESS_API_BASE_URL?.trim() || 'https://bx-api.blue.cl'

  if (!apiKey || !accountCode || !originCommuneCode) {
    return null
  }

  return {
    apiBaseUrl,
    apiKey,
    accountCode,
    originCommuneCode,
  }
}

export function isBlueExpressConfigured(): boolean {
  return getBlueExpressConfig() !== null
}

function toPositiveNumber(
  value: number | null | undefined,
  fallback: number,
): {
  value: number
  usedFallback: boolean
} {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return { value, usedFallback: false }
  }
  return { value: fallback, usedFallback: true }
}

function roundWeightKg(kg: number): number {
  return Math.max(0.1, Math.ceil(kg * 100) / 100)
}

/**
 * Aggregates cart/order items into a single parcel estimate for courier quoting.
 * Stacks heights and keeps the largest footprint (length x width), then computes
 * both physical and volumetric weight.
 */
export function buildParcelMetrics(
  items: ShippingPackageItem[],
  volumetricDivisor = DEFAULT_VOLUMETRIC_DIVISOR,
): AggregatedParcel {
  let totalWeightGrams = 0
  let maxLengthCm = 0
  let maxWidthCm = 0
  let totalHeightCm = 0
  let usedFallbackDefaults = false

  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity))
    const weight = toPositiveNumber(item.weightGrams, DEFAULT_ITEM_PARCEL_METRICS.weightGrams)
    const length = toPositiveNumber(item.lengthCm, DEFAULT_ITEM_PARCEL_METRICS.lengthCm)
    const width = toPositiveNumber(item.widthCm, DEFAULT_ITEM_PARCEL_METRICS.widthCm)
    const height = toPositiveNumber(item.heightCm, DEFAULT_ITEM_PARCEL_METRICS.heightCm)

    if (weight.usedFallback || length.usedFallback || width.usedFallback || height.usedFallback) {
      usedFallbackDefaults = true
    }

    totalWeightGrams += weight.value * qty
    maxLengthCm = Math.max(maxLengthCm, length.value)
    maxWidthCm = Math.max(maxWidthCm, width.value)
    totalHeightCm += height.value * qty
  }

  if (items.length === 0) {
    usedFallbackDefaults = true
    totalWeightGrams = DEFAULT_ITEM_PARCEL_METRICS.weightGrams
    maxLengthCm = DEFAULT_ITEM_PARCEL_METRICS.lengthCm
    maxWidthCm = DEFAULT_ITEM_PARCEL_METRICS.widthCm
    totalHeightCm = DEFAULT_ITEM_PARCEL_METRICS.heightCm
  }

  const physicalWeightKg = roundWeightKg(totalWeightGrams / 1000)
  const volumetricWeightKg = roundWeightKg(
    (maxLengthCm * maxWidthCm * totalHeightCm) / volumetricDivisor,
  )
  const billableWeightKg = Math.max(physicalWeightKg, volumetricWeightKg)

  return {
    physicalWeightKg,
    volumetricWeightKg,
    billableWeightKg,
    lengthCm: maxLengthCm,
    widthCm: maxWidthCm,
    heightCm: totalHeightCm,
    usedFallbackDefaults,
  }
}

export function isBlueExpressCourier(courier: string | null | undefined): boolean {
  if (!courier) return false
  const normalized = courier.trim().toLowerCase().replace(/\s+/g, '')
  return normalized.includes('bluexpress') || normalized.includes('blueexpress')
}

export function getBlueExpressTrackingUrl(trackingNumber: string): string {
  return `https://www.blue.cl/seguimiento/?n_seguimiento=${encodeURIComponent(trackingNumber.trim())}`
}
