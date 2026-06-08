import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  createVariant,
  getInventoryHistory,
  addStockManually,
} = require('./product.service')

const CreateProductSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  sku: z.string().optional(),
  hsnCode: z.string().optional(),
  sacCode: z.string().optional(),
  taxProfileId: z.string().uuid(),
  sellingPrice: z.number().int().positive(),
  comparePrice: z.number().int().positive().optional(),
  costPrice: z.number().int().positive().optional(),
  trackInventory: z.boolean().optional(),
  lowStockAlert: z.number().int().nonnegative().optional(),
  status: z.enum(['active', 'draft', 'archived']).optional(),
})

const UpdateProductSchema = CreateProductSchema.partial()

const CreateVariantSchema = z.object({
  name: z.string().min(1),
  sku: z.string().optional(),
  sellingPrice: z.number().int().positive().optional(),
})

const StockAdjustmentSchema = z.object({
  quantity: z.number().int(),
  reason: z.string().min(1),
  type: z.enum(['stock_added', 'stock_removed', 'manual_adjustment']),
})

async function createProductHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CreateProductSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const product = await createProduct((req as any).user.userId, (req as any).user.userId, parsed.data)
    return reply.status(201).send(product)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function listProductsHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const q = req.query as any
    const result = await listProducts(
      (req as any).user.orgId,
      parseInt(q.page || '1'),
      parseInt(q.limit || '50'),
      q.status
    )
    return reply.send(result)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function getProductHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { productId } = req.params as { productId: string }
    const product = await getProduct((req as any).user.orgId, productId)
    if (!product) return reply.status(404).send({ error: 'PRODUCT_NOT_FOUND' })
    return reply.send(product)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function updateProductHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = UpdateProductSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { productId } = req.params as { productId: string }
    const product = await updateProduct((req as any).user.orgId, productId, parsed.data)
    return reply.send(product)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function createVariantHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CreateVariantSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { productId } = req.params as { productId: string }
    const variant = await createVariant((req as any).user.orgId, productId, parsed.data)
    return reply.status(201).send(variant)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

async function getInventoryHistoryHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { productId } = req.params as { productId: string }
    const q = req.query as any
    const result = await getInventoryHistory(
      (req as any).user.orgId,
      productId,
      parseInt(q.page || '1'),
      parseInt(q.limit || '50')
    )
    return reply.send(result)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function adjustStockHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = StockAdjustmentSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }
  try {
    const { productId } = req.params as { productId: string }
    const { variantId } = req.query as { variantId?: string }
    const result = await addStockManually(
      (req as any).user.orgId,
      productId,
      variantId,
      parsed.data
    )
    return reply.send(result)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

module.exports = {
  createProductHandler,
  listProductsHandler,
  getProductHandler,
  updateProductHandler,
  createVariantHandler,
  getInventoryHistoryHandler,
  adjustStockHandler,
}
