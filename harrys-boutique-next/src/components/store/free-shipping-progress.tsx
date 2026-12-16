import type { PricingSettings } from '@/lib/checkout'
import { formatPrice } from '@/lib/utils'

export function FreeShippingProgress({
  subtotal,
  pricing,
}: {
  subtotal: number
  pricing: PricingSettings
}) {
  const goal = pricing.freeShippingThreshold
  if (goal <= 0 || pricing.shippingFee <= 0) return null

  const missing = goal - subtotal
  const percent = Math.min(100, Math.round((subtotal / goal) * 100))

  return (
    <div className="rounded-lg border border-[var(--color-stitch-line)] bg-[var(--color-panel-soft)] p-3">
      <p className="text-xs leading-5 text-[var(--color-text-primary)]">
        {missing > 0 ? (
          <>
            Te faltan <strong>{formatPrice(missing)}</strong> para el envío gratis.
          </>
        ) : (
          <strong>¡Tienes envío gratis!</strong>
        )}
      </p>
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
        <div
          className="h-full rounded-full bg-[var(--color-gold)] transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
