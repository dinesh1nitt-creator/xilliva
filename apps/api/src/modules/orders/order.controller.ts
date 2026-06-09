import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const { getOrder, getOrderByNumber, listOrders, updateOrderStatus } = require('./order.service')

const UpdateStatusSchema = z.object({
  status: z.string().min(1),
  reason: z.string().optional(),
  changedBy: z.string().optional(),
})

async function getOrderHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { orderId } = req.params as { orderId: string }
    const order = await getOrder((req as any).user.orgId, orderId)
    return reply.send(order)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function getOrderByNumberHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { orderNumber } = req.params as { orderNumber: string }
    const order = await getOrderByNumber((req as any).user.orgId, orderNumber)
    return reply.send(order)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function listOrdersHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const query = req.query as any
    const result = await listOrders((req as any).user.orgId, {
      page: query.page ? parseInt(query.page) : 1,
      limit: query.limit ? parseInt(query.limit) : 20,
      status: query.status,
    })
    return reply.send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function updateOrderStatusHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = UpdateStatusSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { orderId } = req.params as { orderId: string }
    const order = await updateOrderStatus((req as any).user.orgId, orderId, parsed.data)
    return reply.send(order)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

module.exports = { getOrderHandler, getOrderByNumberHandler, listOrdersHandler, updateOrderStatusHandler }
