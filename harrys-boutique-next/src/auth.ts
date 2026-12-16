import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { isGoogleLoginConfigured, resolveGoogleAccount } from '@/lib/auth/google'
import { z } from 'zod'
import type { Role } from '@prisma/client'

declare module 'next-auth' {
  interface User {
    role: Role
    profileImage?: string | null
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: Role
      profileImage?: string | null
    }
  }
  // JWT is extended here to avoid module augmentation issues with next-auth v5 beta
  interface JWT {
    id: string
    role: Role
    profileImage?: string | null
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    ...(isGoogleLoginConfigured() ? [Google] : []),
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const { email, password } = parsed.data

        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null

        const passwordMatch = await bcrypt.compare(password, user.password)
        if (!passwordMatch) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          profileImage: user.profileImage,
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true

      const result = await resolveGoogleAccount(profile ?? {})
      if (!result.ok) return `/login?error=${result.reason}`

      // The jwt callback reads these, so the session uses our user and not Google's.
      user.id = result.user.id
      user.role = result.user.role
      user.profileImage = null
      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!
        token.role = user.role
        token.profileImage = user.profileImage
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id as string
      session.user.role = token.role as Role
      session.user.profileImage = token.profileImage as string | null | undefined
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
})
