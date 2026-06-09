import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

const { createPayment, initiatePayment, getPayment } = require('./payment.service')

const prisma = new PrismaClient()

describe('Payment Service', () => {
  let orgId: string
  let orderId: string
  let paymentId: string
  let taxProfileId: string
  let productId: string

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { slug: `test-payments-${Date.now()}`, name: 'Test Payments Org' },
    })
    orgId = org.id

    const taxProfile = await prisma.taxProfile.create({
      data: { name: `GST payments ${Date.now()}`, rate: 1800 },
    })
    taxProfileId = taxProfile.id

    const product = await prisma.product.create({
      data: { orgId, name: 'Payment Test Product', sellingPrice: 10000, taxProfileId, currentStock: 100, trackInventory: true, createdBy: 'test' },
    })
    productId = product.id

    const cart = await prisma.cart.create({ data: { orgId, sessionId: uuidv4() } })

    const order = await prisma.order.create({
      data: {
        orgId,
        cartId: cart.id,
        orderNumber: `ORD-2024-P${Date.now()}`,
        fiscalYear: '2024-25',
        subtotal: 10000,
        tax: 1800,
        total: 11800,
        snapshot: { create: { phone: '+919876543210', name: 'Test Customer' } },
        address: { create: { street: '123 Main St', city: 'Mumbai', state: 'MH', pincode: '400001' } },
        items: { createMany: { data: [{ productId, productName: 'Payment Test Product', quantity: 1, price: 10000 }] } },
        timeline: { create: { status: 'created' } },
      },
    })
    orderId = order.id
  }, 30000)

  afterAll(async () => {
    await prisma.paymentAttempt.deleteMany({ where: { payment: { orgId } } })
    await prisma.payment.deleteMany({ where: { orgId } })
    await prisma.orderTimeline.deleteMany({ where: { order: { orgId } } })
    await prisma.orderItem.deleteMany({ where: { order: { orgId } } })
    await prisma.orderSnapshot.deleteMany({ where: { order: { orgId } } })
    await prisma.orderAddress.deleteMany({ where: { order: { orgId } } })
    await prisma.order.deleteMany({ where: { orgId } })
    await prisma.cart.deleteMany({ where: { orgId } })
    await prisma.inventoryAdjustment.deleteMany({ where: { orgId } })
    await prisma.product.deleteMany({ where: { id: productId } })
    await prisma.taxProfile.deleteMany({ where: { id: taxProfileId } })
    await prisma.organization.deleteMany({ where: { id: orgId } })
    await prisma.$disconnect()
  }, 30000)

  it('should create payment for order', async () => {
    const payment = await createPayment(orgId, { orderId })

    expect(payment.orderId).toBe(orderId)
    expect(payment.amount).toBe(11800)
    expect(payment.status).toBe('intent_created')
    expect(payment.gatewayPaymentId).toBeNull()

    paymentId = payment.id
  })

  it('should reject payment for non-existent order', async () => {
    await expect(createPayment(orgId, { orderId: uuidv4() })).rejects.toThrow('ORDER_NOT_FOUND')
  })

  it('should be idempotent for same order', async () => {
    const p1 = await createPayment(orgId, { orderId })
    const p2 = await createPayment(orgId, { orderId })
    expect(p1.id).toBe(p2.id)
  })

  it('should initiate payment and capture', async () => {
    const payment = await initiatePayment(orgId, { paymentId })

    expect(payment.status).toBe('captured')
    expect(payment.gatewayPaymentId).toBeDefined()
    expect(payment.gatewayPaymentId).toMatch(/^mock_/)
    expect(payment.capturedAt).not.toBeNull()
  })

  it('should update order status to paid when payment captured', async () => {
    const order = await prisma.order.findUnique({ where: { id: orderId } })
    expect(order?.status).toBe('paid')
    expect(order?.paidAt).not.toBeNull()
  })

  it('should record payment attempt', async () => {
    const attempt = await prisma.paymentAttempt.findFirst({ where: { paymentId } })
    expect(attempt).not.toBeNull()
    expect(attempt?.status).toBe('success')
    expect(attempt?.gatewayName).toBe('MockPaymentGateway')
  })

  it('should create order timeline entry for payment', async () => {
    const timeline = await prisma.orderTimeline.findFirst({ where: { orderId, status: 'paid' } })
    expect(timeline).not.toBeNull()
  })

  it('should get payment by ID', async () => {
    const payment = await getPayment(orgId, paymentId)
    expect(payment.id).toBe(paymentId)
    expect(payment.status).toBe('captured')
  })

  it('should enforce org scoping', async () => {
    await expect(getPayment('00000000-0000-0000-0000-000000000000', paymentId)).rejects.toThrow('PAYMENT_NOT_FOUND')
  })

  it('should enforce payment status transitions', async () => {
    await expect(initiatePayment(orgId, { paymentId })).rejects.toThrow('INVALID_PAYMENT_STATUS')
  })

  it('Concurrency: parallel payment initiations for different orders', async () => {
    const [cart2, cart3] = await Promise.all([
      prisma.cart.create({ data: { orgId, sessionId: uuidv4() } }),
      prisma.cart.create({ data: { orgId, sessionId: uuidv4() } }),
    ])

    const makeOrder = (cartId: string, suffix: string) => ({
      orgId,
      cartId,
      orderNumber: `ORD-CONC-${suffix}-${Date.now()}`,
      fiscalYear: '2024-25',
      subtotal: 5000,
      tax: 900,
      total: 5900,
      snapshot: { create: { phone: `+91990000000${suffix}`, name: 'Cust' } },
      address: { create: { street: '1 St', city: 'Mum', state: 'MH', pincode: '400001' } },
      items: { createMany: { data: [{ productId, productName: 'Prod', quantity: 1, price: 5000 }] } },
      timeline: { create: { status: 'created' } },
    })

    const [order2, order3] = await Promise.all([
      prisma.order.create({ data: makeOrder(cart2.id, '2') }),
      prisma.order.create({ data: makeOrder(cart3.id, '3') }),
    ])

    const [pay2, pay3] = await Promise.all([
      createPayment(orgId, { orderId: order2.id }),
      createPayment(orgId, { orderId: order3.id }),
    ])

    const [result1, result2] = await Promise.all([
      initiatePayment(orgId, { paymentId: pay2.id }),
      initiatePayment(orgId, { paymentId: pay3.id }),
    ])

    expect(result1.status).toBe('captured')
    expect(result2.status).toBe('captured')
    expect(result1.gatewayPaymentId).not.toBe(result2.gatewayPaymentId)
  })
})
