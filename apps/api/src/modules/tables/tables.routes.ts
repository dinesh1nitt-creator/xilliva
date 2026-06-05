const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function tablesRoutes(app: any) {

  app.get('/api/v1/tables', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const tables = await prisma.table.findMany({
        where: { tenantId: req.user.tenantId },
        include: { _count: { select: { links: true } } },
        orderBy: { name: 'asc' }
      })
      return reply.send(success(tables))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/tables', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, capacity, qrCode } = req.body
      if (!name) return reply.status(400).send(error(ERR.VALIDATION, 'name is required'))
      const table = await prisma.table.create({
        data: { tenantId: req.user.tenantId, name, capacity: capacity ? Number(capacity) : null, qrCode: qrCode || null }
      })
      return reply.status(201).send(success(table))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/tables/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const table = await prisma.table.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!table) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Table')))
      return reply.send(success(table))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/tables/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.table.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Table')))
      const { name, capacity, isActive, qrCode } = req.body
      const table = await prisma.table.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name }),
          ...(capacity !== undefined && { capacity: capacity ? Number(capacity) : null }),
          ...(isActive !== undefined && { isActive }),
          ...(qrCode !== undefined && { qrCode })
        }
      })
      return reply.send(success(table))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/tables/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.table.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Table')))
      await prisma.table.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Table deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/tables/:id/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const orders = await prisma.order.findMany({
        where: { tableId: req.params.id, tenantId: req.user.tenantId },
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(orders))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
