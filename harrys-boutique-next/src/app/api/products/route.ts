import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { revalidateCatalogCache } from '@/lib/cache'
import {
  handleApiError,
  getPagination,
  protectMutation,
  requireAdminAuth,
  validateBody,
} from '@/lib/api-utils'
import { generateSlug } from '@/lib/utils'
import { buildProductWhere, buildProductOrderBy } from '@/lib/collection-params'
import {
  getMercadoLibreValidationError,
  mergeMercadoLibreListingInput,
  MERCADO_LIBRE_LISTING_STATUSES,
} from '@/lib/mercado-libre'

const createProductSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  seoDescription: z.string().trim().max(160).nullable().optional(),
  mercadoLibreUrl: z.string().url().nullable().optional(),
  mercadoLibreItemId: z
    .string()
    .trim()
    .regex(/^MLC\d+$/i)
    .nullable()
    .optional(),
  mercadoLibreStatus: z.enum(MERCADO_LIBRE_LISTING_STATUSES).optional(),
  price: z.number().positive(),
  originalPrice: z.number().positive().optional(),
  images: z.array(z.string().url()).min(1).max(4),
  categoryId: z.string().uuid(),
  subCategory: z.string().min(1),
  colors: z.array(z.string()).min(1),
  sizes: z.array(z.string()).min(1),
  bestSeller: z.boolean().optional(),
  active: z.boolean().optional(),
  stock: z.number().int().min(0).optional(),
  weightGrams: z.number().int().positive().max(100_000).nullable().optional(),
  lengthCm: z.number().positive().max(300).nullable().optional(),
  widthCm: z.number().positive().max(300).nullable().optional(),
  heightCm: z.number().positive().max(300).nullable().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const { page, limit, skip } = getPagination(searchParams)
    const sort = searchParams.get('sort') ?? 'latest'

    const params = {
      search: searchParams.get('search') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      subCategory: searchParams.get('subCategory') ?? undefined,
      bestSeller: searchParams.get('bestSeller') ?? undefined,
      minPrice: searchParams.get('minPrice') ?? undefined,
      maxPrice: searchParams.get('maxPrice') ?? undefined,
    }

    const where = buildProductWhere(params)
    const orderBy = buildProductOrderBy(sort)

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: { category: { select: { name: true } } },
      }),
      prisma.product.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + products.length < total,
    })
  } catch (e) {
    return handleApiError(e)
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdminAuth()
  if (error) return error

  const protectionError = await protectMutation(req, {
    keyPrefix: 'admin:products:create',
    maxRequests: 30,
    windowMs: 10 * 60 * 1000,
  })
  if (protectionError) return protectionError

  const { data, error: validationError } = await validateBody(req, createProductSchema)
  if (validationError) {
    console.error('Validation error:', validationError)
    return validationError
  }

  const mercadoLibreListing = mergeMercadoLibreListingInput({}, data!)
  const mercadoLibreError = getMercadoLibreValidationError(mercadoLibreListing)
  if (mercadoLibreError) {
    return NextResponse.json({ success: false, message: mercadoLibreError }, { status: 400 })
  }

  try {
    console.log('Creating product with data:', JSON.stringify(data, null, 2))

    // Generate unique slug from name
    const baseSlug = generateSlug(data!.name)
    const existing = await prisma.product.findFirst({ where: { slug: { startsWith: baseSlug } } })
    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug

    const product = await prisma.product.create({
      data: { ...data!, ...mercadoLibreListing, slug },
    })
    revalidateCatalogCache()
    return NextResponse.json({ success: true, product }, { status: 201 })
  } catch (e) {
    console.error('Product creation error:', e)
    return handleApiError(e)
  }
}
