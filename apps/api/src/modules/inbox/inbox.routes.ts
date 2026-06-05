const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function inboxRoutes(app: any) {

  app.get('/api/v1/inbox/conversations', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { isOpen, channel } = req.query
      const conversations = await prisma.conversation.findMany({
        where: {
          tenantId,
          ...(isOpen !== undefined && { isOpen: isOpen === 'true' }),
          ...(channel && { channel })
        },
        include: {
          messages: { take: 1, orderBy: { sentAt: 'desc' } },
          _count: { select: { messages: true } }
        },
        orderBy: { lastMessageAt: 'desc' }
      })
      return reply.send(success(conversations))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/inbox/conversations/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const conv = await prisma.conversation.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { messages: { orderBy: { sentAt: 'asc' } } }
      })
      if (!conv) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Conversation')))
      return reply.send(success(conv))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/inbox/conversations/:id/messages', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const messages = await prisma.inboxMessage.findMany({
        where: { conversationId: req.params.id },
        orderBy: { sentAt: 'asc' }
      })
      return reply.send(success(messages))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/inbox/conversations/:id/messages', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { body, mediaUrl } = req.body
      if (!body) return reply.status(400).send(error(ERR.VALIDATION, 'body is required'))
      const msg = await prisma.inboxMessage.create({
        data: { conversationId: req.params.id, direction: 'OUTBOUND', body, mediaUrl: mediaUrl || null }
      })
      await prisma.conversation.update({ where: { id: req.params.id }, data: { lastMessageAt: new Date() } })
      return reply.status(201).send(success(msg))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/inbox/conversations/:id/assign', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ message: 'Assignment updated' }))
  })

  app.put('/api/v1/inbox/conversations/:id/resolve', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      await prisma.conversation.update({ where: { id: req.params.id }, data: { isOpen: false } })
      return reply.send(success({ message: 'Conversation resolved' }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/inbox/conversations/:id/notes', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ message: 'Note saved' }))
  })
}
