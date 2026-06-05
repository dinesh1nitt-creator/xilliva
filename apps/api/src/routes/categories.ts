const prisma = require('../lib/prisma')

module.exports = async function categoryRoutes(app: any) {

  app.get('/v1/categories', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const categories = await prisma.category.findMany({
        where: { tenantId },
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' }
      })
      return reply.send({ code: 0, data: categories })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.post('/v1/categories', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { name, image } = request.body
      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      const category = await prisma.category.create({
        data: { tenantId, name, slug, image: image || null }
      })
      return reply.status(201).send({ code: 0, data: category })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.put('/v1/categories/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { name, image } = request.body
      const existing = await prisma.category.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Category not found' })
      const data: any = {}
      if (name) { data.name = name; data.slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }
      if (image !== undefined) data.image = image
      const category = await prisma.category.update({ where: { id }, data })
      return reply.send({ code: 0, data: category })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.delete('/v1/categories/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.category.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Category not found' })
      // Unset category on products before deleting
      await prisma.product.updateMany({ where: { categoryId: id }, data: { categoryId: null } })
      await prisma.category.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Category deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
