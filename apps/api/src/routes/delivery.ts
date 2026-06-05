const prisma = require('../lib/prisma')

module.exports = async function deliveryRoutes(app: any) {

  // Create delivery for an order
  app.post('/v1/delivery/:orderId', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { orderId } = request.params
      const { provider, trackingNumber, trackingUrl, estimatedAt } = request.body

      const order = await prisma.order.findFirst({ where: { id: orderId, tenantId } })
      if (!order) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      const existing = await prisma.delivery.findUnique({ where: { orderId } })
      if (existing) return reply.status(400).send({ code: 1008, error: 'Delivery already exists for this order' })

      const delivery = await prisma.delivery.create({
        data: {
          orderId,
          tenantId,
          provider: provider || null,
          trackingNumber: trackingNumber || null,
          trackingUrl: trackingUrl || null,
          status: 'PENDING',
          estimatedAt: estimatedAt ? new Date(estimatedAt) : null
        }
      })

      await prisma.order.update({ where: { id: orderId }, data: { status: 'PROCESSING' } })

      return reply.status(201).send({ code: 0, data: delivery })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get delivery for an order
  app.get('/v1/delivery/:orderId', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { orderId } = request.params

      const delivery = await prisma.delivery.findFirst({
        where: { orderId, tenantId }
      })
      if (!delivery) return reply.status(404).send({ code: 1002, error: 'Delivery not found' })
      return reply.send({ code: 0, data: delivery })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Update delivery status / tracking
  app.put('/v1/delivery/:orderId', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { orderId } = request.params
      const { status, trackingNumber, trackingUrl, provider, estimatedAt } = request.body

      const existing = await prisma.delivery.findFirst({ where: { orderId, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Delivery not found' })

      const data: any = {}
      if (status) data.status = status
      if (trackingNumber !== undefined) data.trackingNumber = trackingNumber
      if (trackingUrl !== undefined) data.trackingUrl = trackingUrl
      if (provider !== undefined) data.provider = provider
      if (estimatedAt !== undefined) data.estimatedAt = new Date(estimatedAt)
      if (status === 'DELIVERED') data.deliveredAt = new Date()

      const delivery = await prisma.delivery.update({ where: { orderId }, data })

      // Sync order status
      const orderStatusMap: Record<string, string> = {
        PICKED_UP: 'PROCESSING',
        IN_TRANSIT: 'SHIPPED',
        OUT_FOR_DELIVERY: 'SHIPPED',
        DELIVERED: 'DELIVERED'
      }
      if (status && orderStatusMap[status]) {
        await prisma.order.update({ where: { id: orderId }, data: { status: orderStatusMap[status] } })
      }

      return reply.send({ code: 0, data: delivery })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // List deliveries for tenant (with status filter)
  app.get('/v1/deliveries', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { status, page = 1, limit = 20 } = request.query

      const where: any = { tenantId }
      if (status) where.status = status

      const [deliveries, total] = await Promise.all([
        prisma.delivery.findMany({
          where,
          include: { order: { include: { customer: true } } },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.delivery.count({ where })
      ])

      return reply.send({ code: 0, data: deliveries, pagination: { page: Number(page), limit: Number(limit), total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
