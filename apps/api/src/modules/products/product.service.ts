const prisma = require('../../lib/prisma')

import type {
  CreateProductRequest,
  UpdateProductRequest,
  StockAdjustmentRequest,
  CreateVariantRequest,
  StockDecrementInput,
  StockDecrementResult,
} from '../../types/product.types'

async function createProduct(orgId: string, userId: string, input: CreateProductRequest) {
  return prisma.product.create({
    data: {
      orgId,
      createdBy: userId,
      name: input.name,
      description: input.description ?? null,
      sku: input.sku ?? null,
      hsnCode: input.hsnCode ?? null,
      sacCode: input.sacCode ?? null,
      taxProfileId: input.taxProfileId,
      sellingPrice: input.sellingPrice,
      comparePrice: input.comparePrice ?? null,
      costPrice: input.costPrice ?? null,
      trackInventory: input.trackInventory ?? true,
      lowStockAlert: input.lowStockAlert ?? 10,
      status: input.status ?? 'active',
    },
    include: { taxProfile: true, variants: true },
  })
}

async function getProduct(orgId: string, productId: string) {
  return prisma.product.findFirst({
    where: { id: productId, orgId },
    include: { taxProfile: true, variants: true },
  })
}

async function listProducts(orgId: string, page = 1, limit = 50, status?: string) {
  const skip = (page - 1) * limit
  const where: any = { orgId }
  if (status && status !== 'all') {
    where.status = status
  } else {
    where.status = { not: 'archived' }
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      include: { taxProfile: true, variants: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ])

  return {
    products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

async function updateProduct(orgId: string, productId: string, input: UpdateProductRequest) {
  const existing = await prisma.product.findFirst({ where: { id: productId, orgId } })
  if (!existing) {
    const err: any = new Error('Product not found')
    err.statusCode = 404
    throw err
  }

  return prisma.product.update({
    where: { id: productId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.sku !== undefined && { sku: input.sku }),
      ...(input.hsnCode !== undefined && { hsnCode: input.hsnCode }),
      ...(input.sacCode !== undefined && { sacCode: input.sacCode }),
      ...(input.taxProfileId !== undefined && { taxProfileId: input.taxProfileId }),
      ...(input.sellingPrice !== undefined && { sellingPrice: input.sellingPrice }),
      ...(input.comparePrice !== undefined && { comparePrice: input.comparePrice }),
      ...(input.costPrice !== undefined && { costPrice: input.costPrice }),
      ...(input.lowStockAlert !== undefined && { lowStockAlert: input.lowStockAlert }),
      ...(input.status !== undefined && { status: input.status }),
    },
    include: { taxProfile: true, variants: true },
  })
}

async function createVariant(orgId: string, productId: string, input: CreateVariantRequest) {
  const product = await prisma.product.findFirst({ where: { id: productId, orgId } })
  if (!product) {
    const err: any = new Error('Product not found')
    err.statusCode = 404
    throw err
  }

  return prisma.productVariant.create({
    data: {
      productId,
      orgId,
      name: input.name,
      sku: input.sku ?? null,
      sellingPrice: input.sellingPrice ?? null,
      stock: 0,
    },
  })
}

async function getInventoryHistory(orgId: string, productId: string, page = 1, limit = 50) {
  const skip = (page - 1) * limit
  const [adjustments, total] = await Promise.all([
    prisma.inventoryAdjustment.findMany({
      where: { productId, orgId },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.inventoryAdjustment.count({ where: { productId, orgId } }),
  ])
  return {
    adjustments,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

async function addStockManually(
  orgId: string,
  productId: string,
  variantId: string | undefined,
  input: StockAdjustmentRequest
) {
  return prisma.$transaction(async (tx: any) => {
    const isVariant = !!variantId

    if (isVariant) {
      await tx.productVariant.update({
        where: { id: variantId },
        data: { stock: { increment: input.quantity } },
      })
    } else {
      await tx.product.update({
        where: { id: productId },
        data: { currentStock: { increment: input.quantity } },
      })
    }

    let newStock: number
    if (isVariant) {
      const v = await tx.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } })
      newStock = v?.stock ?? 0
    } else {
      const p = await tx.product.findUnique({ where: { id: productId }, select: { currentStock: true } })
      newStock = p?.currentStock ?? 0
    }

    await tx.inventoryAdjustment.create({
      data: {
        orgId,
        productId,
        variantId: variantId ?? null,
        type: input.type,
        quantity: input.quantity,
        previousStock: newStock - input.quantity,
        newStock,
        reason: input.reason,
      },
    })

    return { success: true, newStock }
  })
}

// ═══════════════════════════════════════════════════════════════════════
// B.1 ATOMIC STOCK DECREMENT — prevents overselling under concurrency
// ═══════════════════════════════════════════════════════════════════════
// Pattern: conditional UPDATE WHERE stock >= qty
//   - 0 rows returned → insufficient stock → throw OUT_OF_STOCK
//   - 1 row returned  → stock decremented → record ledger in same tx
// Postgres row-level locking ensures two concurrent requests for the
// last unit will serialize: the second sees stock=0, 0>=1 is false.
// ═══════════════════════════════════════════════════════════════════════

async function _executeDecrement(client: any, input: StockDecrementInput): Promise<StockDecrementResult> {
  let newStock: number

  if (input.variantId) {
    const rows = await client.$queryRaw<Array<{ new_stock: bigint }>>`
      UPDATE product_variants
      SET stock = stock - ${input.quantity}
      WHERE id = ${input.variantId}
        AND stock >= ${input.quantity}
      RETURNING stock AS new_stock
    `
    if (rows.length === 0) throw new Error('OUT_OF_STOCK')
    newStock = Number(rows[0].new_stock)
  } else {
    const rows = await client.$queryRaw<Array<{ new_stock: bigint }>>`
      UPDATE products
      SET "currentStock" = "currentStock" - ${input.quantity}
      WHERE id = ${input.productId}
        AND "orgId" = ${input.orgId}
        AND "trackInventory" = true
        AND "currentStock" >= ${input.quantity}
      RETURNING "currentStock" AS new_stock
    `
    if (rows.length === 0) throw new Error('OUT_OF_STOCK')
    newStock = Number(rows[0].new_stock)
  }

  await client.inventoryAdjustment.create({
    data: {
      orgId: input.orgId,
      productId: input.productId,
      variantId: input.variantId ?? null,
      type: 'order_reserve',
      quantity: -input.quantity,
      previousStock: newStock + input.quantity,
      newStock,
      reason: `Order ${input.orderId} reserved`,
      orderId: input.orderId,
    },
  })

  return { success: true, newStock }
}

// When tx is provided (called from within an outer transaction): throws on OUT_OF_STOCK.
// When called standalone (no tx): wraps in own transaction, returns { success: false } on OUT_OF_STOCK.
async function decrementStockAtomic(input: StockDecrementInput, tx?: any): Promise<StockDecrementResult> {
  if (tx) {
    return _executeDecrement(tx, input)
  }

  try {
    return await prisma.$transaction(async (innerTx: any) => _executeDecrement(innerTx, input))
  } catch (err: any) {
    if (err.message === 'OUT_OF_STOCK') return { success: false, error: 'OUT_OF_STOCK' }
    throw err
  }
}

async function releaseStockAtomic(
  productId: string,
  variantId: string | undefined,
  orgId: string,
  quantity: number,
  orderId: string
): Promise<StockDecrementResult> {
  return prisma.$transaction(async (tx: any) => {
    if (variantId) {
      await tx.productVariant.update({ where: { id: variantId }, data: { stock: { increment: quantity } } })
    } else {
      await tx.product.update({ where: { id: productId }, data: { currentStock: { increment: quantity } } })
    }

    let newStock: number
    if (variantId) {
      const v = await tx.productVariant.findUnique({ where: { id: variantId }, select: { stock: true } })
      newStock = v?.stock ?? 0
    } else {
      const p = await tx.product.findUnique({ where: { id: productId }, select: { currentStock: true } })
      newStock = p?.currentStock ?? 0
    }

    await tx.inventoryAdjustment.create({
      data: {
        orgId,
        productId,
        variantId: variantId ?? null,
        type: 'order_release',
        quantity,
        previousStock: newStock - quantity,
        newStock,
        reason: `Order ${orderId} cancelled/refunded`,
        orderId,
      },
    })

    return { success: true, newStock }
  })
}

module.exports = {
  createProduct,
  getProduct,
  listProducts,
  updateProduct,
  createVariant,
  getInventoryHistory,
  addStockManually,
  decrementStockAtomic,
  releaseStockAtomic,
}
