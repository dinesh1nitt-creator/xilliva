const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function paymentsRoutes(app: any) {

  app.get('/api/v1/payments', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const payments = await prisma.payment.findMany({
        where: { order: { tenantId: req.user.tenantId } },
        include: { order: { select: { orderNumber: true, total: true } } },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(payments))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/payments/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const payment = await prisma.payment.findFirst({
        where: { id: req.params.id, order: { tenantId: req.user.tenantId } },
        include: { order: true }
      })
      if (!payment) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Payment')))
      return reply.send(success(payment))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/payments/cash', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { orderId, amount } = req.body
      if (!orderId || !amount) return reply.status(400).send(error(ERR.VALIDATION, 'orderId and amount are required'))

      const order = await prisma.order.findFirst({ where: { id: orderId, tenantId: req.user.tenantId } })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))

      const [payment] = await prisma.$transaction([
        prisma.payment.create({
          data: { orderId, amount: Number(amount), currency: 'INR', method: 'CASH', status: 'PAID' }
        }),
        prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID', status: 'CONFIRMED' } })
      ])

      return reply.status(201).send(success(payment))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/payments/create-link', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ message: 'Cashfree payment link creation — configure CASHFREE credentials' }))
  })

  app.post('/api/v1/payments/verify', async (req: any, reply: any) => {
    return reply.send(success({ message: 'Payment verification webhook — configure Cashfree' }))
  })

  app.get('/api/v1/payments/wallet/balance', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ balance: 0, currency: 'INR' }))
  })

  app.get('/api/v1/payments/wallet/transactions', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success([]))
  })
}
