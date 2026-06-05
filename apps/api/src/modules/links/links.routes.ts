const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

function generateShortCode(): string {
  return Math.random().toString(36).substring(2, 8)
}

module.exports = async function linksRoutes(app: any) {

  app.get('/api/v1/links', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const links = await prisma.buyLink.findMany({
        where: { tenantId: req.user.tenantId },
        include: {
          product: { select: { name: true, price: true, images: true } },
          table: true,
          _count: { select: { clicks: true } }
        },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(links))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/links', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { productId, source, campaign, skin, accessType, accessKey, userId, tableId } = req.body
      if (!productId) return reply.status(400).send(error(ERR.VALIDATION, 'productId is required'))

      const product = await prisma.product.findFirst({ where: { id: productId, tenantId: req.user.tenantId } })
      if (!product) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))

      let shortCode = generateShortCode()
      while (await prisma.buyLink.findUnique({ where: { shortCode } })) {
        shortCode = generateShortCode()
      }

      const link = await prisma.buyLink.create({
        data: {
          tenantId: req.user.tenantId, productId, shortCode,
          source: source || 'OTHER',
          campaign: campaign || null,
          skin: skin || 'SOCIAL',
          accessType: accessType || 'OPEN',
          accessKey: accessKey || null,
          userId: userId || null,
          tableId: tableId || null
        },
        include: { product: true, table: true }
      })

      return reply.status(201).send(success(link))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/links/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const link = await prisma.buyLink.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { product: true, table: true, _count: { select: { clicks: true } } }
      })
      if (!link) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))
      return reply.send(success(link))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/links/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.buyLink.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))
      const d = req.body
      const link = await prisma.buyLink.update({
        where: { id: req.params.id },
        data: {
          ...(d.isActive !== undefined && { isActive: d.isActive }),
          ...(d.skin && { skin: d.skin }),
          ...(d.accessType && { accessType: d.accessType }),
          ...(d.accessKey !== undefined && { accessKey: d.accessKey }),
          ...(d.source && { source: d.source }),
          ...(d.campaign !== undefined && { campaign: d.campaign }),
          ...(d.userId !== undefined && { userId: d.userId }),
          ...(d.tableId !== undefined && { tableId: d.tableId })
        }
      })
      return reply.send(success(link))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/links/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.buyLink.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))
      await prisma.buyLink.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Link deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/links/:id/analytics', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const [clicks, converted] = await Promise.all([
        prisma.linkClick.count({ where: { linkId: req.params.id } }),
        prisma.linkClick.count({ where: { linkId: req.params.id, converted: true } })
      ])
      return reply.send(success({ clicks, converted, conversionRate: clicks ? (converted / clicks * 100).toFixed(1) : 0 }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/links/:id/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const link = await prisma.buyLink.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!link) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))
      const orders = await prisma.order.findMany({
        where: { tenantId: req.user.tenantId, linkId: req.params.id },
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(orders))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
