import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { handleApiError, protectMutation, requireAdminAuth, validateBody } from '@/lib/api-utils'
import { sendEmail } from '@/lib/email'
import { getBankTransferDetails } from '@/lib/commerce-settings'
import { sendOrderConfirmationEmail } from '@/lib/order-emails'
import OrderStatusUpdate from '@/lib/email/templates/order-status-update'
import { getSiteUrl } from '@/lib/site'

const resendSchema = z.object({
  type: z.enum(['confirmation', 'status']).default('confirmation'),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminAuth()
  if (error) return error

  const protectionError = await protectMutation(req, {
    keyPrefix: 'admin:orders:resend-email',
    maxRequests: 20,
    windowMs: 10 * 60 * 1000,
  })
  if (protectionError) return protectionError

  const { data, error: validationError } = await validateBody(req, resendSchema)
  if (validationError) return validationError

  try {
    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, name: true } },
        items: true,
      },
    })

    if (!order) {
      return NextResponse.json({ success: false, message: 'Orden no encontrada' }, { status: 404 })
    }

    const recipientEmail = order.user?.email ?? order.customerEmail
    const recipientName = order.user?.name ?? order.customerName ?? ''

    if (!recipientEmail) {
      return NextResponse.json(
        { success: false, message: 'La orden no tiene email de cliente' },
        { status: 400 },
      )
    }

    if (data!.type === 'status') {
      await sendEmail({
        to: recipientEmail,
        subject: `Actualización de tu pedido #${id}`,
        react: OrderStatusUpdate({
          orderId: id,
          customerName: recipientName,
          previousStatus: order.status,
          newStatus: order.status,
          frontendUrl: getSiteUrl(),
        }),
      })
    } else {
      const awaitingTransfer =
        order.paymentMethod === 'transfer' &&
        order.paymentStatus === 'PENDING' &&
        order.status !== 'CANCELLED'

      await sendOrderConfirmationEmail(order, {
        transferDetails: awaitingTransfer ? await getBankTransferDetails() : null,
      })
    }

    return NextResponse.json({ success: true })
  } catch (e) {
    return handleApiError(e)
  }
}
