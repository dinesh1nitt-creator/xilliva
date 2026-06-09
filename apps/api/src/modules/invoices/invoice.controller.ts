import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const { generateInvoiceForOrder, getInvoice, listInvoices } = require('./invoice.service')

const GenerateInvoiceSchema = z.object({
  orderId: z.string().uuid(),
})

async function generateInvoiceHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = GenerateInvoiceSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const invoice = await generateInvoiceForOrder((req as any).user.orgId, parsed.data.orderId)
    return reply.status(201).send(invoice)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function getInvoiceHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { invoiceId } = req.params as { invoiceId: string }
    const invoice = await getInvoice((req as any).user.orgId, invoiceId)
    return reply.send(invoice)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function listInvoicesHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const query = req.query as any
    const page = query.page ? parseInt(query.page) : 1
    const limit = query.limit ? parseInt(query.limit) : 50
    const result = await listInvoices((req as any).user.orgId, page, limit)
    return reply.send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

module.exports = { generateInvoiceHandler, getInvoiceHandler, listInvoicesHandler }
