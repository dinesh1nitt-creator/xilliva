const prisma = require('../../lib/prisma')
const bcrypt = require('bcrypt')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function authRoutes(app: any) {

  app.post('/api/v1/auth/register', async (req: any, reply: any) => {
    try {
      const { name, email, password, storeName, phone, gstin, state } = req.body
      if (!name || !email || !password || !storeName) {
        return reply.status(400).send(error(ERR.VALIDATION, 'Required fields missing'))
      }

      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        return reply.status(409).send(error(ERR.CONFLICT, 'Email already registered'))
      }

      let baseSlug = storeName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      let finalSlug = baseSlug
      let attempt = 0
      while (await prisma.tenant.findUnique({ where: { slug: finalSlug } })) {
        attempt++
        finalSlug = `${baseSlug}-${attempt}`
      }

      const hashed = await bcrypt.hash(password, 10)
      const tenant = await prisma.tenant.create({
        data: {
          name: storeName,
          slug: finalSlug,
          email,
          phone: phone || null,
          gstin: gstin || null,
          state: state || null,
          users: {
            create: {
              email,
              password: hashed,
              firstName: name.split(' ')[0],
              lastName: name.split(' ').slice(1).join(' ') || '',
              role: 'OWNER'
            }
          }
        },
        include: { users: true }
      })

      const user = tenant.users[0]
      const token = app.jwt.sign({ userId: user.id, tenantId: tenant.id, role: user.role })

      return reply.status(201).send(success({
        token,
        user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug }
      }))
    } catch (err: any) {
      const msg = process.env.NODE_ENV === 'production' ? MSG.INTERNAL : (err?.message || MSG.INTERNAL)
      return reply.status(500).send(error(ERR.INTERNAL, msg))
    }
  })

  app.post('/api/v1/auth/login', async (req: any, reply: any) => {
    try {
      const { email, password } = req.body
      const user = await prisma.user.findUnique({
        where: { email },
        include: { tenant: true }
      })

      if (!user || !(await bcrypt.compare(password, user.password))) {
        return reply.status(401).send(error(ERR.UNAUTHORIZED, 'Invalid email or password'))
      }

      const token = app.jwt.sign({ userId: user.id, tenantId: user.tenantId, role: user.role })

      return reply.send(success({
        token,
        user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
        tenant: { id: user.tenant.id, name: user.tenant.name, slug: user.tenant.slug }
      }))
    } catch (err: any) {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/auth/me', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        include: { tenant: true }
      })
      if (!user) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('User')))
      const { password: _p, ...safeUser } = user
      return reply.send(success(safeUser))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/auth/me', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { firstName, lastName, avatar } = req.body
      const user = await prisma.user.update({
        where: { id: req.user.userId },
        data: {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
          ...(avatar !== undefined && { avatar })
        }
      })
      const { password: _p, ...safeUser } = user
      return reply.send(success(safeUser))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/auth/logout', async (_req: any, reply: any) => {
    return reply.send(success(null, 'Logged out'))
  })

  app.post('/api/v1/auth/refresh-token', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    const token = app.jwt.sign({ userId: req.user.userId, tenantId: req.user.tenantId, role: req.user.role })
    return reply.send(success({ token }))
  })
}
