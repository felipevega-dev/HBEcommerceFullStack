// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { handlersPost, getRateLimitState } = vi.hoisted(() => ({
  handlersPost: vi.fn(),
  getRateLimitState: vi.fn(),
}))

vi.mock('@/auth', () => ({
  handlers: {
    GET: vi.fn(),
    POST: handlersPost,
  },
}))

vi.mock('@/lib/rate-limiter', () => ({
  getRateLimitState,
  getClientIp: () => '203.0.113.10',
}))

import { POST } from '../[...nextauth]/route'

describe('NextAuth route POST rate limiting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    handlersPost.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
  })

  it('blocks excessive credentials login attempts with 429', async () => {
    getRateLimitState.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + 60_000,
    })

    const req = new NextRequest('http://localhost:3000/api/auth/callback/credentials', {
      method: 'POST',
    })

    const res = await POST(req)

    expect(res.status).toBe(429)
    expect(handlersPost).not.toHaveBeenCalled()
    expect(getRateLimitState).toHaveBeenCalledWith('auth:login:203.0.113.10', 10, 15 * 60 * 1000)
  })

  it('allows credentials login within rate limit', async () => {
    getRateLimitState.mockResolvedValueOnce({
      allowed: true,
      remaining: 9,
      resetAt: Date.now() + 60_000,
    })

    const req = new NextRequest('http://localhost:3000/api/auth/callback/credentials', {
      method: 'POST',
    })

    const res = await POST(req)

    expect(res.status).toBe(200)
    expect(handlersPost).toHaveBeenCalledWith(req)
  })

  it('does not rate limit non-credentials auth POST endpoints such as signout', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/signout', {
      method: 'POST',
    })

    const res = await POST(req)

    expect(res.status).toBe(200)
    expect(getRateLimitState).not.toHaveBeenCalled()
    expect(handlersPost).toHaveBeenCalledWith(req)
  })
})
