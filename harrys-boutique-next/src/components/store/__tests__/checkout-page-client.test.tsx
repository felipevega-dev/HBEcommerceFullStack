import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCartStore } from '@/store/cart-store'
import { CheckoutPageClient } from '../checkout-page-client'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const whatsappLink = () => screen.queryByRole('link', { name: 'Enviar pedido por WhatsApp' })

describe('CheckoutPageClient', () => {
  beforeEach(() => {
    localStorage.clear()
    useCartStore.setState({
      items: [
        {
          id: 'p1-S-Negro',
          productId: 'p1',
          name: 'Polerón Akatsuki',
          price: 9990,
          quantity: 1,
          size: 'S',
          color: 'Negro',
          image: '',
        },
      ],
    })
  })

  it('lets a guest send the order by WhatsApp when nothing can be charged', () => {
    render(<CheckoutPageClient mercadoPagoEnabled={false} whatsapp="56966806911" />)

    const link = whatsappLink()
    expect(link).toHaveAttribute('href', expect.stringContaining('https://wa.me/56966806911?text='))
    expect(decodeURIComponent(link!.getAttribute('href')!)).toContain('Polerón Akatsuki (talla S')
    expect(screen.queryByLabelText(/Dirección/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Confirmar pedido/ })).not.toBeInTheDocument()
  })

  it('keeps the normal checkout when a payment method is available', () => {
    render(<CheckoutPageClient mercadoPagoEnabled={false} transferEnabled whatsapp="56966806911" />)

    expect(whatsappLink()).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Dirección/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar pedido' })).toBeEnabled()
  })
})
