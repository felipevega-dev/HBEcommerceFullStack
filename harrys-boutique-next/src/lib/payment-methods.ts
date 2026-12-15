const PAYMENT_METHOD_LABELS: Record<string, string> = {
  mercadopago: 'MercadoPago',
  transfer: 'Transferencia bancaria',
  COD: 'Contra entrega',
}

export function getPaymentMethodLabel(method: string) {
  return PAYMENT_METHOD_LABELS[method] ?? method
}

/**
 * MercadoPago is only offered when payments can also be confirmed: without the
 * webhook secret a paid order would stay pending and its stock would be released.
 */
export function isMercadoPagoConfigured() {
  return Boolean(
    process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() && process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim(),
  )
}
