import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const { v4: uuidv4 } = require('uuid')
const { getOrCreateCart, addToCart, removeFromCart, getCart, clearCart } = require('./cart.service')
const { submitPhone, verifyOtp, submitAddress, confirmCheckout } = require('./checkout.service')

const AddToCartSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional(),
  quantity: z.number().int().positive(),
})

const CheckoutPhoneSchema = z.object({
  phone: z.string().regex(/^\+\d{1,3}\d{4,14}$/, 'Invalid phone format'),
  email: z.string().email().optional(),
})

const CheckoutVerifyOtpSchema = z.object({
  sessionId: z.string().uuid(),
  otpCode: z.string().length(6),
})

const CheckoutAddressSchema = z.object({
  sessionId: z.string().uuid(),
  address: z.object({
    street: z.string(),
    city: z.string(),
    state: z.string(),
    pincode: z.string(),
    country: z.string().optional(),
  }),
})

const CheckoutConfirmSchema = z.object({
  sessionId: z.string().uuid(),
  idempotencyKey: z.string().uuid().optional(),
})

async function getOrCreateCartHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const sessionId = (req.query as any).sessionId || uuidv4()
    const cartId = await getOrCreateCart((req as any).user.orgId, sessionId)
    const cart = await getCart((req as any).user.orgId, cartId)
    return reply.send({ cartId, sessionId, ...cart })
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function addToCartHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = AddToCartSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { cartId } = req.params as { cartId: string }
    await addToCart((req as any).user.orgId, cartId, parsed.data)
    const cart = await getCart((req as any).user.orgId, cartId)
    return reply.send(cart)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function removeFromCartHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { cartId, itemId } = req.params as { cartId: string; itemId: string }
    await removeFromCart((req as any).user.orgId, cartId, itemId)
    const cart = await getCart((req as any).user.orgId, cartId)
    return reply.send(cart)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function clearCartHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { cartId } = req.params as { cartId: string }
    await clearCart((req as any).user.orgId, cartId)
    return reply.status(204).send()
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function checkoutPhoneHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CheckoutPhoneSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { cartId } = req.params as { cartId: string }
    const result = await submitPhone((req as any).user.orgId, cartId, parsed.data)
    return reply.send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function checkoutVerifyOtpHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CheckoutVerifyOtpSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const result = await verifyOtp((req as any).user.orgId, parsed.data)
    return reply.send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function checkoutAddressHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CheckoutAddressSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const result = await submitAddress((req as any).user.orgId, parsed.data)
    return reply.send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function checkoutConfirmHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CheckoutConfirmSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const idempotencyKey = parsed.data.idempotencyKey || uuidv4()
    const result = await confirmCheckout((req as any).user.orgId, {
      sessionId: parsed.data.sessionId,
      idempotencyKey,
    })
    return reply.status(201).send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

module.exports = {
  getOrCreateCartHandler,
  addToCartHandler,
  removeFromCartHandler,
  clearCartHandler,
  checkoutPhoneHandler,
  checkoutVerifyOtpHandler,
  checkoutAddressHandler,
  checkoutConfirmHandler,
}
