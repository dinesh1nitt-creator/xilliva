const prisma = require('../lib/prisma')

module.exports = async function customerRoutes(app: any) {

  app.get('/v1/customers', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { page = 1, limit = 20, search } = request.query

      const where: any = { tenantId }
      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } }
        ]
      }

      const [customers, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: { _count: { select: { orders: true } } },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.customer.count({ where })
      ])

      return reply.send({ code: 0, data: customers, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.get('/v1/customers/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const customer = await prisma.customer.findFirst({
        where: { id, tenantId },
        include: {
          orders: {
            orderBy: { createdAt: 'desc' },
            take: 10,
            include: { items: true }
          }
        }
      })
      if (!customer) return reply.status(404).send({ code: 1002, error: 'Customer not found' })
      return reply.send({ code: 0, data: customer })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.post('/v1/customers', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { email, phone, firstName, lastName, address, notes } = request.body
      const customer = await prisma.customer.create({
        data: { tenantId, email, phone, firstName, lastName, address: address || null, notes }
      })
      return reply.status(201).send({ code: 0, data: customer })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.put('/v1/customers/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.customer.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Customer not found' })
      const { email, phone, firstName, lastName, address, notes } = request.body
      const data: any = {}
      if (email !== undefined) data.email = email
      if (phone !== undefined) data.phone = phone
      if (firstName !== undefined) data.firstName = firstName
      if (lastName !== undefined) data.lastName = lastName
      if (address !== undefined) data.address = address
      if (notes !== undefined) data.notes = notes
      const customer = await prisma.customer.update({ where: { id }, data })
      return reply.send({ code: 0, data: customer })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  app.delete('/v1/customers/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.customer.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Customer not found' })
      await prisma.customer.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Customer deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
