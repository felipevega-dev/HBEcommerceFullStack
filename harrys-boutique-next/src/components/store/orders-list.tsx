'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { OrderStatus, PaymentStatus } from '@prisma/client'
import { OrderStoryTracker } from '@/components/store/order-story-tracker'
import { getPaymentMethodLabel } from '@/lib/payment-methods'
import { getBlueExpressTrackingUrl, isBlueExpressCourier } from '@/lib/shipping/blue-express'

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pendiente',
  PROCESSING: 'Preparando',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
}

const STATUS_DOT_COLORS: Record<OrderStatus, string> = {
  PENDING: 'bg-yellow-500',
  PROCESSING: 'bg-blue-500',
  SHIPPED: 'bg-green-500',
  DELIVERED: 'bg-purple-500',
  CANCELLED: 'bg-red-500',
}

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pago pendiente',
  PAID: 'Pagado',
  FAILED: 'Pago fallido',
  REFUNDED: 'Reembolsado',
}

interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
  size: string
  image?: string | null
}

export interface OrderWithItems {
  id: string
  amount: number
  status: OrderStatus
  payment: boolean
  paymentStatus: PaymentStatus
  paymentMethod: string
  createdAt: string
  addressSnapshot: unknown
  discountAmount?: number | null
  shippingFee?: number | null
  shippingService?: string | null
  shippingStatus?: string | null
  courier?: string | null
  trackingNumber?: string | null
  paidAt?: string | null
  shippedAt?: string | null
  deliveredAt?: string | null
  items: OrderItem[]
}

export function OrdersList({
  orders,
  defaultExpandedId = null,
}: {
  orders: OrderWithItems[]
  defaultExpandedId?: string | null
}) {
  const [expanded, setExpanded] = useState<string | null>(defaultExpandedId)

  if (orders.length === 0) {
    return (
      <div className="min-h-[40vh] flex flex-col items-center justify-center gap-4">
        <p className="text-[var(--color-text-muted)] text-center">
          No tienes pedidos aún. ¡Empieza a comprar!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {orders.map((order) => {
        const address = order.addressSnapshot as Record<string, string> | null
        const isExpanded = expanded === order.id
        const itemsSubtotal = order.items.reduce(
          (sum, item) => sum + Number(item.price) * item.quantity,
          0,
        )
        const discountAmount = Number(order.discountAmount ?? 0)
        const shippingFee =
          order.shippingFee !== null && order.shippingFee !== undefined
            ? Number(order.shippingFee)
            : Math.max(0, Number(order.amount) + discountAmount - itemsSubtotal)

        return (
          <div key={order.id} className="ui-card overflow-hidden rounded-lg">
            <div className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    Orden #{order.id.slice(-8).toUpperCase()}
                  </p>
                  <div className="flex items-center gap-4 mt-2">
                    <p className="text-xl font-medium">
                      ${Number(order.amount).toLocaleString('es-CL')}
                    </p>
                    <span className="text-sm text-[var(--color-text-muted)]">
                      {order.items.length} {order.items.length === 1 ? 'producto' : 'productos'}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-muted)] mt-1">
                    {new Date(order.createdAt).toLocaleDateString('es-CL', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${STATUS_DOT_COLORS[order.status]}`} />
                    <span className="text-sm">{STATUS_LABELS[order.status]}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[var(--color-text-muted)]">
                      {getPaymentMethodLabel(order.paymentMethod)}
                    </span>
                    <span className="text-sm text-[var(--color-text-muted)]">
                      {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={
                      isExpanded ? 'Ocultar detalle del pedido' : 'Ver detalle del pedido'
                    }
                    onClick={() => setExpanded(isExpanded ? null : order.id)}
                    className="rounded-full p-2 transition-colors hover:bg-[var(--color-panel-soft)]"
                  >
                    <svg
                      className={`w-5 h-5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Expanded details */}
              {isExpanded && (
                <div className="mt-4 space-y-6 rounded-lg bg-[var(--color-panel-soft)] p-6">
                  <OrderStoryTracker
                    status={order.status}
                    paymentStatus={order.paymentStatus}
                    createdAt={order.createdAt}
                    courier={order.courier}
                    trackingNumber={order.trackingNumber}
                    paidAt={order.paidAt}
                    shippedAt={order.shippedAt}
                    deliveredAt={order.deliveredAt}
                  />

                  {/* Products */}
                  <div className="space-y-4">
                    <h3 className="font-medium text-lg">Productos</h3>
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-4 rounded-lg bg-[var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
                      >
                        {item.image && (
                          <div className="relative w-16 h-16 flex-shrink-0 rounded-md overflow-hidden">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="font-medium">{item.name}</p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-[var(--color-text-secondary)]">
                            <span>Talla: {item.size}</span>
                            <span>Cantidad: {item.quantity}</span>
                            <span>${Number(item.price).toLocaleString('es-CL')}</span>
                          </div>
                        </div>
                        <p className="font-medium">
                          ${(Number(item.price) * item.quantity).toLocaleString('es-CL')}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Cost breakdown */}
                  <div className="space-y-2 rounded-lg bg-[var(--color-surface)] p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--color-text-secondary)]">Subtotal:</span>
                      <span>${itemsSubtotal.toLocaleString('es-CL')}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-[var(--color-text-secondary)]">Descuento:</span>
                        <span>-${discountAmount.toLocaleString('es-CL')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--color-text-secondary)]">Envío:</span>
                      <span>
                        {shippingFee === 0 ? 'Gratis' : `$${shippingFee.toLocaleString('es-CL')}`}
                      </span>
                    </div>
                    <div className="flex justify-between font-medium text-lg pt-2 border-t">
                      <span>Total:</span>
                      <span>${Number(order.amount).toLocaleString('es-CL')}</span>
                    </div>
                  </div>

                  {/* Shipping info */}
                  {address && (
                    <div className="rounded-lg bg-[var(--color-surface)] p-4">
                      <h4 className="font-medium mb-4">Información de envío</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-[var(--color-text-secondary)]">Nombre:</span>
                          <p>
                            {address.firstname} {address.lastname}
                          </p>
                        </div>
                        {address.email && (
                          <div>
                            <span className="text-[var(--color-text-secondary)]">Email:</span>
                            <p>{address.email}</p>
                          </div>
                        )}
                        {address.phone && (
                          <div>
                            <span className="text-[var(--color-text-secondary)]">Teléfono:</span>
                            <p>{address.phone}</p>
                          </div>
                        )}
                        <div>
                          <span className="text-[var(--color-text-secondary)]">Dirección:</span>
                          <p>{address.street}</p>
                        </div>
                        <div>
                          <span className="text-[var(--color-text-secondary)]">Ciudad:</span>
                          <p>{address.city}</p>
                        </div>
                        {address.region && (
                          <div>
                            <span className="text-[var(--color-text-secondary)]">Región:</span>
                            <p>{address.region}</p>
                          </div>
                        )}
                        {order.courier && (
                          <div>
                            <span className="text-[var(--color-text-secondary)]">Courier:</span>
                            <p>
                              {order.courier}
                              {order.shippingService ? ` (${order.shippingService})` : ''}
                            </p>
                          </div>
                        )}
                        {order.trackingNumber && (
                          <div>
                            <span className="text-[var(--color-text-secondary)]">Seguimiento:</span>
                            {isBlueExpressCourier(order.courier) ? (
                              <p>
                                <a
                                  href={getBlueExpressTrackingUrl(order.trackingNumber)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-medium underline underline-offset-4 hover:opacity-80"
                                >
                                  {order.trackingNumber} — Seguir en Blue Express
                                </a>
                              </p>
                            ) : (
                              <p>{order.trackingNumber}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
