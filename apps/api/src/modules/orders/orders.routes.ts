const prisma = require('../../lib/prisma')
const { success, list, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function ordersRoutes(app: any) {

  app.get('/api/v1/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId } = req.user
      const { page = 1, per_page = 25, status, payment_status, source, date_from, date_to } = req.query

      const where: any = {
        tenantId,
        ...(status && { status }),
        ...(payment_status && { paymentStatus: payment_status }),
        ...(source && { source }),
        ...(date_from || date_to ? {
          createdAt: {
            ...(date_from && { gte: new Date(date_from) }),
            ...(date_to && { lte: new Date(date_to) })
          }
        } : {})
      }

      const [orders, total] = await Promise.all([
        prisma.order.findMany({
          where,
          include: {
            storefrontCustomer: true,
            items: { include: { product: { select: { name: true, images: true } } } },
            payment: true
          },
          skip: (Number(page) - 1) * Number(per_page),
          take: Number(per_page),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
      ])

      return reply.send(list(orders, total, Number(page), Number(per_page)))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/orders/number/:orderNumber', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const order = await prisma.order.findFirst({
        where: { orderNumber: req.params.orderNumber, tenantId: req.user.tenantId },
        include: { storefrontCustomer: true, items: true, payment: true, delivery: true }
      })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/orders/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const order = await prisma.order.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId },
        include: { storefrontCustomer: true, items: { include: { product: true } }, payment: true, delivery: true }
      })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/orders', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { tenantId, userId } = req.user
      const { items, customerId, shippingAddress, notes, source, discountId, discountCode, discountAmount, taxAmount } = req.body

      if (!items?.length) return reply.status(400).send(error(ERR.VALIDATION, 'items are required'))

      let subtotal = 0
      const orderItems = await Promise.all(items.map(async (item: any) => {
        const product = await prisma.product.findFirst({ where: { id: item.productId, tenantId } })
        if (!product) throw new Error(`Product ${item.productId} not found`)
        const itemTotal = product.price * item.quantity
        subtotal += itemTotal
        return { productId: item.productId, name: product.name, price: product.price, quantity: item.quantity, total: itemTotal }
      }))

      const finalDiscount = discountAmount || 0
      const finalTax = taxAmount || 0
      const total = subtotal - finalDiscount + finalTax

      const count = await prisma.order.count({ where: { tenantId } })
      const orderNumber = `SQ-${Date.now()}-${String(count + 1).padStart(4, '0')}`

      const order = await prisma.order.create({
        data: {
          tenantId, userId,
          customerId: customerId || null,
          orderNumber, subtotal, total,
          discount: finalDiscount, discountAmount: finalDiscount,
          tax: finalTax, taxAmount: finalTax,
          discountId: discountId || null,
          discountCode: discountCode || null,
          shippingAddress: shippingAddress || null,
          notes: notes || null,
          source: source || 'MANUAL',
          items: { create: orderItems }
        },
        include: { items: true, storefrontCustomer: true }
      })

      return reply.status(201).send(success(order))
    } catch (err: any) {
      return reply.status(500).send(error(ERR.INTERNAL, err.message || MSG.INTERNAL))
    }
  })

  app.put('/api/v1/orders/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.order.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      const d = req.body
      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: {
          ...(d.notes !== undefined && { notes: d.notes }),
          ...(d.shippingAddress !== undefined && { shippingAddress: d.shippingAddress })
        }
      })
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/orders/:id/status', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.order.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: { status: req.body.status }
      })
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/orders/:id/cancel', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.order.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: { status: 'CANCELLED' }
      })
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/orders/:id/refund', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.order.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))
      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' }
      })
      return reply.send(success(order))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/orders/:id/timeline', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const order = await prisma.order.findFirst({
        where: { id: req.params.id, tenantId: req.user.tenantId }
      })
      if (!order) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Order')))

      const steps = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']
      const currentIdx = steps.indexOf(order.status)
      const timeline = steps.map((step, idx) => ({
        status: step,
        completed: idx <= currentIdx,
        label: step.charAt(0) + step.slice(1).toLowerCase()
      }))

      return reply.send(success({ order, timeline }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
