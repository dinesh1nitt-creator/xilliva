import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'

const { getFiscalYear, generateOrderNumber, getOrder, getOrderByNumber, listOrders, updateOrderStatus } = require('./order.service')

const prisma = new PrismaClient()

describe('Orders Service', () => {
  let orgId: string
  let orderId: string
  let orderNumber: string
  let productId: string
  let taxProfileId: string

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { slug: `test-orders-${Date.now()}`, name: 'Test Orders Org' },
    })
    orgId = org.id

    const taxProfile = await prisma.taxProfile.create({
      data: { name: `GST orders ${Date.now()}`, rate: 1800 },
    })
    taxProfileId = taxProfile.id

    const product = await prisma.product.create({
      data: { orgId, name: 'Order Test Product', sellingPrice: 10000, taxProfileId, currentStock: 100, trackInventory: true, createdBy: 'test' },
    })
    productId = product.id

    const cart = await prisma.cart.create({ data: { orgId } })

    orderNumber = await generateOrderNumber(orgId)
    const fiscalYear = getFiscalYear()

    const order = await prisma.order.create({
      data: {
        orgId,
        cartId: cart.id,
        orderNumber,
        fiscalYear,
        subtotal: 10000,
        tax: 1800,
        total: 11800,
        status: 'created',
        snapshot: { create: { phone: '+919876543210', email: 'test@example.com', name: 'Test Customer' } },
        address: { create: { street: '123 Test St', city: 'Mumbai', state: 'MH', pincode: '400001', country: 'India' } },
        items: { createMany: { data: [{ productId, productName: 'Order Test Product', quantity: 1, price: 10000 }] } },
        timeline: { create: { status: 'created', reason: 'Order placed' } },
      },
    })
    orderId = order.id
  }, 30000)

  afterAll(async () => {
    await prisma.orderTimeline.deleteMany({ where: { order: { orgId } } })
    await prisma.orderItem.deleteMany({ where: { order: { orgId } } })
    await prisma.orderSnapshot.deleteMany({ where: { order: { orgId } } })
    await prisma.orderAddress.deleteMany({ where: { order: { orgId } } })
    await prisma.order.deleteMany({ where: { orgId } })
    await prisma.orderSequence.deleteMany({ where: { orgId } })
    await prisma.cart.deleteMany({ where: { orgId } })
    await prisma.inventoryAdjustment.deleteMany({ where: { orgId } })
    await prisma.product.deleteMany({ where: { id: productId } })
    await prisma.taxProfile.deleteMany({ where: { id: taxProfileId } })
    await prisma.organization.deleteMany({ where: { id: orgId } })
    await prisma.$disconnect()
  }, 30000)

  // ── B.4 Order Numbering ──────────────────────────────────────────────────────

  describe('B.4 Order Numbering', () => {
    it('[B.4] should generate sequential order numbers', async () => {
      const num1 = await generateOrderNumber(orgId)
      const num2 = await generateOrderNumber(orgId)
      const num3 = await generateOrderNumber(orgId)

      expect(num1).toMatch(/^ORD-\d{4}-\d{6}$/)
      expect(num2).toMatch(/^ORD-\d{4}-\d{6}$/)

      const seq1 = parseInt(num1.split('-')[2])
      const seq2 = parseInt(num2.split('-')[2])
      const seq3 = parseInt(num3.split('-')[2])

      expect(seq2).toBe(seq1 + 1)
      expect(seq3).toBe(seq2 + 1)
    })

    it('[B.4] Concurrency: two simultaneous requests get different numbers', async () => {
      const [num1, num2] = await Promise.all([generateOrderNumber(orgId), generateOrderNumber(orgId)])

      expect(num1).not.toBe(num2)

      const seq1 = parseInt(num1.split('-')[2])
      const seq2 = parseInt(num2.split('-')[2])

      expect(Math.abs(seq1 - seq2)).toBe(1)
    })

    it('getFiscalYear returns correct format', () => {
      const fy = getFiscalYear()
      expect(fy).toMatch(/^\d{4}-\d{2}$/)
    })
  })

  // ── Order Queries ────────────────────────────────────────────────────────────

  it('should get order by ID', async () => {
    const order = await getOrder(orgId, orderId)
    expect(order.id).toBe(orderId)
    expect(order.orderNumber).toBe(orderNumber)
    expect(order.status).toBe('created')
    expect(order.items.length).toBe(1)
    expect(order.snapshot).toBeDefined()
    expect(order.snapshot.phone).toBe('+919876543210')
    expect(order.address).toBeDefined()
    expect(order.address.city).toBe('Mumbai')
    expect(order.timeline.length).toBeGreaterThan(0)
  })

  it('should get order by order number', async () => {
    const order = await getOrderByNumber(orgId, orderNumber)
    expect(order.id).toBe(orderId)
    expect(order.orderNumber).toBe(orderNumber)
  })

  it('should throw ORDER_NOT_FOUND for unknown ID', async () => {
    await expect(getOrder(orgId, '00000000-0000-0000-0000-000000000000')).rejects.toThrow('ORDER_NOT_FOUND')
  })

  it('should throw ORDER_NOT_FOUND for unknown order number', async () => {
    await expect(getOrderByNumber(orgId, 'ORD-NONE-000000')).rejects.toThrow('ORDER_NOT_FOUND')
  })

  it('should list orders paginated', async () => {
    const result = await listOrders(orgId, { page: 1, limit: 10 })
    expect(result.data.length).toBeGreaterThan(0)
    expect(result.pagination.total).toBeGreaterThan(0)
    expect(result.pagination.page).toBe(1)
    const found = result.data.find((o: any) => o.id === orderId)
    expect(found).toBeDefined()
  })

  it('should filter orders by status', async () => {
    const result = await listOrders(orgId, { status: 'created' })
    expect(result.data.every((o: any) => o.status === 'created')).toBe(true)

    const emptyResult = await listOrders(orgId, { status: 'delivered' })
    expect(emptyResult.data.length).toBe(0)
  })

  // ── Order Status Machine ─────────────────────────────────────────────────────

  describe('Order Status Machine', () => {
    it('should update order status and create timeline entry', async () => {
      const updated = await updateOrderStatus(orgId, orderId, { status: 'confirmed', reason: 'Payment processing' })

      expect(updated.status).toBe('confirmed')
      expect(updated.confirmedAt).not.toBeNull()
      expect(updated.timeline.length).toBeGreaterThan(0)
      expect(updated.timeline[0].status).toBe('confirmed')
      expect(updated.timeline[0].reason).toBe('Payment processing')
    })

    it('should enforce status transition rules', async () => {
      await expect(updateOrderStatus(orgId, orderId, { status: 'created' })).rejects.toThrow()
    })

    it('should record order timeline transitions', async () => {
      const order = await getOrder(orgId, orderId)
      const statuses = order.timeline.map((e: any) => e.status)
      expect(statuses).toContain('created')
      expect(statuses).toContain('confirmed')
    })
  })
})
