import { NextRequest } from 'next/server'
import { handlers } from '@/auth'
import { enforceRateLimit } from '@/lib/api-utils'

const LOGIN_RATE_LIMIT = {
  keyPrefix: 'auth:login',
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
}

export const { GET } = handlers

export async function POST(req: NextRequest) {
  if (req.nextUrl.pathname.endsWith('/callback/credentials')) {
    const rateLimitError = await enforceRateLimit(req, LOGIN_RATE_LIMIT)
    if (rateLimitError) return rateLimitError
  }

  return handlers.POST(req)
}
