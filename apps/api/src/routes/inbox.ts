const prisma = require('../lib/prisma')

module.exports = async function inboxRoutes(app: any) {

  // List conversations (both WhatsApp + Instagram)
  app.get('/v1/inbox', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { channel, isOpen, page = 1, limit = 20 } = request.query

      const where: any = { tenantId }
      if (channel) where.channel = channel
      if (isOpen !== undefined) where.isOpen = isOpen === 'true'

      const [conversations, total] = await Promise.all([
        prisma.conversation.findMany({
          where,
          include: {
            messages: { orderBy: { sentAt: 'desc' }, take: 1 }
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { lastMessageAt: 'desc' }
        }),
        prisma.conversation.count({ where })
      ])

      return reply.send({ code: 0, data: conversations, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get single conversation with all messages
  app.get('/v1/inbox/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const conversation = await prisma.conversation.findFirst({
        where: { id, tenantId },
        include: {
          messages: { orderBy: { sentAt: 'asc' } }
        }
      })
      if (!conversation) return reply.status(404).send({ code: 1002, error: 'Conversation not found' })

      // Mark all inbound messages as read
      await prisma.inboxMessage.updateMany({
        where: { conversationId: id, direction: 'INBOUND', isRead: false },
        data: { isRead: true }
      })

      return reply.send({ code: 0, data: conversation })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Send a reply (outbound message)
  app.post('/v1/inbox/:id/reply', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { body, mediaUrl } = request.body

      const conversation = await prisma.conversation.findFirst({ where: { id, tenantId } })
      if (!conversation) return reply.status(404).send({ code: 1002, error: 'Conversation not found' })

      const message = await prisma.inboxMessage.create({
        data: { conversationId: id, direction: 'OUTBOUND', body, mediaUrl: mediaUrl || null, isRead: true }
      })

      await prisma.conversation.update({ where: { id }, data: { lastMessageAt: new Date() } })

      // TODO: Actually send via WhatsApp Business API / Instagram Graph API
      // For now we record the outbound message and return it

      return reply.status(201).send({ code: 0, data: message })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Close / reopen conversation
  app.put('/v1/inbox/:id/status', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { isOpen } = request.body

      const conversation = await prisma.conversation.findFirst({ where: { id, tenantId } })
      if (!conversation) return reply.status(404).send({ code: 1002, error: 'Conversation not found' })

      const updated = await prisma.conversation.update({ where: { id }, data: { isOpen } })
      return reply.send({ code: 0, data: updated })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // WhatsApp webhook (inbound messages from Meta)
  app.post('/webhooks/whatsapp', async (request: any, reply: any) => {
    try {
      const payload = request.body
      const entry = payload?.entry?.[0]
      const changes = entry?.changes?.[0]
      const value = changes?.value

      if (!value?.messages?.length) return reply.send({ status: 'ok' })

      const waMessage = value.messages[0]
      const waContact = value.contacts?.[0]
      const phoneNumberId = value.metadata?.phone_number_id

      // Find tenant by WhatsApp phone number ID (stored in tenant settings - for now skip tenant resolution)
      const externalId = waMessage.from
      const channel = 'WHATSAPP'

      // For demo: store in first active tenant (production would resolve by phoneNumberId)
      const tenant = await prisma.tenant.findFirst({ where: { isActive: true } })
      if (!tenant) return reply.send({ status: 'ok' })

      let conversation = await prisma.conversation.findFirst({
        where: { tenantId: tenant.id, channel, externalId }
      })

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            tenantId: tenant.id,
            channel,
            externalId,
            customerName: waContact?.profile?.name || null,
            customerHandle: waMessage.from
          }
        })
      }

      const body = waMessage.text?.body || waMessage.caption || '[media]'
      const mediaUrl = waMessage.image?.id || waMessage.document?.id || null

      await prisma.inboxMessage.create({
        data: { conversationId: conversation.id, direction: 'INBOUND', body, mediaUrl, isRead: false }
      })

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { isOpen: true, lastMessageAt: new Date() }
      })

      return reply.send({ status: 'ok' })
    } catch (err) {
      return reply.status(500).send({ error: String(err) })
    }
  })

  // WhatsApp webhook verification (GET challenge from Meta)
  app.get('/webhooks/whatsapp', async (request: any, reply: any) => {
    const { 'hub.mode': mode, 'hub.challenge': challenge, 'hub.verify_token': verifyToken } = request.query
    if (mode === 'subscribe' && verifyToken === (process.env.WHATSAPP_VERIFY_TOKEN || 'squiggly_verify')) {
      return reply.send(Number(challenge))
    }
    return reply.status(403).send({ error: 'Forbidden' })
  })

  // Instagram webhook (inbound DMs from Meta)
  app.post('/webhooks/instagram', async (request: any, reply: any) => {
    try {
      const payload = request.body
      const entry = payload?.entry?.[0]
      const messaging = entry?.messaging?.[0]

      if (!messaging?.message) return reply.send({ status: 'ok' })

      const externalId = messaging.sender?.id
      const body = messaging.message?.text || '[media]'
      const channel = 'INSTAGRAM'

      const tenant = await prisma.tenant.findFirst({ where: { isActive: true } })
      if (!tenant) return reply.send({ status: 'ok' })

      let conversation = await prisma.conversation.findFirst({
        where: { tenantId: tenant.id, channel, externalId }
      })

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: { tenantId: tenant.id, channel, externalId, customerHandle: externalId }
        })
      }

      await prisma.inboxMessage.create({
        data: { conversationId: conversation.id, direction: 'INBOUND', body, isRead: false }
      })

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { isOpen: true, lastMessageAt: new Date() }
      })

      return reply.send({ status: 'ok' })
    } catch (err) {
      return reply.status(500).send({ error: String(err) })
    }
  })

  // Instagram webhook verification
  app.get('/webhooks/instagram', async (request: any, reply: any) => {
    const { 'hub.mode': mode, 'hub.challenge': challenge, 'hub.verify_token': verifyToken } = request.query
    if (mode === 'subscribe' && verifyToken === (process.env.INSTAGRAM_VERIFY_TOKEN || 'squiggly_verify')) {
      return reply.send(Number(challenge))
    }
    return reply.status(403).send({ error: 'Forbidden' })
  })
}
