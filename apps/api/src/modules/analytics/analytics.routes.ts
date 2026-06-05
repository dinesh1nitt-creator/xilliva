const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

function periodDate(period: string): Date {
  const now = new Date()
  if (period === 'day') return new Date(now.setDate(now.getDate() - 1))
  if (period === 'week') return new Date(now.setDate(now.getDate() - 7))
  if (period === 'month') return new Date(now.setMonth(now.getMonth() - 1))
  return new Date(now.setDate(now.getDate() - 7))
}

module.exports = async function analyticsRoutes(app: any) {

  app.get('/api/v1/analytics/overview', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const since = periodDate('week')

      const [orders, revenue, conversations, totalOrders] = await Promise.all([
        prisma.order.count({ where: { tenantId, createdAt: { gte: since } } }),
        prisma.order.aggregate({ where: { tenantId, paymentStatus: 'PAID', createdAt: { gte: since } }, _sum: { total: true } }),
        prisma.conversation.count({ where: { tenantId, isOpen: true } }),
        prisma.order.count({ where: { tenantId } })
      ])

      return reply.send(success({
        orders, revenue: revenue._sum.total || 0, openConversations: conversations, totalOrders
      }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/revenue', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { period = 'week' } = req.query
      const since = periodDate(period)
      const result = await prisma.order.groupBy({
        by: ['createdAt'],
        where: { tenantId, paymentStatus: 'PAID', createdAt: { gte: since } },
        _sum: { total: true },
        orderBy: { createdAt: 'asc' }
      })
      return reply.send(success(result))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { period = 'week' } = req.query
      const since = periodDate(period)
      const result = await prisma.order.groupBy({
        by: ['status'],
        where: { tenantId, createdAt: { gte: since } },
        _count: true
      })
      return reply.send(success(result))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/products', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const topItems = await prisma.orderItem.groupBy({
        by: ['productId', 'name'],
        where: { order: { tenantId } },
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { total: 'desc' } },
        take: 10
      })
      return reply.send(success(topItems))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/channels', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const result = await prisma.order.groupBy({
        by: ['source'],
        where: { tenantId },
        _count: true,
        _sum: { total: true }
      })
      return reply.send(success(result))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/links', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const links = await prisma.buyLink.findMany({
        where: { tenantId },
        include: {
          _count: { select: { clicks: true } },
          product: { select: { name: true } }
        },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(links))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/analytics/conversations', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const [total, open, unread] = await Promise.all([
        prisma.conversation.count({ where: { tenantId } }),
        prisma.conversation.count({ where: { tenantId, isOpen: true } }),
        prisma.inboxMessage.count({ where: { isRead: false, conversation: { tenantId } } })
      ])
      return reply.send(success({ total, open, unread }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
