import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export function isGoogleLoginConfigured() {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)
}

type GoogleProfile = {
  sub?: string | null
  email?: string | null
  email_verified?: boolean | null
  name?: string | null
}

export type GoogleAccountResult =
  | { ok: true; user: { id: string; role: 'USER' } }
  | { ok: false; reason: 'google_email' | 'google_existing' | 'google_staff' }

/**
 * Finds or creates the customer behind a Google sign-in.
 *
 * Accounts created with a password are never linked automatically: registration does not verify
 * the email, so whoever registered it first would keep access to the linked account. Staff always
 * use their password.
 */
export async function resolveGoogleAccount(profile: GoogleProfile): Promise<GoogleAccountResult> {
  const email = profile.email?.trim().toLowerCase()
  if (!profile.sub || !email || profile.email_verified !== true) {
    return { ok: false, reason: 'google_email' }
  }

  const linked = await prisma.user.findUnique({
    where: { googleId: profile.sub },
    select: { id: true, role: true },
  })
  if (linked) {
    return linked.role === 'USER'
      ? { ok: true, user: { id: linked.id, role: linked.role } }
      : { ok: false, reason: 'google_staff' }
  }

  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true },
  })
  if (existing) return { ok: false, reason: 'google_existing' }

  const created = await prisma.user.create({
    data: {
      email,
      name: profile.name?.trim() || email.split('@')[0],
      googleId: profile.sub,
      // Unusable until the customer sets one through "Olvidé mi contraseña".
      password: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
    },
    select: { id: true },
  })
  return { ok: true, user: { id: created.id, role: 'USER' } }
}
