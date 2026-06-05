const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function broadcastsRoutes(app: any) {

  app.get('/api/v1/broadcasts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const broadcasts = await prisma.broadcast.findMany({
        where: { tenantId: req.user.tenantId },
        include: { _count: { select: { recipients: true } } },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(broadcasts))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/broadcasts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, channel, message, mediaUrl, scheduledAt } = req.body
      if (!name || !channel || !message) return reply.status(400).send(error(ERR.VALIDATION, 'name, channel, message are required'))
      const broadcast = await prisma.broadcast.create({
        data: {
          tenantId: req.user.tenantId, name, channel, message,
          mediaUrl: mediaUrl || null,
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null
        }
      })
      return reply.status(201).send(success(broadcast))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/broadcasts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const broadcast = await prisma.broadcast.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { recipients: true }
      })
      if (!broadcast) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Broadcast')))
      return reply.send(success(broadcast))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/broadcasts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.broadcast.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Broadcast')))
      const { name, message, scheduledAt } = req.body
      const broadcast = await prisma.broadcast.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name }),
          ...(message && { message }),
          ...(scheduledAt !== undefined && { scheduledAt: scheduledAt ? new Date(scheduledAt) : null })
        }
      })
      return reply.send(success(broadcast))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/broadcasts/:id/send', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.broadcast.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Broadcast')))
      await prisma.broadcast.update({
        where: { id: req.params.id },
        data: { status: 'SENT', sentAt: new Date() }
      })
      return reply.send(success({ message: 'Broadcast queued for sending' }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/broadcasts/:id/stats', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const [total, sent] = await Promise.all([
        prisma.broadcastRecipient.count({ where: { broadcastId: req.params.id } }),
        prisma.broadcastRecipient.count({ where: { broadcastId: req.params.id, status: 'SENT' } })
      ])
      return reply.send(success({ total, sent, pending: total - sent }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
