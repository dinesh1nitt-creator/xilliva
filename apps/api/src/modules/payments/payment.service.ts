const prisma = require('../../lib/prisma')
const { MockPaymentGateway } = require('../../lib/payment-gateway')

const gateway = new MockPaymentGateway()

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function formatPaymentResponse(payment: any) {
  return {
    id: payment.id,
    orderId: payment.orderId,
    amount: payment.amount,
    status: payment.status,
    gatewayPaymentId: payment.gatewayPaymentId ?? null,
    authorizedAt: payment.authorizedAt?.toISOString() ?? null,
    capturedAt: payment.capturedAt?.toISOString() ?? null,
    failedAt: payment.failedAt?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
  }
}

// ─── CREATE PAYMENT ───────────────────────────────────────────────────────────

async function createPayment(orgId: string, input: { orderId: string }): Promise<any> {
  const order = await prisma.order.findUnique({ where: { id: input.orderId } })

  if (!order || order.orgId !== orgId) {
    const err: any = new Error('ORDER_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (order.status !== 'created') {
    const err: any = new Error('INVALID_ORDER_STATUS_FOR_PAYMENT')
    err.statusCode = 409
    throw err
  }

  // Idempotent: return existing if already created
  const existing = await prisma.payment.findUnique({ where: { orderId: input.orderId } })
  if (existing) return formatPaymentResponse(existing)

  const payment = await prisma.payment.create({
    data: { orgId, orderId: input.orderId, amount: order.total, status: 'intent_created' },
  })

  return formatPaymentResponse(payment)
}

// ─── INITIATE PAYMENT ─────────────────────────────────────────────────────────

async function initiatePayment(orgId: string, input: { paymentId: string }): Promise<any> {
  const payment = await prisma.payment.findUnique({ where: { id: input.paymentId } })

  if (!payment || payment.orgId !== orgId) {
    const err: any = new Error('PAYMENT_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (payment.status !== 'intent_created') {
    const err: any = new Error('INVALID_PAYMENT_STATUS')
    err.statusCode = 409
    throw err
  }

  const gatewayResult = await gateway.initiatePayment(payment.amount, payment.orderId)

  const updated = await prisma.$transaction(async (tx: any) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: gatewayResult.status === 'captured' ? 'captured' : 'authorized',
        gatewayPaymentId: gatewayResult.gatewayPaymentId,
        gatewayResponse: gatewayResult as any,
        authorizedAt: gatewayResult.status !== 'failed' ? new Date() : null,
        capturedAt: gatewayResult.status === 'captured' ? new Date() : null,
        failedAt: gatewayResult.status === 'failed' ? new Date() : null,
      },
    })

    if (gatewayResult.status === 'captured') {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: 'paid', paidAt: new Date() },
      })
      await tx.orderTimeline.create({
        data: {
          orderId: payment.orderId,
          status: 'paid',
          reason: `Payment captured: ${gatewayResult.gatewayPaymentId}`,
        },
      })
    }

    await tx.paymentAttempt.create({
      data: {
        paymentId: updatedPayment.id,
        gatewayPaymentId: gatewayResult.gatewayPaymentId,
        requestPayload: { amount: payment.amount },
        responsePayload: gatewayResult as any,
        status: gatewayResult.status === 'failed' ? 'failed' : 'success',
        errorCode: gatewayResult.errorCode ?? null,
        errorMessage: gatewayResult.errorMessage ?? null,
        gatewayName: gateway.name,
      },
    })

    return updatedPayment
  })

  return formatPaymentResponse(updated)
}

// ─── GET PAYMENT ──────────────────────────────────────────────────────────────

async function getPayment(orgId: string, paymentId: string): Promise<any> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { attempts: true },
  })

  if (!payment || payment.orgId !== orgId) {
    const err: any = new Error('PAYMENT_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  return formatPaymentResponse(payment)
}

// ─── WEBHOOK (IDEMPOTENT) ─────────────────────────────────────────────────────

async function handlePaymentWebhook(payload: any): Promise<any> {
  const { gatewayPaymentId } = payload

  // Idempotency: return cached if already processed
  const existingAttempt = await prisma.paymentAttempt.findFirst({
    where: { gatewayPaymentId },
    include: { payment: true },
  })
  if (existingAttempt) {
    console.log(`[Webhook] Idempotency hit: ${gatewayPaymentId}`)
    return formatPaymentResponse(existingAttempt.payment)
  }

  // Look up payment by gatewayPaymentId
  const payment = await prisma.payment.findFirst({ where: { gatewayPaymentId } })
  if (!payment) {
    const err: any = new Error('WEBHOOK_PAYMENT_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  const statusMap: Record<string, string> = { authorized: 'authorized', captured: 'captured', failed: 'failed' }
  const newStatus = statusMap[payload.status] || 'failed'
  const timestamps: any = {}
  if (newStatus === 'authorized') timestamps.authorizedAt = new Date()
  if (newStatus === 'captured') timestamps.capturedAt = new Date()
  if (newStatus === 'failed') timestamps.failedAt = new Date()

  const updated = await prisma.$transaction(async (tx: any) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: { status: newStatus, ...timestamps },
    })

    if (newStatus === 'captured') {
      await tx.order.update({ where: { id: payment.orderId }, data: { status: 'paid', paidAt: new Date() } })
      await tx.orderTimeline.create({
        data: { orderId: payment.orderId, status: 'paid', reason: `Webhook captured: ${gatewayPaymentId}` },
      })
    }

    await tx.paymentAttempt.create({
      data: {
        paymentId: payment.id,
        gatewayPaymentId,
        requestPayload: payload,
        responsePayload: payload,
        status: newStatus === 'failed' ? 'failed' : 'success',
        gatewayName: 'webhook',
      },
    })

    return updatedPayment
  })

  return formatPaymentResponse(updated)
}

module.exports = { createPayment, initiatePayment, getPayment, handlePaymentWebhook }
