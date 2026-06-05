const prisma = require('../../lib/prisma')
const { success, list, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function productsRoutes(app: any) {

  app.get('/api/v1/products', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { page = 1, per_page = 25, search, category_id, is_active } = req.query

      const where: any = {
        tenantId,
        ...(search && { name: { contains: search, mode: 'insensitive' } }),
        ...(category_id && { categoryId: category_id }),
        ...(is_active !== undefined && { isActive: is_active === 'true' })
      }

      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where,
          include: { category: true, variants: true },
          skip: (Number(page) - 1) * Number(per_page),
          take: Number(per_page),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.product.count({ where })
      ])

      return reply.send(list(products, total, Number(page), Number(per_page)))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/products/low-stock', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const products = await prisma.product.findMany({
        where: {
          tenantId,
          isActive: true,
          AND: [{ stock: { lte: prisma.product.fields?.lowStockAlert || 5 } }]
        },
        orderBy: { stock: 'asc' }
      })
      return reply.send(success(products))
    } catch {
      // fallback using raw comparison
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
    }
  })

  app.get('/api/v1/products/barcode/:barcode', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const product = await prisma.product.findFirst({
        where: { barcode: req.params.barcode, tenantId },
        include: { category: true, variants: true }
      })
      if (!product) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))
      return reply.send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/products/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const product = await prisma.product.findFirst({
        where: { id: req.params.id, tenantId },
        include: { category: true, variants: true }
      })
      if (!product) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))
      return reply.send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/products', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const {
        name, description, price, comparePrice, cost, sku, barcode, stock,
        images, categoryId, isActive, isFeatured, weight, variants,
        hsnCode, sacCode, taxRate, taxType, unit, lowStockAlert
      } = req.body

      if (!name || price === undefined) {
        return reply.status(400).send(error(ERR.VALIDATION, 'name and price are required'))
      }

      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

      const product = await prisma.product.create({
        data: {
          tenantId, name, slug,
          description: description || null,
          price: Number(price),
          comparePrice: comparePrice ? Number(comparePrice) : null,
          cost: cost ? Number(cost) : null,
          sku: sku || null,
          barcode: barcode || null,
          stock: Number(stock) || 0,
          images: images || [],
          categoryId: categoryId || null,
          isActive: isActive !== false,
          isFeatured: isFeatured || false,
          weight: weight ? Number(weight) : null,
          hsnCode: hsnCode || null,
          sacCode: sacCode || null,
          taxRate: taxRate ? Number(taxRate) : null,
          taxType: taxType || 'EXCLUSIVE',
          unit: unit || null,
          lowStockAlert: lowStockAlert ? Number(lowStockAlert) : 5,
          ...(variants && {
            variants: {
              create: variants.map((v: any) => ({
                name: v.name, value: v.value || v.name,
                price: v.price ? Number(v.price) : null,
                stock: Number(v.stock) || 0,
                sku: v.sku || null
              }))
            }
          })
        },
        include: { category: true, variants: true }
      })

      return reply.status(201).send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/products/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const existing = await prisma.product.findFirst({ where: { id: req.params.id, tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))

      const d = req.body
      const product = await prisma.product.update({
        where: { id: req.params.id },
        data: {
          ...(d.name && { name: d.name }),
          ...(d.description !== undefined && { description: d.description }),
          ...(d.price !== undefined && { price: Number(d.price) }),
          ...(d.comparePrice !== undefined && { comparePrice: d.comparePrice ? Number(d.comparePrice) : null }),
          ...(d.cost !== undefined && { cost: d.cost ? Number(d.cost) : null }),
          ...(d.sku !== undefined && { sku: d.sku }),
          ...(d.barcode !== undefined && { barcode: d.barcode }),
          ...(d.stock !== undefined && { stock: Number(d.stock) }),
          ...(d.images !== undefined && { images: d.images }),
          ...(d.categoryId !== undefined && { categoryId: d.categoryId }),
          ...(d.isActive !== undefined && { isActive: d.isActive }),
          ...(d.isFeatured !== undefined && { isFeatured: d.isFeatured }),
          ...(d.hsnCode !== undefined && { hsnCode: d.hsnCode }),
          ...(d.sacCode !== undefined && { sacCode: d.sacCode }),
          ...(d.taxRate !== undefined && { taxRate: d.taxRate ? Number(d.taxRate) : null }),
          ...(d.taxType !== undefined && { taxType: d.taxType }),
          ...(d.unit !== undefined && { unit: d.unit }),
          ...(d.lowStockAlert !== undefined && { lowStockAlert: Number(d.lowStockAlert) })
        },
        include: { category: true, variants: true }
      })

      return reply.send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/products/:id/active', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const existing = await prisma.product.findFirst({ where: { id: req.params.id, tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))
      const product = await prisma.product.update({
        where: { id: req.params.id },
        data: { isActive: !existing.isActive }
      })
      return reply.send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/products/:id/stock', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const existing = await prisma.product.findFirst({ where: { id: req.params.id, tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))
      const product = await prisma.product.update({
        where: { id: req.params.id },
        data: { stock: Number(req.body.stock) }
      })
      return reply.send(success(product))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/products/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const existing = await prisma.product.findFirst({ where: { id: req.params.id, tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Product')))
      await prisma.product.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Product deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
