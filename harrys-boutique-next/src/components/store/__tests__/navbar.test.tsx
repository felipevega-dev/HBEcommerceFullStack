import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Navbar } from '../navbar'

const { path } = vi.hoisted(() => ({ path: { current: '/' } }))
vi.mock('next/navigation', () => ({
  usePathname: () => path.current,
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: null }), signOut: vi.fn() }))

function navClassAt(pathname: string) {
  path.current = pathname
  const { unmount } = render(<Navbar />)
  const { className } = screen.getByRole('navigation', { name: 'Navegación principal' })
  unmount()
  return className
}

describe('Navbar', () => {
  it('renders the home page the same when Vercel regenerates it as /index', () => {
    expect(navClassAt('/index')).toBe(navClassAt('/'))
    expect(navClassAt('/tienda')).not.toBe(navClassAt('/'))
  })
})
