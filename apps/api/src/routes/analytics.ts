const prisma = require('../lib/prisma')

module.exports = async function analyticsRoutes(app: any) {

  // Overview: revenue, orders, customers, conversion rate
  app.get('/v1/analytics/overview', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { days = 30 } = request.query
      const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const [totalOrders, paidOrders, totalCustomers, revenue, topProducts] = await Promise.all([
        prisma.order.count({ where: { tenantId, createdAt: { gte: since } } }),
        prisma.order.count({ where: { tenantId, paymentStatus: 'PAID', createdAt: { gte: since } } }),
        prisma.customer.count({ where: { tenantId, createdAt: { gte: since } } }),
        prisma.order.aggregate({
          where: { tenantId, paymentStatus: 'PAID', createdAt: { gte: since } },
          _sum: { total: true },
          _avg: { total: true }
        }),
        prisma.orderItem.groupBy({
          by: ['productId', 'name'],
          where: { order: { tenantId, createdAt: { gte: since } } },
          _sum: { quantity: true, total: true },
          orderBy: { _sum: { total: 'desc' } },
          take: 5
        })
      ])

      return reply.send({
        code: 0,
        data: {
          days: Number(days),
          totalOrders,
          paidOrders,
          totalCustomers,
          revenue: revenue._sum.total || 0,
          avgOrderValue: revenue._avg.total || 0,
          topProducts
        }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Revenue over time (daily buckets)
  app.get('/v1/analytics/revenue', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { days = 30 } = request.query
      const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const orders = await prisma.order.findMany({
        where: { tenantId, paymentStatus: 'PAID', createdAt: { gte: since } },
        select: { createdAt: true, total: true },
        orderBy: { createdAt: 'asc' }
      })

      // Bucket by day
      const buckets: Record<string, number> = {}
      for (const order of orders) {
        const day = order.createdAt.toISOString().slice(0, 10)
        buckets[day] = (buckets[day] || 0) + order.total
      }

      const chart = Object.entries(buckets).map(([date, revenue]) => ({ date, revenue }))
      return reply.send({ code: 0, data: chart })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Top products by revenue
  app.get('/v1/analytics/products', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { days = 30, limit = 10 } = request.query
      const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const topProducts = await prisma.orderItem.groupBy({
        by: ['productId', 'name'],
        where: { order: { tenantId, createdAt: { gte: since } } },
        _sum: { quantity: true, total: true },
        _count: true,
        orderBy: { _sum: { total: 'desc' } },
        take: Number(limit)
      })

      return reply.send({ code: 0, data: topProducts })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Orders by source / channel
  app.get('/v1/analytics/channels', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { days = 30 } = request.query
      const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const bySource = await prisma.order.groupBy({
        by: ['source'],
        where: { tenantId, createdAt: { gte: since } },
        _count: true,
        _sum: { total: true }
      })

      return reply.send({ code: 0, data: bySource })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Buy link performance
  app.get('/v1/analytics/buy-links', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { days = 30 } = request.query
      const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const links = await prisma.buyLink.findMany({
        where: { tenantId },
        include: {
          product: { select: { name: true } },
          _count: { select: { clicks: true } },
          clicks: {
            where: { createdAt: { gte: since } },
            select: { converted: true }
          }
        }
      })

      const data = links.map((link: any) => {
        const clicks = link.clicks.length
        const conversions = link.clicks.filter((c: any) => c.converted).length
        return {
          id: link.id,
          shortCode: link.shortCode,
          source: link.source,
          product: link.product.name,
          clicks,
          conversions,
          conversionRate: clicks > 0 ? ((conversions / clicks) * 100).toFixed(1) : '0.0',
          isActive: link.isActive
        }
      })

      return reply.send({ code: 0, data })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Stock alerts (low stock products)
  app.get('/v1/analytics/stock-alerts', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { threshold = 5 } = request.query

      const products = await prisma.product.findMany({
        where: { tenantId, isActive: true, stock: { lte: Number(threshold) } },
        select: { id: true, name: true, sku: true, stock: true, images: true },
        orderBy: { stock: 'asc' }
      })

      return reply.send({ code: 0, data: products })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
