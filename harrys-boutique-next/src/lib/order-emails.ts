import * as React from 'react'
import { Text } from '@react-email/components'
import { sendEmail } from '@/lib/email'
import OrderConfirmation from '@/lib/email/templates/order-confirmation'
import { getOrderTrackingUrl } from '@/lib/guest-orders'
import { getPaymentMethodLabel } from '@/lib/payment-methods'
import { getSiteUrl } from '@/lib/site'

type Amount = number | string | { toString(): string }

export interface OrderForEmail {
  id: string
  userId: string | null
  customerEmail: string | null
  customerName: string | null
  amount: Amount
  discountAmount?: Amount | null
  paymentMethod: string
  addressSnapshot: unknown
  items: { name: string; price: Amount; quantity: number; size: string; image?: string | null }[]
  user?: { email: string; name: string } | null
}

export function formatOrderAddress(value: unknown) {
  const address = value as Record<string, string> | null
  if (!address) return 'Dirección no disponible'
  return [address.street, address.city, address.region, address.country].filter(Boolean).join(', ')
}

function getOrderNumber(id: string) {
  return id.slice(-8).toUpperCase()
}

/** Confirms the order to the customer; pending transfers include the bank details. */
export async function sendOrderConfirmationEmail(
  order: OrderForEmail,
  { transferDetails }: { transferDetails?: string | null } = {},
) {
  const to = order.user?.email ?? order.customerEmail
  if (!to) return

  const total = Number(order.amount)
  const subtotal = order.items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
  const discountAmount = Number(order.discountAmount ?? 0)
  const orderNumber = getOrderNumber(order.id)

  await sendEmail({
    to,
    subject: transferDetails
      ? `Datos para pagar tu pedido #${orderNumber} — Harry's Boutique`
      : `Confirmación de tu pedido #${orderNumber} — Harry's Boutique`,
    react: OrderConfirmation({
      orderId: orderNumber,
      customerName: order.user?.name ?? order.customerName ?? '',
      orderUrl: getOrderTrackingUrl(order),
      items: order.items.map((item) => ({
        name: item.name,
        price: Number(item.price),
        quantity: item.quantity,
        size: item.size,
        image: item.image || undefined,
      })),
      subtotal,
      shippingFee: Math.max(0, total + discountAmount - subtotal),
      total,
      address: formatOrderAddress(order.addressSnapshot),
      transferDetails: transferDetails ?? undefined,
    }),
  })
}

/** Tells the store that there is an order to handle. Needs CONTACT_EMAIL. */
export async function sendNewOrderAlert(order: OrderForEmail) {
  const to = process.env.CONTACT_EMAIL?.trim()
  if (!to) {
    console.warn('[Email] CONTACT_EMAIL not configured, skipping new order alert')
    return
  }

  const phone = (order.addressSnapshot as Record<string, string> | null)?.phone
  const lines = [
    `Cliente: ${order.user?.name ?? order.customerName ?? 'Sin nombre'}`,
    `Email: ${order.user?.email ?? order.customerEmail ?? 'Sin email'}`,
    `Teléfono: ${phone ?? 'Sin teléfono'}`,
    `Envío: ${formatOrderAddress(order.addressSnapshot)}`,
    `Pago: ${getPaymentMethodLabel(order.paymentMethod)}`,
    `Total: $${Number(order.amount).toLocaleString('es-CL')}`,
    ...order.items.map((item) => `${item.quantity} × ${item.name} (talla ${item.size})`),
    `Gestionar: ${getSiteUrl()}/admin/orders`,
  ]

  await sendEmail({
    to,
    subject: `Nuevo pedido #${getOrderNumber(order.id)} — ${getPaymentMethodLabel(order.paymentMethod)}`,
    react: React.createElement(
      'div',
      null,
      ...lines.map((line, index) => React.createElement(Text, { key: index }, line)),
    ),
  })
}
