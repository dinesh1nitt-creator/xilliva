const prisma = require('../../lib/prisma')
const { success, list, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function inventoryRoutes(app: any) {

  app.get('/api/v1/inventory', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { page = 1, per_page = 25 } = req.query
      const [logs, total] = await Promise.all([
        prisma.inventoryLog.findMany({
          where: { tenantId },
          include: { product: { select: { name: true } } },
          skip: (Number(page) - 1) * Number(per_page),
          take: Number(per_page),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.inventoryLog.count({ where: { tenantId } })
      ])
      return reply.send(list(logs, total, Number(page), Number(per_page)))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/inventory/adjust', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { productId, variantId, type, quantity, costPrice, salePrice, reference, notes } = req.body

      if (!productId || !type || quantity === undefined) {
        return reply.status(400).send(error(ERR.VALIDATION, 'productId, type and quantity are required'))
      }

      const product = await prisma.product.findFirst({ where: { id: productId, tenantId } })
      if (!product) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))

      const [log] = await prisma.$transaction([
        prisma.inventoryLog.create({
          data: {
            tenantId, productId, variantId: variantId || null, type,
            quantity: Number(quantity),
            costPrice: costPrice ? Number(costPrice) : null,
            salePrice: salePrice ? Number(salePrice) : null,
            reference: reference || null, notes: notes || null
          }
        }),
        type === 'IN'
          ? prisma.product.update({ where: { id: productId }, data: { stock: { increment: Number(quantity) } } })
          : type === 'OUT'
            ? prisma.product.update({ where: { id: productId }, data: { stock: { decrement: Number(quantity) } } })
            : prisma.product.update({ where: { id: productId }, data: { stock: Number(quantity) } })
      ])

      return reply.status(201).send(success(log))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/inventory/product/:productId', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const logs = await prisma.inventoryLog.findMany({
        where: { tenantId, productId: req.params.productId },
        orderBy: { createdAt: 'asc' }
      })
      return reply.send(success(logs))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/inventory/low-stock', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const products = await prisma.$queryRaw`
        SELECT * FROM "Product"
        WHERE "tenantId" = ${tenantId} AND "isActive" = true AND stock <= "lowStockAlert"
        ORDER BY stock ASC`
      return reply.send(success(products))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
