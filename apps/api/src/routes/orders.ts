const prisma = require('../lib/prisma')

function generateOrderNumber() {
  const ts = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase()
  return `SQ-${ts}-${rand}`
}

module.exports = async function orderRoutes(app: any) {

  // List orders
  app.get('/v1/orders', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { page = 1, limit = 20, status, paymentStatus, source, customerId, search } = request.query

      const where: any = { tenantId }
      if (status) where.status = status
      if (paymentStatus) where.paymentStatus = paymentStatus
      if (source) where.source = source
      if (customerId) where.customerId = customerId
      if (search) where.orderNumber = { contains: search, mode: 'insensitive' }

      const [orders, total] = await Promise.all([
        prisma.order.findMany({
          where,
          include: {
            customer: true,
            items: { include: { product: { select: { name: true, images: true } } } },
            payment: true,
            delivery: true
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
      ])

      return reply.send({ code: 0, data: orders, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get single order
  app.get('/v1/orders/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const order = await prisma.order.findFirst({
        where: { id, tenantId },
        include: {
          customer: true,
          items: { include: { product: true } },
          payment: true,
          delivery: true
        }
      })
      if (!order) return reply.status(404).send({ code: 1002, error: 'Order not found' })
      return reply.send({ code: 0, data: order })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Create order (manual / POS)
  app.post('/v1/orders', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId, userId } = request.user
      const { customerId, items, tax = 0, shipping = 0, discount = 0, notes, source = 'MANUAL', shippingAddress, linkId, linkSource, linkRef } = request.body

      if (!items || items.length === 0) return reply.status(400).send({ code: 1003, error: 'Order must have at least one item' })

      const subtotal = items.reduce((sum: number, item: any) => sum + (Number(item.price) * Number(item.quantity)), 0)
      const total = subtotal + Number(tax) + Number(shipping) - Number(discount)

      const order = await prisma.order.create({
        data: {
          tenantId,
          customerId: customerId || null,
          userId,
          orderNumber: generateOrderNumber(),
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          subtotal,
          tax: Number(tax),
          shipping: Number(shipping),
          discount: Number(discount),
          total,
          notes,
          source,
          shippingAddress: shippingAddress || null,
          linkId: linkId || null,
          linkSource: linkSource || null,
          linkRef: linkRef || null,
          items: {
            create: items.map((item: any) => ({
              productId: item.productId,
              name: item.name,
              price: Number(item.price),
              quantity: Number(item.quantity),
              total: Number(item.price) * Number(item.quantity)
            }))
          }
        },
        include: {
          customer: true,
          items: { include: { product: true } },
          payment: true
        }
      })

      // Decrement stock for each item
      for (const item of items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: Number(item.quantity) } }
        })
      }

      return reply.status(201).send({ code: 0, data: order })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Update order status
  app.put('/v1/orders/:id/status', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { status } = request.body
      const existing = await prisma.order.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Order not found' })
      const order = await prisma.order.update({ where: { id }, data: { status } })
      return reply.send({ code: 0, data: order })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Update payment status
  app.put('/v1/orders/:id/payment', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { paymentStatus, method, gatewayId, gatewayData } = request.body
      const existing = await prisma.order.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      const [order] = await prisma.$transaction([
        prisma.order.update({ where: { id }, data: { paymentStatus } }),
        prisma.payment.upsert({
          where: { orderId: id },
          create: { orderId: id, amount: existing.total, method: method || 'CASH', status: paymentStatus, gatewayId, gatewayData },
          update: { status: paymentStatus, gatewayId, gatewayData }
        })
      ])
      return reply.send({ code: 0, data: order })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Refund order
  app.post('/v1/orders/:id/refund', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.order.findFirst({ where: { id, tenantId }, include: { items: true } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      const order = await prisma.order.update({
        where: { id },
        data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' }
      })

      // Restore stock
      for (const item of existing.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } }
        })
      }

      return reply.send({ code: 0, data: order })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Order stats
  app.get('/v1/orders/stats', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user

      const [total, pending, confirmed, shipped, delivered, revenue] = await Promise.all([
        prisma.order.count({ where: { tenantId } }),
        prisma.order.count({ where: { tenantId, status: 'PENDING' } }),
        prisma.order.count({ where: { tenantId, status: 'CONFIRMED' } }),
        prisma.order.count({ where: { tenantId, status: 'SHIPPED' } }),
        prisma.order.count({ where: { tenantId, status: 'DELIVERED' } }),
        prisma.order.aggregate({ where: { tenantId, paymentStatus: 'PAID' }, _sum: { total: true } })
      ])

      return reply.send({
        code: 0,
        data: { total, pending, confirmed, shipped, delivered, revenue: revenue._sum.total || 0 }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
