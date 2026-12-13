import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { enforceRateLimit, handleApiError, validateBody } from '@/lib/api-utils'
import { calculateShippingForSubtotal } from '@/lib/checkout'
import { getPricingSettings } from '@/lib/commerce-settings'
import {
  BLUE_EXPRESS_COURIER_NAME,
  buildParcelMetrics,
  isBlueExpressConfigured,
  type BlueExpressQuoteOption,
} from '@/lib/shipping/blue-express'

const quoteItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive().max(99),
})

const shippingQuoteSchema = z.object({
  region: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  items: z.array(quoteItemSchema).min(1).max(50),
})

export async function POST(req: NextRequest) {
  const rateLimitError = await enforceRateLimit(req, {
    keyPrefix: 'shipping:quote',
    maxRequests: 60,
    windowMs: 10 * 60 * 1000,
  })
  if (rateLimitError) return rateLimitError

  const { data, error: validationError } = await validateBody(req, shippingQuoteSchema)
  if (validationError) return validationError

  try {
    const productIds = Array.from(new Set(data!.items.map((item) => item.productId)))
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, active: true },
      select: {
        id: true,
        price: true,
        weightGrams: true,
        lengthCm: true,
        widthCm: true,
        heightCm: true,
      },
    })

    const productById = new Map(products.map((product) => [product.id, product]))
    if (productById.size !== productIds.length) {
      return NextResponse.json(
        { success: false, message: 'Uno de los productos ya no está disponible' },
        { status: 400 },
      )
    }

    let subtotal = 0
    const packageItems = data!.items.map((item) => {
      const product = productById.get(item.productId)!
      subtotal += Number(product.price) * item.quantity

      return {
        quantity: item.quantity,
        weightGrams: product.weightGrams,
        lengthCm: product.lengthCm ? Number(product.lengthCm) : null,
        widthCm: product.widthCm ? Number(product.widthCm) : null,
        heightCm: product.heightCm ? Number(product.heightCm) : null,
      }
    })

    const parcel = buildParcelMetrics(packageItems)
    const pricingSettings = await getPricingSettings()
    const fallbackFee = calculateShippingForSubtotal(subtotal, pricingSettings)

    // Blue Express live tariff lookup will plug in here once empresa API credentials
    // and commune codes are provisioned; until then we return the store's configured rate.
    const blueExpressConfigured = isBlueExpressConfigured()
    const options: BlueExpressQuoteOption[] = [
      {
        serviceCode: fallbackFee === 0 ? 'STORE_FREE' : 'STORE_STANDARD',
        serviceName:
          fallbackFee === 0
            ? 'Envío gratis'
            : blueExpressConfigured
              ? `${BLUE_EXPRESS_COURIER_NAME} (tarifa estimada)`
              : 'Envío estándar a domicilio',
        priceClp: fallbackFee,
      },
    ]

    return NextResponse.json({
      success: true,
      provider: blueExpressConfigured ? 'blue_express_fallback' : 'store_default',
      destination: {
        region: data!.region,
        city: data!.city,
      },
      subtotal,
      parcel,
      options,
    })
  } catch (e) {
    return handleApiError(e)
  }
}
