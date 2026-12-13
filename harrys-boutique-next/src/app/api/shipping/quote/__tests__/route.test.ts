// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prisma, getRateLimitState, getPricingSettings } = vi.hoisted(() => ({
  prisma: {
    product: { findMany: vi.fn() },
  },
  getRateLimitState: vi.fn(),
  getPricingSettings: vi.fn(),
}))

vi.mock('@/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma }))
vi.mock('@/lib/rate-limiter', () => ({
  getRateLimitState,
  getClientIp: () => '203.0.113.20',
}))
vi.mock('@/lib/commerce-settings', () => ({ getPricingSettings }))

import { POST } from '../route'

const PRODUCT_ID = '5f0c2a4e-8d1b-4c3a-9e7f-112233445566'

describe('POST /api/shipping/quote', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getRateLimitState.mockResolvedValue({
      allowed: true,
      remaining: 59,
      resetAt: Date.now() + 60_000,
    })
    getPricingSettings.mockResolvedValue({
      shippingFee: 4990,
      freeShippingThreshold: 50000,
    })
  })

  it('returns parcel metrics and store shipping option for valid cart items', async () => {
    prisma.product.findMany.mockResolvedValueOnce([
      {
        id: PRODUCT_ID,
        price: 19990,
        weightGrams: 450,
        lengthCm: 28,
        widthCm: 22,
        heightCm: 8,
      },
    ])

    const req = new NextRequest('http://localhost:3000/api/shipping/quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        region: 'Región Metropolitana',
        city: 'Providencia',
        items: [{ productId: PRODUCT_ID, quantity: 2 }],
      }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.subtotal).toBe(39980)
    expect(body.parcel.physicalWeightKg).toBe(0.9)
    expect(body.parcel.usedFallbackDefaults).toBe(false)
    expect(body.options).toEqual([
      {
        serviceCode: 'STORE_STANDARD',
        serviceName: 'Envío estándar a domicilio',
        priceClp: 4990,
      },
    ])
  })

  it('returns free shipping option when subtotal meets threshold', async () => {
    prisma.product.findMany.mockResolvedValueOnce([
      {
        id: PRODUCT_ID,
        price: 30000,
        weightGrams: null,
        lengthCm: null,
        widthCm: null,
        heightCm: null,
      },
    ])

    const req = new NextRequest('http://localhost:3000/api/shipping/quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        region: 'Valparaíso',
        city: 'Viña del Mar',
        items: [{ productId: PRODUCT_ID, quantity: 2 }],
      }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.parcel.usedFallbackDefaults).toBe(true)
    expect(body.options[0].serviceCode).toBe('STORE_FREE')
    expect(body.options[0].priceClp).toBe(0)
  })

  it('rejects requests containing unavailable products', async () => {
    prisma.product.findMany.mockResolvedValueOnce([])

    const req = new NextRequest('http://localhost:3000/api/shipping/quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        region: 'Región Metropolitana',
        city: 'Las Condes',
        items: [{ productId: PRODUCT_ID, quantity: 1 }],
      }),
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})
