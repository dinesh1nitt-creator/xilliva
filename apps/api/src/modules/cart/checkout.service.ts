const prisma = require('../../lib/prisma')
const { decrementStockAtomic } = require('../products/product.service')
const { generateOrderNumber, getFiscalYear } = require('../orders/order.service')

function generateMockOtp(): string {
  const otp = Math.floor(100000 + Math.random() * 900000).toString()
  console.log(`[MOCK OTP] ${otp}`)
  return otp
}

async function submitPhone(orgId: string, cartId: string, input: any): Promise<any> {
  if (!/^\+\d{1,3}\d{4,14}$/.test(input.phone)) {
    const err: any = new Error('INVALID_PHONE_FORMAT')
    err.statusCode = 400
    throw err
  }

  let session = await prisma.checkoutSession.findUnique({ where: { cartId } })
  const otp = generateMockOtp()
  const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000)

  if (session) {
    session = await prisma.checkoutSession.update({
      where: { id: session.id },
      data: { phone: input.phone, email: input.email ?? null, otpCode: otp, otpAttempts: 0, otpExpiresAt, status: 'phone_submitted' },
    })
  } else {
    session = await prisma.checkoutSession.create({
      data: {
        orgId,
        cartId,
        phone: input.phone,
        email: input.email ?? null,
        otpCode: otp,
        otpAttempts: 0,
        otpExpiresAt,
        status: 'phone_submitted',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })
  }

  return {
    sessionId: session.id,
    status: session.status,
    expiresAt: session.expiresAt.toISOString(),
    otpCode: otp,
  }
}

async function verifyOtp(orgId: string, input: any): Promise<any> {
  const session = await prisma.checkoutSession.findUnique({ where: { id: input.sessionId } })

  if (!session || session.orgId !== orgId) {
    const err: any = new Error('SESSION_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  if (session.status !== 'phone_submitted') {
    const err: any = new Error('INVALID_SESSION_STATUS')
    err.statusCode = 400
    throw err
  }
  if (!session.otpExpiresAt || session.otpExpiresAt < new Date()) {
    const err: any = new Error('OTP_EXPIRED')
    err.statusCode = 400
    throw err
  }

  if (session.otpCode !== input.otpCode) {
    const attempts = session.otpAttempts + 1
    if (attempts >= 3) {
      const err: any = new Error('OTP_MAX_ATTEMPTS_EXCEEDED')
      err.statusCode = 429
      throw err
    }
    await prisma.checkoutSession.update({ where: { id: session.id }, data: { otpAttempts: attempts } })
    const err: any = new Error('INVALID_OTP')
    err.statusCode = 400
    throw err
  }

  const updated = await prisma.checkoutSession.update({
    where: { id: session.id },
    data: { status: 'phone_verified', otpAttempts: 0 },
  })

  return { sessionId: updated.id, status: updated.status }
}

async function submitAddress(orgId: string, input: any): Promise<any> {
  const session = await prisma.checkoutSession.findUnique({ where: { id: input.sessionId } })

  if (!session || session.orgId !== orgId) {
    const err: any = new Error('SESSION_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  if (session.status !== 'phone_verified') {
    const err: any = new Error('INVALID_SESSION_STATUS')
    err.statusCode = 400
    throw err
  }

  const updated = await prisma.checkoutSession.update({
    where: { id: session.id },
    data: { address: input.address, status: 'address_submitted' },
    include: { cart: { include: { items: true } } },
  })

  const subtotal = updated.cart.items.reduce((sum: number, item: any) => sum + item.quantity * item.priceAtAdd, 0)
  const tax = Math.round(subtotal * 0.18)
  const total = subtotal + tax

  return {
    sessionId: updated.id,
    status: updated.status,
    cartSummary: {
      itemCount: updated.cart.items.reduce((sum: number, item: any) => sum + item.quantity, 0),
      subtotal,
      tax,
      total,
    },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// B.2 IDEMPOTENCY + B.3 COD GUARD
// ─────────────────────────────────────────────────────────────────────────────

async function confirmCheckout(orgId: string, input: any): Promise<any> {
  const session = await prisma.checkoutSession.findUnique({
    where: { id: input.sessionId },
    include: { cart: { include: { items: { include: { product: true } } } } },
  })

  if (!session || session.orgId !== orgId) {
    const err: any = new Error('SESSION_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  // B.2: Check idempotency BEFORE status check so retries after confirm return cached response
  const existingKey = await prisma.idempotencyKey.findUnique({
    where: { orgId_key: { orgId, key: input.idempotencyKey } },
  })
  if (existingKey) {
    console.log(`[B.2] Idempotency cache hit: ${input.idempotencyKey}`)
    return existingKey.response
  }

  if (session.status !== 'address_submitted') {
    const err: any = new Error('INVALID_SESSION_STATUS')
    err.statusCode = 400
    throw err
  }
  if (session.cart.items.length === 0) {
    const err: any = new Error('CART_EMPTY')
    err.statusCode = 400
    throw err
  }

  // B.4: Generate order number atomically BEFORE the transaction (gaps on failure are acceptable)
  const orderNumber = await generateOrderNumber(orgId)
  const fiscalYear = getFiscalYear()

  try {
    const order = await prisma.$transaction(async (tx: any) => {
      // B.3 COD Guard: check before insert (UNIQUE(cartId) on orders is the DB-level guard)
      const existingOrder = await tx.order.findFirst({ where: { orgId, cartId: session.cartId } })
      if (existingOrder) {
        const err: any = new Error('CART_ALREADY_ORDERED')
        err.statusCode = 409
        throw err
      }

      // B.1: Decrement stock atomically for each item within this transaction
      for (const item of session.cart.items) {
        await decrementStockAtomic(
          { productId: item.productId, variantId: item.variantId, orgId, quantity: item.quantity, orderId: `temp-${orderNumber}` },
          tx,
        )
      }

      const subtotal = session.cart.items.reduce((sum: number, item: any) => sum + item.quantity * item.priceAtAdd, 0)
      const tax = Math.round(subtotal * 0.18)
      const total = subtotal + tax
      const addr = session.address as any

      const created = await tx.order.create({
        data: {
          orgId,
          cartId: session.cartId,
          orderNumber,
          fiscalYear,
          subtotal,
          tax,
          total,
          status: 'created',
          snapshot: {
            create: { phone: session.phone!, email: session.email ?? null, name: null },
          },
          address: {
            create: {
              street: addr?.street ?? '',
              city: addr?.city ?? '',
              state: addr?.state ?? '',
              pincode: addr?.pincode ?? '',
              country: addr?.country ?? 'India',
            },
          },
          timeline: {
            create: { status: 'created', reason: 'Order placed' },
          },
          items: {
            createMany: {
              data: session.cart.items.map((item: any) => ({
                productId: item.productId,
                productName: item.product.name,
                sku: item.product.sku ?? null,
                quantity: item.quantity,
                price: item.priceAtAdd,
              })),
            },
          },
          payments: { create: { orgId, amount: total, status: 'intent_created' } },
        },
        include: { items: { include: { product: true } } },
      })

      await tx.checkoutSession.update({
        where: { id: session.id },
        data: { status: 'confirmed', orderId: created.id },
      })

      await tx.cartItem.deleteMany({ where: { cartId: session.cartId } })

      return created
    })

    // B.2: Store response in idempotency cache
    const response: any = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      fiscalYear: order.fiscalYear,
      total: order.total,
      status: order.status,
      items: order.items.map((item: any) => ({
        productName: item.product.name,
        quantity: item.quantity,
        price: item.price,
      })),
      createdAt: order.createdAt.toISOString(),
    }

    await prisma.idempotencyKey.create({
      data: {
        orgId,
        key: input.idempotencyKey,
        statusCode: 201,
        response,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })

    return response
  } catch (err: any) {
    // Store error in idempotency cache so retries get the same error (not a new attempt)
    await prisma.idempotencyKey.create({
      data: {
        orgId,
        key: input.idempotencyKey,
        statusCode: 400,
        response: { error: err.message },
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    }).catch(() => {})
    throw err
  }
}

module.exports = { submitPhone, verifyOtp, submitAddress, confirmCheckout }
