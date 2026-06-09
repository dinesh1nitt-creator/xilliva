import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const { createPayment, initiatePayment, getPayment, handlePaymentWebhook } = require('./payment.service')

const CreatePaymentSchema = z.object({
  orderId: z.string().uuid(),
})

const WebhookPayloadSchema = z.object({
  gatewayPaymentId: z.string(),
  status: z.enum(['authorized', 'captured', 'failed']),
  amount: z.number().int().positive(),
  metadata: z.record(z.any()).optional(),
})

async function createPaymentHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CreatePaymentSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const payment = await createPayment((req as any).user.orgId, parsed.data)
    return reply.status(201).send(payment)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function initiatePaymentHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { paymentId } = req.params as { paymentId: string }
    const payment = await initiatePayment((req as any).user.orgId, { paymentId })
    return reply.send(payment)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function getPaymentHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { paymentId } = req.params as { paymentId: string }
    const payment = await getPayment((req as any).user.orgId, paymentId)
    return reply.send(payment)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function webhookPaymentHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = WebhookPayloadSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const payment = await handlePaymentWebhook(parsed.data)
    return reply.send(payment)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

module.exports = { createPaymentHandler, initiatePaymentHandler, getPaymentHandler, webhookPaymentHandler }
