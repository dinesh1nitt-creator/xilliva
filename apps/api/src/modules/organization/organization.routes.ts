const prisma = require('../../lib/prisma')
const bcrypt = require('bcrypt')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function organizationRoutes(app: any) {

  app.get('/api/v1/organization', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id: req.user.tenantId }
      })
      if (!tenant) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Organization')))
      return reply.send(success(tenant))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/organization', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, phone, logo, currency, timezone, city, state, pincode, address, businessType } = req.body
      const tenant = await prisma.tenant.update({
        where: { id: req.user.tenantId },
        data: {
          ...(name && { name }),
          ...(phone !== undefined && { phone }),
          ...(logo !== undefined && { logo }),
          ...(currency && { currency }),
          ...(timezone && { timezone }),
          ...(city !== undefined && { city }),
          ...(state !== undefined && { state }),
          ...(pincode !== undefined && { pincode }),
          ...(address !== undefined && { address }),
          ...(businessType !== undefined && { businessType })
        }
      })
      return reply.send(success(tenant))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/organization/tax-settings', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { gstin, pan, state } = req.body
      const tenant = await prisma.tenant.update({
        where: { id: req.user.tenantId },
        data: {
          ...(gstin !== undefined && { gstin }),
          ...(pan !== undefined && { pan }),
          ...(state !== undefined && { state })
        }
      })
      return reply.send(success(tenant))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/organization/users', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const users = await prisma.user.findMany({
        where: { tenantId: req.user.tenantId },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true }
      })
      return reply.send(success(users))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/organization/users/invite', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { email, firstName, lastName, role, password } = req.body
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) return reply.status(409).send(error(ERR.CONFLICT, 'Email already in use'))
      const hashed = await bcrypt.hash(password || 'Welcome@123', 10)
      const user = await prisma.user.create({
        data: { tenantId: req.user.tenantId, email, firstName, lastName, password: hashed, role: role || 'STAFF' }
      })
      const { password: _p, ...safeUser } = user
      return reply.status(201).send(success(safeUser))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/organization/users/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { id } = req.params
      const { role, isActive } = req.body
      const user = await prisma.user.findFirst({ where: { id, tenantId: req.user.tenantId } })
      if (!user) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('User')))
      const updated = await prisma.user.update({
        where: { id },
        data: {
          ...(role && { role }),
          ...(isActive !== undefined && { isActive })
        }
      })
      const { password: _p, ...safeUser } = updated
      return reply.send(success(safeUser))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/organization/users/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { id } = req.params
      const user = await prisma.user.findFirst({ where: { id, tenantId: req.user.tenantId } })
      if (!user) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('User')))
      await prisma.user.delete({ where: { id } })
      return reply.send(success(null, 'User removed'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
