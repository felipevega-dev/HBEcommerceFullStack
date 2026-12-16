'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useCartStore } from '@/store/cart-store'
import { toast } from 'react-toastify'
import { colorToHex, formatPrice } from '@/lib/utils'
import { ButtonWithFeedback } from '@/components/ui/button-with-feedback'
import { BrandIcon } from '@/components/ui/brand-icon'
import { trackAnalyticsEvent } from '@/lib/analytics'
import {
  MERCADO_LIBRE_AVAILABILITY_LABELS,
  isMercadoLibreListingPurchasable,
  resolveMercadoLibreListing,
  type MercadoLibreListingStatus,
} from '@/lib/mercado-libre'
import { MercadoLibreLink } from './mercado-libre-link'
import type { PricingSettings } from '@/lib/checkout'
import type { SizeGuideRow } from '@/lib/size-guide'
import { buildWhatsAppUrl } from '@/lib/whatsapp'
import { EditorialArrow } from './editorial'
import { SizeGuideDialog } from './size-guide-dialog'
import { WhatsAppIcon } from './whatsapp-button'

interface Product {
  id: string
  slug?: string
  name: string
  price: number
  originalPrice?: number | null
  description: string
  mercadoLibreUrl?: string | null
  mercadoLibreItemId?: string | null
  mercadoLibreStatus?: MercadoLibreListingStatus
  mercadoLibreAvailable?: boolean | null
  mercadoLibreSyncedAt?: string | null
  sizes: unknown
  colors: string[]
  images: string[]
  stock?: number
  variants?: { id: string; size: string; color: string; stock: number; active: boolean }[]
  ratingAverage: number
  ratingCount: number
}

const syncedAtFormatter = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Santiago',
})

const formatSyncedAt = (value: string) => syncedAtFormatter.format(new Date(value))

const stripEmoji = (text: string) =>
  text.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')

export function ProductInfo({
  product,
  categoryName,
  pricing,
  sizeGuide = [],
  whatsapp = null,
  productUrl,
}: {
  product: Product
  categoryName?: string
  pricing?: PricingSettings
  sizeGuide?: SizeGuideRow[]
  whatsapp?: string | null
  productUrl?: string
}) {
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState(product.colors[0] ?? '')
  const [quantity, setQuantity] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const [buyButtonVisible, setBuyButtonVisible] = useState(true)
  const sizesRef = useRef<HTMLDivElement>(null)
  const buyRef = useRef<HTMLDivElement>(null)
  const addItem = useCartStore((s) => s.addItem)
  const mercadoLibreListing = resolveMercadoLibreListing(product)
  const mercadoLibrePurchasable =
    mercadoLibreListing !== null &&
    isMercadoLibreListingPurchasable(mercadoLibreListing.availability)

  const sizes = Array.isArray(product.sizes) ? (product.sizes as string[]) : []
  const activeVariants = product.variants?.filter((variant) => variant.active) ?? []
  const hasVariantStock = activeVariants.length > 0
  const selectedVariant = hasVariantStock
    ? activeVariants.find(
        (variant) => variant.size === selectedSize && variant.color === (selectedColor ?? ''),
      )
    : null
  const totalStock = hasVariantStock
    ? activeVariants.reduce((sum, variant) => sum + variant.stock, 0)
    : (product.stock ?? 0)
  // Until a size is chosen there is no variant, so show the stock of the whole product.
  const selectedStock = hasVariantStock && selectedSize ? (selectedVariant?.stock ?? 0) : totalStock
  const hasStockForSize = (size: string) =>
    hasVariantStock
      ? activeVariants.some(
          (variant) =>
            variant.size === size && variant.color === (selectedColor ?? '') && variant.stock > 0,
        )
      : totalStock > 0
  const price = product.price
  const description = stripEmoji(product.description)
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  useEffect(() => {
    const item = { item_id: product.id, item_name: product.name }
    trackAnalyticsEvent('view_item', item)

    if (mercadoLibreListing) return
    trackAnalyticsEvent(
      product.mercadoLibreUrl || product.mercadoLibreItemId
        ? 'invalid_mercadolibre_link'
        : 'product_without_mercadolibre_listing',
      item,
    )
  }, [
    mercadoLibreListing,
    product.id,
    product.mercadoLibreItemId,
    product.mercadoLibreUrl,
    product.name,
  ])

  useEffect(() => {
    const target = buyRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) =>
      setBuyButtonVisible(entry.isIntersecting),
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const selectSize = (size: string) => {
    setSelectedSize(size)
    setSizeError(false)
    setQuantity(1)
    trackAnalyticsEvent('select_item_variant', {
      item_id: product.id,
      item_name: product.name,
      size,
      color: selectedColor,
    })
  }

  const handleAddToCart = async () => {
    if (sizes.length > 0 && !selectedSize) {
      setSizeError(true)
      sizesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      throw new Error('No size selected')
    }

    if (selectedStock < quantity) {
      toast.warning('No hay stock suficiente para esta talla/color')
      throw new Error('Insufficient stock')
    }

    addItem({
      productId: product.id,
      name: product.name,
      price,
      quantity,
      size: selectedSize,
      color: selectedColor,
      image: product.images[0] ?? '',
    })
  }

  const whatsappUrl =
    whatsapp &&
    buildWhatsAppUrl(
      whatsapp,
      `Hola, tengo una consulta sobre ${product.name}${productUrl ? `: ${productUrl}` : ''}`,
    )

  return (
    <div className="flex-1 space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb">
        <ol className="flex items-center gap-1 text-sm text-[var(--color-text-muted)]">
          <li>
            <Link href="/" className="hover:text-[var(--color-text-primary)] transition-colors">
              Inicio
            </Link>
          </li>
          {categoryName && (
            <>
              <li>/</li>
              <li>
                <Link
                  href={`/tienda?category=${encodeURIComponent(categoryName)}`}
                  className="hover:text-[var(--color-text-primary)] transition-colors"
                >
                  {categoryName}
                </Link>
              </li>
            </>
          )}
          <li>/</li>
          <li
            className="text-[var(--color-text-primary)] font-medium truncate max-w-[200px]"
            aria-current="page"
          >
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Name + rating */}
      <div>
        <p className="ui-eyebrow">{categoryName ?? 'Colección'}</p>
        <h1 className="ui-display mt-3 text-3xl leading-none sm:text-4xl">{product.name}</h1>
        {product.ratingCount > 0 && (
          <div className="flex items-center gap-2 mt-2">
            <div className="flex" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg
                  key={star}
                  className={`w-4 h-4 ${star <= Math.round(product.ratingAverage) ? 'text-[var(--color-gold)]' : 'text-[var(--color-border)]'}`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-sm text-[var(--color-text-muted)]">
              {product.ratingAverage.toLocaleString('es-CL', { maximumFractionDigits: 1 })} de 5 (
              {product.ratingCount} {product.ratingCount === 1 ? 'valoración' : 'valoraciones'})
            </span>
          </div>
        )}
      </div>

      {/* Price */}
      <div className="flex items-center gap-3">
        <span className="text-2xl font-medium">${price.toLocaleString('es-CL')}</span>
        {product.originalPrice && product.originalPrice > price && (
          <>
            <span className="text-lg text-[var(--color-text-muted)] line-through">
              ${product.originalPrice.toLocaleString('es-CL')}
            </span>
            <span className="text-sm bg-[var(--color-accent-light)] text-[var(--color-accent-dark)] px-2 py-0.5 rounded-full font-medium">
              -{Math.round((1 - price / product.originalPrice) * 100)}%
            </span>
          </>
        )}
      </div>
      {mercadoLibreListing && (
        <p className="-mt-2 text-xs text-[var(--color-text-muted)]">
          {mercadoLibreListing.syncedAt
            ? `Precio sincronizado con Mercado Libre el ${formatSyncedAt(mercadoLibreListing.syncedAt)}.`
            : 'Precio referencial. Confirma el precio vigente en la publicación oficial.'}
        </p>
      )}

      {/* Stock indicator */}
      {!mercadoLibreListing && product.stock !== undefined && (
        <div className="flex items-center gap-2 text-sm">
          {selectedStock === 0 ? (
            <span className="text-[var(--color-error)] font-medium">Sin stock</span>
          ) : selectedStock <= 5 ? (
            <span className="text-[var(--color-warning)] font-medium">
              ¡Últimas {selectedStock} unidades!
            </span>
          ) : (
            <span className="text-[var(--color-success)] font-medium flex items-center gap-1">
              <BrandIcon name="check" className="h-4 w-4" />
              En stock
            </span>
          )}
        </div>
      )}

      {/* Colors */}
      {!mercadoLibreListing && product.colors.length > 0 && (
        <div>
          <p className="text-sm font-medium mb-3">
            Color: <span className="font-normal">{selectedColor}</span>
          </p>
          <div className="flex gap-2 flex-wrap">
            {product.colors.map((color) => {
              const colorHasStock =
                !hasVariantStock ||
                activeVariants.some((variant) => variant.color === color && variant.stock > 0)

              return (
                <button
                  key={color}
                  onClick={() => {
                    setSelectedColor(color)
                    setSelectedSize('')
                    setQuantity(1)
                    trackAnalyticsEvent('select_item_variant', {
                      item_id: product.id,
                      item_name: product.name,
                      color,
                    })
                  }}
                  disabled={!colorHasStock}
                  type="button"
                  title={color}
                  aria-label={`Color ${color}`}
                  aria-pressed={selectedColor === color}
                  className={`h-10 w-10 rounded-full border-2 transition-all disabled:cursor-not-allowed disabled:opacity-40 ${selectedColor === color ? 'border-[var(--color-gold)] scale-110' : 'border-[var(--color-stitch-line)] hover:border-[var(--color-dashed)]'}`}
                  style={{ backgroundColor: colorToHex(color) }}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Sizes */}
      {!mercadoLibreListing && sizes.length > 0 && (
        <div ref={sizesRef}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Selecciona una talla</p>
            {sizeGuide.length > 0 && (
              <SizeGuideDialog
                rows={sizeGuide}
                availableSizes={sizes.filter(hasStockForSize)}
                onSelect={selectSize}
              />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const sizeHasStock = hasStockForSize(size)

              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={selectedSize === size}
                  onClick={() => selectSize(size)}
                  disabled={!sizeHasStock}
                  className={`min-h-11 min-w-11 px-4 py-2 rounded-lg border text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${selectedSize === size ? 'border-[var(--color-gold)] bg-[var(--color-gold)] text-white' : 'border-[var(--color-stitch-line)] hover:border-[var(--color-dashed)]'}`}
                >
                  {size}
                </button>
              )
            })}
          </div>
          {sizeError && (
            <p role="alert" className="mt-2 text-sm font-medium text-[var(--color-error)]">
              Elige una talla para continuar.
            </p>
          )}
        </div>
      )}

      {/* Quantity */}
      {!mercadoLibreListing && totalStock > 0 && (
        <div>
          <p className="text-sm font-medium mb-3">Cantidad</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-stitch-line)] text-lg hover:bg-[var(--color-panel-soft)] disabled:opacity-40"
              aria-label="Disminuir cantidad"
              disabled={quantity <= 1}
            >
              −
            </button>
            <span className="w-8 text-center font-medium tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(selectedStock || q + 1, q + 1))}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-stitch-line)] text-lg hover:bg-[var(--color-panel-soft)] disabled:opacity-40"
              aria-label="Aumentar cantidad"
              disabled={selectedStock > 0 && quantity >= selectedStock}
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* A valid Mercado Libre URL is the exclusive purchase channel for this product. */}
      {mercadoLibreListing && (
        <div className="rounded-[1.25rem] border border-[var(--color-ml-border)] bg-[var(--color-ml-bg)] p-4">
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            Compra y pago mediante Mercado Libre
          </p>
          <p className="mt-1 text-xs leading-5 text-[var(--color-text-secondary)]">
            Precio, disponibilidad, talla, color, cantidad, protección y despacho se confirman
            directamente en la publicación oficial.
          </p>
          {mercadoLibrePurchasable ? (
            <>
              <MercadoLibreLink
                href={mercadoLibreListing.url}
                itemId={mercadoLibreListing.itemId}
                productId={product.id}
                productName={product.name}
                productSlug={product.slug}
                location="product_page"
                className="ui-button ui-button-ml mt-3 w-full justify-center"
              >
                Comprar en Mercado Libre
              </MercadoLibreLink>
              <p className="mt-2 text-center text-[11px] text-[var(--color-text-muted)]">
                Selecciona las variantes disponibles directamente en Mercado Libre.
              </p>
            </>
          ) : (
            <>
              <span
                aria-disabled="true"
                className="ui-button ui-button-ml mt-3 w-full cursor-not-allowed justify-center opacity-60"
              >
                {MERCADO_LIBRE_AVAILABILITY_LABELS[mercadoLibreListing.availability]}
              </span>
              <p className="mt-2 text-center text-[11px] text-[var(--color-text-muted)]">
                {mercadoLibreListing.availability === 'sold_out'
                  ? 'Sin stock en Mercado Libre por ahora. Escríbenos si quieres que te avisemos.'
                  : 'La publicación no está activa en Mercado Libre por ahora. Escríbenos si te interesa este producto.'}
              </p>
            </>
          )}
        </div>
      )}

      {/* Add to cart */}
      {!mercadoLibreListing && (
        <div ref={buyRef} className="space-y-3">
          {selectedStock === 0 ? (
            <>
              <button
                type="button"
                disabled
                className="ui-button ui-button-secondary w-full cursor-not-allowed opacity-55"
              >
                Agotado
              </button>
              {!whatsappUrl && (
                <Link
                  href={`/contact?asunto=${encodeURIComponent(`Avísenme cuando vuelva: ${product.name}`)}`}
                  className="ui-button ui-button-primary w-full"
                >
                  Pedir que me avisen
                </Link>
              )}
            </>
          ) : (
            <ButtonWithFeedback
              onClick={handleAddToCart}
              variant="primary"
              size="lg"
              className="ui-button ui-button-primary w-full"
            >
              Añadir al carrito
            </ButtonWithFeedback>
          )}
          {pricing && (
            <p className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
              <BrandIcon name="shipping" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {pricing.shippingFee === 0
                  ? 'Envío gratis a todo Chile.'
                  : `Envío a todo Chile por ${formatPrice(pricing.shippingFee)}${pricing.freeShippingThreshold > 0 ? `, gratis desde ${formatPrice(pricing.freeShippingThreshold)}` : ''}.`}
              </span>
            </p>
          )}
        </div>
      )}

      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ui-button ui-button-secondary w-full justify-center gap-2"
        >
          <WhatsAppIcon className="h-5 w-5 text-[#128c4b]" />
          Consultar por WhatsApp
        </a>
      )}

      {/* Features */}
      <div className="space-y-2 border-t border-[var(--color-stitch-line)] pt-4 text-sm text-[var(--color-text-secondary)]">
        <p className="flex items-center gap-2">
          <BrandIcon name="check" className="h-4 w-4" />
          Hecho a mano en Chile
        </p>
        {mercadoLibreListing ? (
          <>
            <p className="flex items-center gap-2">
              <BrandIcon name="check" className="h-4 w-4" />
              Pago protegido mediante Mercado Libre
            </p>
            <p className="flex items-center gap-2">
              <BrandIcon name="check" className="h-4 w-4" />
              Despacho y devoluciones según la publicación oficial
            </p>
          </>
        ) : (
          <p className="flex items-center gap-2">
            <BrandIcon name="check" className="h-4 w-4" />
            Retracto de 10 días en productos estándar
          </p>
        )}
      </div>

      <div className="border-t border-[var(--color-stitch-line)] pt-5">
        <h2 className="font-semibold">Descripción</h2>
        <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>

      <div className="rounded-[1.25rem] border border-[var(--color-stitch-line)] bg-[var(--color-panel)] px-5 py-4">
        <h2 className="ui-display text-xl leading-none">¿Lo quieres a medida?</h2>
        <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">
          Podemos revisar un nombre bordado, otra talla o un conjunto coordinado.
        </p>
        <Link
          href="/contact?asunto=Personalizaci%C3%B3n"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-gold-dark)] hover:text-[var(--color-ink)]"
        >
          Pedir algo a medida
          <EditorialArrow className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Mobile buy bar, shown once the main button scrolls out of view */}
      {!mercadoLibreListing && totalStock > 0 && !buyButtonVisible && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[var(--color-stitch-line)] bg-[var(--color-surface)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[var(--shadow-hover)] lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{product.name}</p>
            <p className="text-sm font-semibold">
              {formatPrice(price)}
              {selectedSize && ` · Talla ${selectedSize}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAddToCart().catch(() => undefined)}
            className="ui-button ui-button-primary shrink-0"
          >
            {sizes.length > 0 && !selectedSize ? 'Elegir talla' : 'Añadir'}
          </button>
        </div>
      )}
    </div>
  )
}
