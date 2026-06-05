const prisma = require('../lib/prisma')

function generateShortCode(length = 7) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let code = ''
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

module.exports = async function buyLinkRoutes(app: any) {

  // List buy links for tenant
  app.get('/v1/buy-links', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { page = 1, limit = 20, productId } = request.query

      const where: any = { tenantId }
      if (productId) where.productId = productId

      const [links, total] = await Promise.all([
        prisma.buyLink.findMany({
          where,
          include: {
            product: { select: { name: true, images: true, price: true } },
            _count: { select: { clicks: true } }
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.buyLink.count({ where })
      ])

      return reply.send({ code: 0, data: links, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Create buy link
  app.post('/v1/buy-links', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { productId, source = 'OTHER', campaign, ref } = request.body

      const product = await prisma.product.findFirst({ where: { id: productId, tenantId } })
      if (!product) return reply.status(404).send({ code: 1002, error: 'Product not found' })

      // Ensure unique short code
      let shortCode = generateShortCode()
      while (await prisma.buyLink.findUnique({ where: { shortCode } })) {
        shortCode = generateShortCode()
      }

      const link = await prisma.buyLink.create({
        data: { tenantId, productId, shortCode, source, campaign: campaign || null, ref: ref || null },
        include: { product: { select: { name: true, images: true, price: true } } }
      })

      return reply.status(201).send({ code: 0, data: link })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Toggle active/inactive
  app.put('/v1/buy-links/:id/toggle', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.buyLink.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Buy link not found' })
      const link = await prisma.buyLink.update({ where: { id }, data: { isActive: !existing.isActive } })
      return reply.send({ code: 0, data: link })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Delete buy link
  app.delete('/v1/buy-links/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.buyLink.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Buy link not found' })
      await prisma.buyLink.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Buy link deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get link click stats
  app.get('/v1/buy-links/:id/stats', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const link = await prisma.buyLink.findFirst({ where: { id, tenantId } })
      if (!link) return reply.status(404).send({ code: 1002, error: 'Buy link not found' })

      const [totalClicks, conversions, clicksBySource] = await Promise.all([
        prisma.linkClick.count({ where: { linkId: id } }),
        prisma.linkClick.count({ where: { linkId: id, converted: true } }),
        prisma.linkClick.groupBy({
          by: ['source'],
          where: { linkId: id },
          _count: true
        })
      ])

      return reply.send({
        code: 0,
        data: {
          totalClicks,
          conversions,
          conversionRate: totalClicks > 0 ? ((conversions / totalClicks) * 100).toFixed(1) : '0.0',
          clicksBySource
        }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
