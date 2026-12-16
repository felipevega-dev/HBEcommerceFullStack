import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import React from 'react'
import { prisma } from '@/lib/prisma'
import { isEmailConfigured, sendEmail } from '@/lib/email'
import { PasswordResetEmail } from '@/lib/email/templates/password-reset'
import { createPasswordResetToken, getPasswordResetExpiry } from '@/lib/auth/password-reset'
import { getSiteUrl } from '@/lib/site'
import { protectMutation } from '@/lib/api-utils'

const forgotPasswordSchema = z.object({
  email: z.string().email(),
})

const genericResponse = {
  success: true,
  message: 'Si existe una cuenta con ese email, enviaremos instrucciones para restablecerla.',
}

export async function POST(req: NextRequest) {
  const protectionError = await protectMutation(req, {
    keyPrefix: 'auth:forgot-password',
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  })
  if (protectionError) return protectionError

  // Same answer for every address, so it does not reveal which accounts exist.
  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        success: false,
        message: 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp y te ayudamos.',
      },
      { status: 503 },
    )
  }

  try {
    const body = await req.json()
    const parsed = forgotPasswordSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(genericResponse)
    }

    const email = parsed.data.email.trim().toLowerCase()
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    })

    if (!user) {
      return NextResponse.json(genericResponse)
    }

    const { token, tokenHash } = createPasswordResetToken()

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: getPasswordResetExpiry(),
      },
    })

    const frontendUrl = getSiteUrl()
    const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`

    await sendEmail({
      to: user.email,
      subject: "Restablece tu contraseña de Harry's Boutique",
      react: React.createElement(PasswordResetEmail, {
        name: user.name,
        resetUrl,
      }),
    })

    return NextResponse.json(genericResponse)
  } catch {
    return NextResponse.json(genericResponse)
  }
}
