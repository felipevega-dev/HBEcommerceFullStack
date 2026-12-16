import { describe, expect, it } from 'vitest'
import { buildWhatsAppOrderMessage } from '../whatsapp-order'

describe('buildWhatsAppOrderMessage', () => {
  it('lists each product with its options and the total with shipping', () => {
    const message = buildWhatsAppOrderMessage(
      [{ name: 'Polerón Akatsuki', price: 9990, quantity: 2, size: 'S', color: 'Negro' }],
      3990,
    )

    expect(message).toContain('• 2 x Polerón Akatsuki (talla S, Negro): $19.980')
    expect(message).toContain('Envío: $3.990')
    expect(message).toContain('Total: $23.970')
  })

  it('omits missing options and shows free shipping', () => {
    const message = buildWhatsAppOrderMessage([{ name: 'Arnés', price: 60000, quantity: 1 }], 0)

    expect(message).toContain('• 1 x Arnés: $60.000')
    expect(message).toContain('Envío: gratis')
  })
})
