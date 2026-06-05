const prisma = require('../../lib/prisma')
const { generateOTP, storeOTP, verifyOTP } = require('../../lib/otp')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function storefrontRoutes(app: any) {

  app.get('/api/v1/storefront/:slug', async (req: any, reply: any) => {
    try {
      const link = await prisma.buyLink.findFirst({
        where: { shortCode: req.params.slug, isActive: true },
        include: {
          product: {
            include: { variants: true, category: true }
          },
          tenant: { select: { name: true, logo: true, slug: true } }
        }
      })
      if (!link) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))
      return reply.send(success(link))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/storefront/otp/send', async (req: any, reply: any) => {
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

  app.post('/api/v1/storefront/otp/verify', async (req: any, reply: any) => {
    try {
      const { phone, otp, tenantId } = req.body
      const valid = await verifyOTP(phone, otp, tenantId)
      if (!valid) return reply.status(400).send(error(ERR.VALIDATION, 'Invalid or expired OTP'))
      let customer = await prisma.customer.findUnique({ where: { tenantId_phone: { tenantId, phone } } })
      if (!customer) {
        customer = await prisma.customer.create({ data: { tenantId, phone, isVerified: true, addresses: [] } })
      } else {
        customer = await prisma.customer.update({ where: { id: customer.id }, data: { isVerified: true } })
      }
      const token = app.jwt.sign({ customerId: customer.id, tenantId, type: 'customer' })
      return reply.send(success({ token, customer }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/storefront/:slug/checkout', async (req: any, reply: any) => {
    try {
      const link = await prisma.buyLink.findFirst({
        where: { shortCode: req.params.slug, isActive: true },
        include: { product: true, tenant: true }
      })
      if (!link) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Link')))

      const { phone, name, address, quantity = 1, variantId } = req.body
      if (!phone || !address) return reply.status(400).send(error(ERR.VALIDATION, 'phone and address are required'))

      let customer = await prisma.customer.findUnique({
        where: { tenantId_phone: { tenantId: link.tenantId, phone } }
      })
      if (!customer) {
        customer = await prisma.customer.create({
          data: { tenantId: link.tenantId, phone, name: name || null, addresses: [address] }
        })
      }

      const count = await prisma.order.count({ where: { tenantId: link.tenantId } })
      const orderNumber = `SQ-${Date.now()}-${String(count + 1).padStart(4, '0')}`
      const itemTotal = link.product.price * quantity

      const order = await prisma.order.create({
        data: {
          tenantId: link.tenantId,
          customerId: customer.id,
          orderNumber,
          subtotal: itemTotal,
          total: itemTotal,
          source: 'ONLINE',
          shippingAddress: address,
          linkId: link.id,
          items: {
            create: [{
              productId: link.productId,
              name: link.product.name,
              price: link.product.price,
              quantity: Number(quantity),
              total: itemTotal
            }]
          }
        },
        include: { items: true }
      })

      await prisma.linkClick.create({
        data: { linkId: link.id, tenantId: link.tenantId, source: link.source, converted: true, orderId: order.id }
      })

      return reply.status(201).send(success(order))
    } catch (err: any) {
      return reply.status(500).send(error(ERR.INTERNAL, err.message || MSG.INTERNAL))
    }
  })

  app.get('/api/v1/storefront/order/:orderNumber', async (req: any, reply: any) => {
    try {
      const order = await prisma.order.findUnique({
        where: { orderNumber: req.params.orderNumber },
        include: { items: true, payment: true, delivery: true }
      })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
