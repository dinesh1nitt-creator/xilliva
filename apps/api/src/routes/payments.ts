const prisma = require('../lib/prisma')

module.exports = async function paymentRoutes(app: any) {

  // ── Stripe ────────────────────────────────────────────────────────────────

  // Create a Stripe PaymentIntent for an order
  app.post('/v1/payments/stripe/intent', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { orderId } = request.body

      if (!process.env.STRIPE_SECRET_KEY) return reply.status(503).send({ code: 503, error: 'Stripe not configured' })

      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
      const order = await prisma.order.findUnique({ where: { id: orderId } })
      if (!order) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      const intent = await stripe.paymentIntents.create({
        amount: Math.round(order.total * 100), // cents
        currency: 'usd',
        metadata: { orderId, orderNumber: order.orderNumber }
      })

      await prisma.payment.upsert({
        where: { orderId },
        create: { orderId, amount: order.total, method: 'STRIPE', status: 'UNPAID', gatewayId: intent.id },
        update: { gatewayId: intent.id }
      })

      return reply.send({ code: 0, data: { clientSecret: intent.client_secret, intentId: intent.id } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Stripe webhook — called by Stripe, not by our frontend
  app.post('/v1/payments/stripe/webhook', { config: { rawBody: true } }, async (request: any, reply: any) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
        return reply.status(503).send({ error: 'Stripe not configured' })
      }

      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
      const sig = request.headers['stripe-signature']
      const event = stripe.webhooks.constructEvent(request.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET)

      if (event.type === 'payment_intent.succeeded') {
        const intent = event.data.object
        const orderId = intent.metadata?.orderId
        if (orderId) {
          await prisma.$transaction([
            prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID', status: 'CONFIRMED' } }),
            prisma.payment.update({ where: { orderId }, data: { status: 'PAID', gatewayData: intent } })
          ])
        }
      }

      return reply.send({ received: true })
    } catch (err) {
      return reply.status(400).send({ error: String(err) })
    }
  })

  // ── Razorpay ──────────────────────────────────────────────────────────────

  // Create a Razorpay order
  app.post('/v1/payments/razorpay/order', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { orderId } = request.body

      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return reply.status(503).send({ code: 503, error: 'Razorpay not configured' })
      }

      const Razorpay = require('razorpay')
      const rz = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })

      const order = await prisma.order.findUnique({ where: { id: orderId } })
      if (!order) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      const rzOrder = await rz.orders.create({
        amount: Math.round(order.total * 100), // paise
        currency: 'INR',
        receipt: order.orderNumber,
        notes: { orderId }
      })

      await prisma.payment.upsert({
        where: { orderId },
        create: { orderId, amount: order.total, method: 'RAZORPAY', status: 'UNPAID', gatewayId: rzOrder.id },
        update: { gatewayId: rzOrder.id }
      })

      return reply.send({ code: 0, data: { rzOrderId: rzOrder.id, amount: rzOrder.amount, currency: rzOrder.currency } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Verify Razorpay payment signature
  app.post('/v1/payments/razorpay/verify', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = request.body

      if (!process.env.RAZORPAY_KEY_SECRET) return reply.status(503).send({ code: 503, error: 'Razorpay not configured' })

      const crypto = require('crypto')
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex')

      if (expectedSig !== razorpaySignature) {
        return reply.status(400).send({ code: 1007, error: 'Invalid payment signature' })
      }

      await prisma.$transaction([
        prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID', status: 'CONFIRMED' } }),
        prisma.payment.update({
          where: { orderId },
          data: { status: 'PAID', gatewayId: razorpayPaymentId, gatewayData: { razorpayOrderId, razorpayPaymentId, razorpaySignature } }
        })
      ])

      return reply.send({ code: 0, message: 'Payment verified' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // ── Cash / POS ────────────────────────────────────────────────────────────

  app.post('/v1/payments/cash', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { orderId, amountReceived } = request.body

      const order = await prisma.order.findUnique({ where: { id: orderId } })
      if (!order) return reply.status(404).send({ code: 1002, error: 'Order not found' })

      await prisma.$transaction([
        prisma.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID', status: 'CONFIRMED' } }),
        prisma.payment.upsert({
          where: { orderId },
          create: { orderId, amount: order.total, method: 'CASH', status: 'PAID' },
          update: { status: 'PAID', method: 'CASH' }
        })
      ])

      const change = Number(amountReceived) - order.total
      return reply.send({ code: 0, data: { change: change > 0 ? change : 0, total: order.total } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
