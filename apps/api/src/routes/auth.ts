const prisma = require('../lib/prisma')
const bcrypt = require('bcrypt')

async function authRoutes(app, options) {

  app.post('/auth/register', async (request, reply) => {
    try {
      const { name, email, password, storeName, slug } = request.body
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        return reply.status(400).send({ error: 'Email already exists' })
      }

      // Ensure unique slug — append suffix if taken
      let baseSlug = slug.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      let finalSlug = baseSlug
      let attempt = 0
      while (await prisma.tenant.findUnique({ where: { slug: finalSlug } })) {
        attempt++
        finalSlug = `${baseSlug}-${attempt}`
      }

      const hashedPassword = await bcrypt.hash(password, 10)
      const tenant = await prisma.tenant.create({
        data: {
          name: storeName,
          slug: finalSlug,
          email,
          users: {
            create: {
              email,
              password: hashedPassword,
              firstName: name.split(' ')[0],
              lastName: name.split(' ')[1] || '',
              role: 'OWNER'
            }
          }
        },
        include: { users: true }
      })
      const user = tenant.users[0]
      const token = app.jwt.sign({
        userId: user.id,
        tenantId: tenant.id,
        role: user.role
      })
      return reply.status(201).send({
        token,
        user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug }
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Registration failed', details: String(err) })
    }
  })

  app.post('/auth/login', async (request, reply) => {
    try {
      const { email, password } = request.body
      const user = await prisma.user.findUnique({
        where: { email },
        include: { tenant: true }
      })
      if (!user) {
        return reply.status(401).send({ error: 'Invalid email or password' })
      }
      const validPassword = await bcrypt.compare(password, user.password)
      if (!validPassword) {
        return reply.status(401).send({ error: 'Invalid email or password' })
      }
      const token = app.jwt.sign({
        userId: user.id,
        tenantId: user.tenantId,
        role: user.role
      })
      return reply.send({
        token,
        user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
        tenant: { id: user.tenant.id, name: user.tenant.name, slug: user.tenant.slug }
      })
    } catch (err) {
      return reply.status(500).send({ error: 'Login failed', details: String(err) })
    }
  })

  app.get('/auth/me', async (request, reply) => {
    try {
      await request.jwtVerify()
      const { userId } = request.user
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { tenant: true }
      })
      return reply.send(user)
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
  })

}

module.exports = authRoutes