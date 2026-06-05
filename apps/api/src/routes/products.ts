const prisma = require('../lib/prisma')

module.exports = async function productRoutes(app, options) {

  // GET all products
  app.get('/v1/products', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { page = 1, limit = 20, search, categoryId, isActive } = request.query

      const where = {
        tenantId,
        ...(search && { name: { contains: search, mode: 'insensitive' } }),
        ...(categoryId && { categoryId }),
        ...(isActive !== undefined && { isActive: isActive === 'true' })
      }

      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where,
          include: { category: true, variants: true },
          skip: (page - 1) * limit,
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.product.count({ where })
      ])

      return reply.send({
        code: 0,
        data: products,
        pagination: { page: Number(page), limit: Number(limit), total }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // GET single product
  app.get('/v1/products/:id', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const product = await prisma.product.findFirst({
        where: { id, tenantId },
        include: { category: true, variants: true }
      })

      if (!product) return reply.status(404).send({ code: 1002, error: 'Product not found' })
      return reply.send({ code: 0, data: product })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // GET product by barcode (POS)
  app.get('/v1/products/barcode/:barcode', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { barcode } = request.params

      const product = await prisma.product.findFirst({
        where: { barcode, tenantId },
        include: { category: true, variants: true }
      })

      if (!product) return reply.status(404).send({ code: 1002, error: 'Product not found' })
      return reply.send({ code: 0, data: product })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // CREATE product
  app.post('/v1/products', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const {
        name, description, price, comparePrice, cost,
        sku, barcode, stock, images, categoryId,
        isActive, isFeatured, weight, variants
      } = request.body

      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

      const product = await prisma.product.create({
        data: {
          tenantId,
          name,
          slug,
          description,
          price: Number(price),
          comparePrice: comparePrice ? Number(comparePrice) : null,
          cost: cost ? Number(cost) : null,
          sku,
          barcode,
          stock: Number(stock) || 0,
          images: images || [],
          categoryId: categoryId || null,
          isActive: isActive !== false,
          isFeatured: isFeatured || false,
          weight: weight ? Number(weight) : null,
          ...(variants && {
            variants: {
              create: variants.map(v => ({
                name: v.name,
                value: v.value,
                price: v.price ? Number(v.price) : null,
                stock: Number(v.stock) || 0,
                sku: v.sku || null
              }))
            }
          })
        },
        include: { category: true, variants: true }
      })

      return reply.status(201).send({ code: 0, data: product })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // UPDATE product
  app.put('/v1/products/:id', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const data = request.body

      const existing = await prisma.product.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Product not found' })

      const product = await prisma.product.update({
        where: { id },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.price !== undefined && { price: Number(data.price) }),
          ...(data.comparePrice !== undefined && { comparePrice: Number(data.comparePrice) }),
          ...(data.cost !== undefined && { cost: Number(data.cost) }),
          ...(data.sku !== undefined && { sku: data.sku }),
          ...(data.barcode !== undefined && { barcode: data.barcode }),
          ...(data.stock !== undefined && { stock: Number(data.stock) }),
          ...(data.images !== undefined && { images: data.images }),
          ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
          ...(data.weight !== undefined && { weight: Number(data.weight) })
        },
        include: { category: true, variants: true }
      })

      return reply.send({ code: 0, data: product })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // UPDATE stock
  app.put('/v1/products/:id/stock', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { stock } = request.body

      const existing = await prisma.product.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Product not found' })

      const product = await prisma.product.update({
        where: { id },
        data: { stock: Number(stock) }
      })

      return reply.send({ code: 0, data: product })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // DELETE product
  app.delete('/v1/products/:id', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params

      const existing = await prisma.product.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Product not found' })

      await prisma.product.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Product deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // GET low stock products
  app.get('/v1/products/low-stock', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { threshold = 10 } = request.query

      const products = await prisma.product.findMany({
        where: { tenantId, stock: { lte: Number(threshold) } },
        orderBy: { stock: 'asc' }
      })

      return reply.send({ code: 0, data: products })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

}