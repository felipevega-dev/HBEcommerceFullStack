import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProductInfo } from '../product-info'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
const { addItem } = vi.hoisted(() => ({ addItem: vi.fn() }))
vi.mock('@/store/cart-store', () => ({
  useCartStore: (selector: (state: { addItem: typeof addItem }) => unknown) =>
    selector({ addItem }),
}))
vi.mock('@/lib/analytics', () => ({ trackAnalyticsEvent: vi.fn() }))
vi.mock('@/components/ui/brand-icon', () => ({ BrandIcon: () => <span aria-hidden="true" /> }))
vi.mock('@/components/ui/button-with-feedback', () => ({
  ButtonWithFeedback: ({
    children,
    onClick,
  }: {
    children: React.ReactNode
    onClick: () => Promise<void>
  }) => <button onClick={() => onClick().catch(() => undefined)}>{children}</button>,
}))
vi.mock('../mercado-libre-link', () => ({
  MercadoLibreLink: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

const product = {
  id: 'product-1',
  slug: 'poleron-prueba',
  name: 'Polerón de prueba',
  price: 15000,
  description: 'Producto handmade',
  sizes: ['S', 'M'],
  colors: ['black'],
  images: ['/product.jpg'],
  stock: 5,
  ratingAverage: 0,
  ratingCount: 0,
}

describe('ProductInfo purchase channel', () => {
  it('oculta stock y selectores locales cuando la compra ocurre en Mercado Libre', () => {
    render(
      <ProductInfo
        product={{
          ...product,
          mercadoLibreUrl: 'https://articulo.mercadolibre.cl/MLC-4144018020-poleron-de-prueba-_JM',
        }}
      />,
    )

    expect(screen.getByRole('link', { name: 'Comprar en Mercado Libre' })).toBeInTheDocument()
    expect(screen.getByText(/Precio referencial/)).toBeInTheDocument()
    expect(screen.queryByText(/5 unidades/)).not.toBeInTheDocument()
    expect(screen.queryByText('Selecciona una talla')).not.toBeInTheDocument()
    expect(screen.queryByText('Cantidad')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Añadir al carrito' })).not.toBeInTheDocument()
  })

  it('mantiene stock, variantes y carrito para compra directa', () => {
    render(<ProductInfo product={product} />)

    expect(screen.getByText(/5 unidades/)).toBeInTheDocument()
    expect(screen.getByText('Selecciona una talla')).toBeInTheDocument()
    expect(screen.getByText('Cantidad')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir al carrito' })).toBeInTheDocument()
  })

  it('pide la talla junto al selector y agrega al carrito una vez elegida', () => {
    addItem.mockClear()
    Element.prototype.scrollIntoView = vi.fn()
    render(<ProductInfo product={product} />)

    fireEvent.click(screen.getByRole('button', { name: 'Añadir al carrito' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Elige una talla')
    expect(addItem).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'M' }))
    fireEvent.click(screen.getByRole('button', { name: 'Añadir al carrito' }))
    expect(addItem).toHaveBeenCalledWith(expect.objectContaining({ size: 'M', quantity: 1 }))
  })

  it('no ofrece comprar un producto agotado', () => {
    render(<ProductInfo product={{ ...product, stock: 0 }} />)

    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Pedir que me avisen' })).toBeInTheDocument()
    expect(screen.queryByText('Cantidad')).not.toBeInTheDocument()
  })
})
