import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prisma } = vi.hoisted(() => ({
  prisma: { user: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() } },
}))
vi.mock('@/lib/prisma', () => ({ prisma }))

import { resolveGoogleAccount } from '../google'

const profile = { sub: 'g-1', email: 'Ana@Example.com', email_verified: true, name: 'Ana' }

describe('resolveGoogleAccount', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    prisma.user.findUnique.mockResolvedValue(null)
    prisma.user.findFirst.mockResolvedValue(null)
    prisma.user.create.mockResolvedValue({ id: 'new-user' })
  })

  it('creates a customer on the first sign-in', async () => {
    expect(await resolveGoogleAccount(profile)).toEqual({
      ok: true,
      user: { id: 'new-user', role: 'USER' },
    })
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: 'ana@example.com', googleId: 'g-1' }),
      }),
    )
  })

  it('reuses the linked account', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u-1', role: 'USER' })
    expect(await resolveGoogleAccount(profile)).toEqual({
      ok: true,
      user: { id: 'u-1', role: 'USER' },
    })
    expect(prisma.user.create).not.toHaveBeenCalled()
  })

  it('never links to an account registered with a password', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'u-2' })
    expect(await resolveGoogleAccount(profile)).toEqual({ ok: false, reason: 'google_existing' })
    expect(prisma.user.create).not.toHaveBeenCalled()
  })

  it('rejects staff accounts and unverified emails', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u-3', role: 'OWNER' })
    expect(await resolveGoogleAccount(profile)).toEqual({ ok: false, reason: 'google_staff' })
    expect(await resolveGoogleAccount({ ...profile, email_verified: false })).toEqual({
      ok: false,
      reason: 'google_email',
    })
  })
})
