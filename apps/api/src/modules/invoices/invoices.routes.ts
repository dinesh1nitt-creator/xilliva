const prisma = require('../../lib/prisma')
const { success, list, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function invoicesRoutes(app: any) {

  app.get('/api/v1/invoices', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { page = 1, per_page = 25 } = req.query
      const [orders, total] = await Promise.all([
        prisma.order.findMany({
          where: { tenantId, paymentStatus: { in: ['PAID', 'UNPAID', 'PARTIAL'] } },
          include: { storefrontCustomer: true, items: true, payment: true },
          skip: (Number(page) - 1) * Number(per_page),
          take: Number(per_page),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where: { tenantId } })
      ])
      return reply.send(list(orders, total, Number(page), Number(per_page)))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/invoices', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.status(201).send(success({ message: 'Invoice creation — use orders endpoint' }))
  })

  app.get('/api/v1/invoices/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const order = await prisma.order.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { storefrontCustomer: true, items: { include: { product: true } }, payment: true, delivery: true }
      })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Invoice')))
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/invoices/:id/status', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.order.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Invoice')))
      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: { paymentStatus: req.body.paymentStatus }
      })
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/invoices/:id/send', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ message: 'Invoice sent (stub — integrate email/WhatsApp)' }))
  })

  app.get('/api/v1/invoices/:id/pdf', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ message: 'PDF generation (stub — integrate PDF library)' }))
  })
}
