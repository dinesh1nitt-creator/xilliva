const prisma = require('../../lib/prisma')
const { generateOTP, storeOTP, verifyOTP } = require('../../lib/otp')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function customersRoutes(app: any) {

  app.post('/api/v1/customers/send-otp', async (req: any, reply: any) => {
    try {
      const { phone, tenantId } = req.body
      if (!phone || !tenantId) return reply.status(400).send(error(ERR.VALIDATION, 'phone and tenantId are required'))
      const otp = generateOTP()
      await storeOTP(phone, otp, tenantId)
      return reply.send(success({ message: 'OTP sent' }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/customers/verify-otp', async (req: any, reply: any) => {
    try {
      const { phone, otp, tenantId } = req.body
      if (!phone || !otp || !tenantId) return reply.status(400).send(error(ERR.VALIDATION, 'phone, otp and tenantId are required'))

      const valid = await verifyOTP(phone, otp, tenantId)
      if (!valid) return reply.status(400).send(error(ERR.VALIDATION, 'Invalid or expired OTP'))

      let customer = await prisma.customer.findUnique({ where: { tenantId_phone: { tenantId, phone } } })
      if (!customer) {
        customer = await prisma.customer.create({
          data: { tenantId, phone, isVerified: true, addresses: [] }
        })
      } else {
        customer = await prisma.customer.update({ where: { id: customer.id }, data: { isVerified: true } })
      }

      const token = app.jwt.sign({ customerId: customer.id, tenantId, type: 'customer' })
      return reply.send(success({ token, customer }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/customers/me', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const customer = await prisma.customer.findUnique({ where: { id: req.user.customerId } })
      if (!customer) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Customer')))
      return reply.send(success(customer))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/customers/me', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, email } = req.body
      const customer = await prisma.customer.update({
        where: { id: req.user.customerId },
        data: {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email })
        }
      })
      return reply.send(success(customer))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/customers/me/addresses', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const customer = await prisma.customer.findUnique({ where: { id: req.user.customerId } })
      if (!customer) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Customer')))
      const newAddress = { id: Date.now().toString(), ...req.body }
      const addresses = [...(customer.addresses as any[]), newAddress]
      const updated = await prisma.customer.update({
        where: { id: customer.id },
        data: { addresses, defaultAddress: customer.defaultAddress || newAddress }
      })
      return reply.status(201).send(success(updated))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/customers/me/addresses/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const customer = await prisma.customer.findUnique({ where: { id: req.user.customerId } })
      if (!customer) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Customer')))
      const addresses = (customer.addresses as any[]).map(a => a.id === req.params.id ? { ...a, ...req.body } : a)
      const updated = await prisma.customer.update({ where: { id: customer.id }, data: { addresses } })
      return reply.send(success(updated))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/customers/me/addresses/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const customer = await prisma.customer.findUnique({ where: { id: req.user.customerId } })
      if (!customer) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Customer')))
      const addresses = (customer.addresses as any[]).filter(a => a.id !== req.params.id)
      const updated = await prisma.customer.update({ where: { id: customer.id }, data: { addresses } })
      return reply.send(success(updated))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/customers/:id/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const orders = await prisma.order.findMany({
        where: { customerId: req.params.id, tenantId: req.user.tenantId },
        include: { items: true, payment: true },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(orders))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
