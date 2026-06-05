const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function categoriesRoutes(app: any) {

  app.get('/api/v1/categories', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const categories = await prisma.category.findMany({
        where: { tenantId: req.user.tenantId },
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' }
      })
      return reply.send(success(categories))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/categories', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, image } = req.body
      if (!name) return reply.status(400).send(error(ERR.VALIDATION, 'name is required'))
      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      const cat = await prisma.category.create({
        data: { tenantId: req.user.tenantId, name, slug, image: image || null }
      })
      return reply.status(201).send(success(cat))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/categories/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const cat = await prisma.category.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!cat) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Category')))
      return reply.send(success(cat))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/categories/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const cat = await prisma.category.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!cat) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Category')))
      const { name, image } = req.body
      const updated = await prisma.category.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name, slug: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }),
          ...(image !== undefined && { image })
        }
      })
      return reply.send(success(updated))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/categories/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const cat = await prisma.category.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!cat) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Category')))
      await prisma.category.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Category deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
