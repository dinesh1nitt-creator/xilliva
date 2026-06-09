import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

const { getOrCreateCart, addToCart, getCart, removeFromCart, clearCart } = require('./cart.service')
const { submitPhone, verifyOtp, submitAddress, confirmCheckout } = require('./checkout.service')

const prisma = new PrismaClient()

describe('Cart & Checkout Service', () => {
  let orgId: string
  let productId: string
  let cartId: string
  let taxProfileId: string
  let sessionId: string

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { slug: `test-cart-${Date.now()}`, name: 'Test Cart Org' },
    })
    orgId = org.id

    const taxProfile = await prisma.taxProfile.create({
      data: { name: `GST cart test ${Date.now()}`, rate: 1800 },
    })
    taxProfileId = taxProfile.id

    const product = await prisma.product.create({
      data: {
        orgId,
        name: 'Test Product',
        sellingPrice: 10000,
        taxProfileId,
        currentStock: 10,
        trackInventory: true,
        createdBy: 'test-user',
      },
    })
    productId = product.id

    sessionId = uuidv4()
    cartId = await getOrCreateCart(orgId, sessionId)
  }, 30000)

  afterAll(async () => {
    await prisma.checkoutSession.deleteMany({ where: { orgId } })
    await prisma.orderItem.deleteMany({ where: { order: { orgId } } })
    await prisma.payment.deleteMany({ where: { order: { orgId } } })
    await prisma.order.deleteMany({ where: { orgId } })
    await prisma.inventoryAdjustment.deleteMany({ where: { orgId } })
    await prisma.cartItem.deleteMany({ where: { cart: { orgId } } })
    await prisma.cart.deleteMany({ where: { orgId } })
    await prisma.idempotencyKey.deleteMany({ where: { orgId } })
    await prisma.product.deleteMany({ where: { id: productId } })
    await prisma.taxProfile.deleteMany({ where: { id: taxProfileId } })
    await prisma.organization.deleteMany({ where: { id: orgId } })
    await prisma.$disconnect()
  }, 30000)

  // ── Cart tests ──────────────────────────────────────────────────────────────

  it('creates cart on first access', async () => {
    const cart = await getCart(orgId, cartId)
    expect(cart.id).toBe(cartId)
    expect(cart.items).toEqual([])
    expect(cart.itemCount).toBe(0)
  })

  it('adds item to cart', async () => {
    await addToCart(orgId, cartId, { productId, quantity: 2 })
    const cart = await getCart(orgId, cartId)
    expect(cart.items.length).toBe(1)
    expect(cart.items[0].quantity).toBe(2)
    expect(cart.itemCount).toBe(2)
  })

  it('increases quantity on duplicate add', async () => {
    await addToCart(orgId, cartId, { productId, quantity: 3 })
    const cart = await getCart(orgId, cartId)
    expect(cart.items[0].quantity).toBe(5)
  })

  it('rejects add if insufficient stock', async () => {
    await expect(addToCart(orgId, cartId, { productId, quantity: 100 })).rejects.toThrow('INSUFFICIENT_STOCK')
  })

  it('removes item from cart', async () => {
    const cart = await getCart(orgId, cartId)
    const itemId = cart.items[0].id
    await removeFromCart(orgId, cartId, itemId)
    const updated = await getCart(orgId, cartId)
    expect(updated.items.length).toBe(0)
  })

  it('clears cart', async () => {
    await addToCart(orgId, cartId, { productId, quantity: 2 })
    await clearCart(orgId, cartId)
    const cart = await getCart(orgId, cartId)
    expect(cart.items.length).toBe(0)
  })

  // ── Checkout tests ──────────────────────────────────────────────────────────

  it('submits phone and returns OTP', async () => {
    await addToCart(orgId, cartId, { productId, quantity: 2 })
    const result = await submitPhone(orgId, cartId, { phone: '+919876543210' })
    expect(result.sessionId).toBeDefined()
    expect(result.status).toBe('phone_submitted')
    expect(result.otpCode).toBeDefined()
  })

  it('verifies OTP', async () => {
    const p = await submitPhone(orgId, cartId, { phone: '+919876543210' })
    const r = await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    expect(r.status).toBe('phone_verified')
  })

  it('rejects invalid OTP', async () => {
    const p = await submitPhone(orgId, cartId, { phone: '+919876543210' })
    await expect(verifyOtp(orgId, { sessionId: p.sessionId, otpCode: '000000' })).rejects.toThrow('INVALID_OTP')
  })

  it('submits address', async () => {
    const p = await submitPhone(orgId, cartId, { phone: '+919876543210' })
    await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    const r = await submitAddress(orgId, {
      sessionId: p.sessionId,
      address: { street: '123 Main St', city: 'Mumbai', state: 'MH', pincode: '400001' },
    })
    expect(r.status).toBe('address_submitted')
    expect(r.cartSummary.itemCount).toBe(2)
  })

  // ── B.2 Idempotency ─────────────────────────────────────────────────────────

  it('[B.2] same idempotency key returns cached response', async () => {
    const p = await submitPhone(orgId, cartId, { phone: '+919876543210' })
    await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    await submitAddress(orgId, {
      sessionId: p.sessionId,
      address: { street: '123 Main St', city: 'Mumbai', state: 'MH', pincode: '400001' },
    })

    const key = uuidv4()
    const r1 = await confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: key })
    const r2 = await confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: key })

    expect(r1.orderId).toBe(r2.orderId)
    expect(r1.total).toBe(r2.total)
  })

  // ── B.3 COD Guard ───────────────────────────────────────────────────────────

  it('[B.3] different idempotency key, same cart → second confirm rejected', async () => {
    const sid = uuidv4()
    const cid = await getOrCreateCart(orgId, sid)
    await addToCart(orgId, cid, { productId, quantity: 1 })

    const p = await submitPhone(orgId, cid, { phone: '+919999999999' })
    await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    await submitAddress(orgId, {
      sessionId: p.sessionId,
      address: { street: '456 Oak Ave', city: 'Delhi', state: 'DL', pincode: '110001' },
    })

    const order1 = await confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: uuidv4() })
    expect(order1.orderId).toBeDefined()

    await expect(
      confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: uuidv4() }),
    ).rejects.toThrow()
  })

  it('creates order and clears cart', async () => {
    const sid = uuidv4()
    const cid = await getOrCreateCart(orgId, sid)
    await addToCart(orgId, cid, { productId, quantity: 1 })

    const p = await submitPhone(orgId, cid, { phone: '+918888888888' })
    await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    await submitAddress(orgId, {
      sessionId: p.sessionId,
      address: { street: '789 Elm St', city: 'Bangalore', state: 'KA', pincode: '560001' },
    })

    const order = await confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: uuidv4() })
    expect(order.orderId).toBeDefined()
    expect(order.status).toBe('created')

    const cart = await getCart(orgId, cid)
    expect(cart.items.length).toBe(0)
  })

  it('decrements stock on order confirm', async () => {
    const before = await prisma.product.findUnique({ where: { id: productId }, select: { currentStock: true } })

    const sid = uuidv4()
    const cid = await getOrCreateCart(orgId, sid)
    await addToCart(orgId, cid, { productId, quantity: 2 })

    const p = await submitPhone(orgId, cid, { phone: '+917777777777' })
    await verifyOtp(orgId, { sessionId: p.sessionId, otpCode: p.otpCode })
    await submitAddress(orgId, {
      sessionId: p.sessionId,
      address: { street: '999 Oak St', city: 'Chennai', state: 'TN', pincode: '600001' },
    })
    await confirmCheckout(orgId, { sessionId: p.sessionId, idempotencyKey: uuidv4() })

    const after = await prisma.product.findUnique({ where: { id: productId }, select: { currentStock: true } })
    expect(after!.currentStock).toBe(before!.currentStock - 2)
  })
})
