const prisma = require('../../lib/prisma')
const { success, list, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function contactsRoutes(app: any) {

  app.get('/api/v1/contacts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { page = 1, per_page = 25, search } = req.query
      const where: any = {
        tenantId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
            { email: { contains: search, mode: 'insensitive' } }
          ]
        })
      }
      const [contacts, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: { _count: { select: { orders: true } } },
          skip: (Number(page) - 1) * Number(per_page),
          take: Number(per_page),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.customer.count({ where })
      ])
      return reply.send(list(contacts, total, Number(page), Number(per_page)))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/contacts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { phone, name, email } = req.body
      if (!phone) return reply.status(400).send(error(ERR.VALIDATION, 'phone is required'))
      const existing = await prisma.customer.findUnique({
        where: { tenantId_phone: { tenantId: req.user.tenantId, phone } }
      })
      if (existing) return reply.status(409).send(error(ERR.CONFLICT, 'Contact with this phone already exists'))
      const contact = await prisma.customer.create({
        data: { tenantId: req.user.tenantId, phone, name: name || null, email: email || null, addresses: [] }
      })
      return reply.status(201).send(success(contact))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/contacts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const contact = await prisma.customer.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { orders: { take: 5, orderBy: { createdAt: 'desc' } } }
      })
      if (!contact) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Contact')))
      return reply.send(success(contact))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/contacts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.customer.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Contact')))
      const { name, email, phone } = req.body
      const contact = await prisma.customer.update({
        where: { id: req.params.id },
        data: {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email }),
          ...(phone && { phone })
        }
      })
      return reply.send(success(contact))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/contacts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.customer.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Contact')))
      await prisma.customer.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Contact deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/contacts/:id/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const orders = await prisma.order.findMany({
        where: { customerId: req.params.id, tenantId: req.user.tenantId },
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(orders))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/contacts/:id/conversations', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const contact = await prisma.customer.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!contact) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Contact')))
      const conversations = await prisma.conversation.findMany({
        where: { tenantId: req.user.tenantId, customerId: req.params.id },
        include: { messages: { take: 1, orderBy: { sentAt: 'desc' } } },
        orderBy: { lastMessageAt: 'desc' }
      })
      return reply.send(success(conversations))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
