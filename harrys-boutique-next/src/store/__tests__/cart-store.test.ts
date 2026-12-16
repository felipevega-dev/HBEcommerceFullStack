import { beforeEach, describe, expect, it } from 'vitest'
import { useCartStore } from '../cart-store'

const item = {
  productId: 'p1',
  name: 'Polerón',
  price: 9990,
  quantity: 1,
  size: 'S',
  color: 'Negro',
  image: '',
}

describe('cart persistence', () => {
  beforeEach(() => localStorage.clear())

  it('saves the products but not the open drawer', () => {
    useCartStore.getState().addItem(item)

    const saved = JSON.parse(localStorage.getItem('harrys-cart')!).state
    expect(useCartStore.getState().isOpen).toBe(true)
    expect(saved.items).toHaveLength(1)
    expect(saved).not.toHaveProperty('isOpen')
  })

  it('ignores an open drawer saved by earlier versions', async () => {
    useCartStore.setState({ items: [], isOpen: false })
    localStorage.setItem(
      'harrys-cart',
      JSON.stringify({ state: { items: [{ ...item, id: '1' }], isOpen: true }, version: 0 }),
    )

    await useCartStore.persist.rehydrate()

    expect(useCartStore.getState().items).toHaveLength(1)
    expect(useCartStore.getState().isOpen).toBe(false)
  })
})
