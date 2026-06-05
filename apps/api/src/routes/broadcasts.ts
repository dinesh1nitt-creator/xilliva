const prisma = require('../lib/prisma')

module.exports = async function broadcastRoutes(app: any) {

  // List broadcasts
  app.get('/v1/broadcasts', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { status, page = 1, limit = 20 } = request.query

      const where: any = { tenantId }
      if (status) where.status = status

      const [broadcasts, total] = await Promise.all([
        prisma.broadcast.findMany({
          where,
          include: { _count: { select: { recipients: true } } },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.broadcast.count({ where })
      ])

      return reply.send({ code: 0, data: broadcasts, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get single broadcast with stats
  app.get('/v1/broadcasts/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const broadcast = await prisma.broadcast.findFirst({
        where: { id, tenantId },
        include: {
          recipients: { orderBy: { sentAt: 'desc' }, take: 50 }
        }
      })
      if (!broadcast) return reply.status(404).send({ code: 1002, error: 'Broadcast not found' })

      const stats = {
        total: broadcast.recipients.length,
        sent: broadcast.recipients.filter((r: any) => r.status === 'SENT').length,
        failed: broadcast.recipients.filter((r: any) => r.status === 'FAILED').length,
        pending: broadcast.recipients.filter((r: any) => r.status === 'PENDING').length
      }

      return reply.send({ code: 0, data: { ...broadcast, stats } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Create broadcast (draft)
  app.post('/v1/broadcasts', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { name, channel, message, mediaUrl, scheduledAt, recipients } = request.body

      if (!name || !channel || !message) return reply.status(400).send({ code: 1003, error: 'name, channel, and message are required' })
      if (!recipients?.length) return reply.status(400).send({ code: 1003, error: 'recipients list is required' })

      const broadcast = await prisma.broadcast.create({
        data: {
          tenantId,
          name,
          channel,
          message,
          mediaUrl: mediaUrl || null,
          status: scheduledAt ? 'SCHEDULED' : 'DRAFT',
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
          recipients: {
            create: recipients.map((r: any) => ({
              customerId: r.customerId || null,
              handle: r.handle,
              status: 'PENDING'
            }))
          }
        },
        include: { _count: { select: { recipients: true } } }
      })

      return reply.status(201).send({ code: 0, data: broadcast })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Send broadcast now
  app.post('/v1/broadcasts/:id/send', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const broadcast = await prisma.broadcast.findFirst({
        where: { id, tenantId },
        include: { recipients: true }
      })
      if (!broadcast) return reply.status(404).send({ code: 1002, error: 'Broadcast not found' })
      if (broadcast.status === 'SENT') return reply.status(400).send({ code: 1009, error: 'Already sent' })

      await prisma.broadcast.update({ where: { id }, data: { status: 'SENDING' } })

      // TODO: Enqueue each recipient to a job queue (Bull/BullMQ) for actual sending
      // via WhatsApp Business API or Instagram Graph API.
      // For now: mark all as SENT to simulate.
      await prisma.broadcastRecipient.updateMany({
        where: { broadcastId: id },
        data: { status: 'SENT', sentAt: new Date() }
      })

      await prisma.broadcast.update({ where: { id }, data: { status: 'SENT', sentAt: new Date() } })

      return reply.send({ code: 0, data: { sent: broadcast.recipients.length } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Delete draft broadcast
  app.delete('/v1/broadcasts/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const broadcast = await prisma.broadcast.findFirst({ where: { id, tenantId } })
      if (!broadcast) return reply.status(404).send({ code: 1002, error: 'Broadcast not found' })
      if (broadcast.status === 'SENDING') return reply.status(400).send({ code: 1010, error: 'Cannot delete a broadcast that is sending' })

      await prisma.broadcastRecipient.deleteMany({ where: { broadcastId: id } })
      await prisma.broadcast.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Broadcast deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
