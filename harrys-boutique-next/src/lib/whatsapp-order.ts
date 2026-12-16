interface OrderLine {
  name: string
  price: number
  quantity: number
  size?: string
  color?: string
}

const clp = (value: number) => `$${value.toLocaleString('es-CL')}`

/** Text the customer sends to close an order by chat when the site cannot charge them. */
export function buildWhatsAppOrderMessage(items: OrderLine[], shippingFee: number) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const lines = items.map((item) => {
    const options = [item.size && `talla ${item.size}`, item.color].filter(Boolean).join(', ')
    return `• ${item.quantity} x ${item.name}${options ? ` (${options})` : ''}: ${clp(item.price * item.quantity)}`
  })

  return [
    'Hola, quiero hacer este pedido:',
    '',
    ...lines,
    '',
    `Envío: ${shippingFee > 0 ? clp(shippingFee) : 'gratis'}`,
    `Total: ${clp(subtotal + shippingFee)}`,
    '',
    'Mi nombre y comuna: ',
  ].join('\n')
}
