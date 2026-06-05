const prisma = require('../lib/prisma')

function linkSourceToOrderSource(linkSource: string): string {
  if (linkSource.startsWith('INSTAGRAM')) return 'INSTAGRAM'
  if (linkSource.startsWith('WHATSAPP')) return 'WHATSAPP'
  return 'ONLINE'
}

function generateOrderNumber() {
  const ts = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase()
  return `SQ-${ts}-${rand}`
}

// PUBLIC routes — no JWT required
module.exports = async function checkoutRoutes(app: any) {

  // Step 1: Resolve buy link → return product + tenant info for checkout page
  app.get('/checkout/:shortCode', async (request: any, reply: any) => {
    try {
      const { shortCode } = request.params
      const { ref } = request.query

      const link = await prisma.buyLink.findUnique({
        where: { shortCode },
        include: {
          product: {
            include: { category: true, variants: true }
          },
          tenant: { select: { name: true, logo: true, currency: true } }
        }
      })

      if (!link || !link.isActive) return reply.status(404).send({ code: 1004, error: 'Link not found or inactive' })

      // Record click
      const ipAddress = request.headers['x-forwarded-for'] || request.socket?.remoteAddress
      await prisma.linkClick.create({
        data: {
          linkId: link.id,
          tenantId: link.tenantId,
          source: link.source,
          ipAddress: typeof ipAddress === 'string' ? ipAddress.split(',')[0].trim() : null,
          userAgent: request.headers['user-agent'] || null,
          converted: false
        }
      })

      return reply.send({
        code: 0,
        data: {
          linkId: link.id,
          shortCode,
          source: link.source,
          campaign: link.campaign,
          ref: ref || link.ref,
          product: link.product,
          store: link.tenant
        }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Step 2: Submit order from checkout (3-tap flow)
  app.post('/checkout/:shortCode', async (request: any, reply: any) => {
    try {
      const { shortCode } = request.params
      const { customerName, customerPhone, customerEmail, shippingAddress, variantId, quantity = 1, paymentMethod = 'CARD', ref } = request.body

      const link = await prisma.buyLink.findUnique({
        where: { shortCode },
        include: { product: true }
      })

      if (!link || !link.isActive) return reply.status(404).send({ code: 1004, error: 'Link not found or inactive' })

      const product = link.product
      if (!product.isActive) return reply.status(400).send({ code: 1005, error: 'Product unavailable' })
      if (product.stock < quantity) return reply.status(400).send({ code: 1006, error: 'Insufficient stock' })

      // Upsert customer by phone or email
      let customer = null
      if (customerPhone || customerEmail) {
        const where: any[] = []
        if (customerPhone) where.push({ phone: customerPhone, tenantId: link.tenantId })
        if (customerEmail) where.push({ email: customerEmail, tenantId: link.tenantId })
        customer = await prisma.customer.findFirst({ where: { OR: where } })
        if (!customer) {
          const nameParts = (customerName || '').split(' ')
          customer = await prisma.customer.create({
            data: {
              tenantId: link.tenantId,
              phone: customerPhone || null,
              email: customerEmail || null,
              firstName: nameParts[0] || null,
              lastName: nameParts.slice(1).join(' ') || null,
              address: shippingAddress || null
            }
          })
        }
      }

      const unitPrice = product.price
      const subtotal = unitPrice * Number(quantity)

      const order = await prisma.order.create({
        data: {
          tenantId: link.tenantId,
          customerId: customer?.id || null,
          orderNumber: generateOrderNumber(),
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          subtotal,
          tax: 0,
          shipping: 0,
          discount: 0,
          total: subtotal,
          source: linkSourceToOrderSource(link.source) as any,
          shippingAddress: shippingAddress || null,
          linkId: link.id,
          linkSource: link.source,
          linkRef: ref || link.ref || null,
          items: {
            create: [{
              productId: product.id,
              name: product.name,
              price: unitPrice,
              quantity: Number(quantity),
              total: subtotal
            }]
          }
        },
        include: { items: true }
      })

      // Decrement stock
      await prisma.product.update({
        where: { id: product.id },
        data: { stock: { decrement: Number(quantity) } }
      })

      // Mark click as converted
      await prisma.linkClick.updateMany({
        where: { linkId: link.id, converted: false },
        data: { converted: true, orderId: order.id }
      })

      return reply.status(201).send({
        code: 0,
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          total: order.total,
          status: order.status,
          paymentStatus: order.paymentStatus
        }
      })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get order status (for checkout confirmation page)
  app.get('/checkout/order/:orderNumber', async (request: any, reply: any) => {
    try {
      const { orderNumber } = request.params
      const order = await prisma.order.findUnique({
        where: { orderNumber },
        include: {
          items: { include: { product: { select: { name: true, images: true } } } },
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
}
