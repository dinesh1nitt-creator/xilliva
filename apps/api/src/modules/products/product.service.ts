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

async function decrementStockAtomic(input: StockDecrementInput): Promise<StockDecrementResult> {
  try {
    const result = await prisma.$transaction(async (tx: any) => {
      let newStock: number

      if (input.variantId) {
        // B.1 for variants
        const rows = await tx.$queryRaw<Array<{ new_stock: bigint }>>`
          UPDATE product_variants
          SET stock = stock - ${input.quantity}
          WHERE id = ${input.variantId}::uuid
            AND stock >= ${input.quantity}
          RETURNING stock AS new_stock
        `
        if (rows.length === 0) throw new Error('OUT_OF_STOCK')
        newStock = Number(rows[0].new_stock)
      } else {
        // B.1 for base product
        const rows = await tx.$queryRaw<Array<{ new_stock: bigint }>>`
          UPDATE products
          SET current_stock = current_stock - ${input.quantity}
          WHERE id = ${input.productId}::uuid
            AND org_id = ${input.orgId}::uuid
            AND track_inventory = true
            AND current_stock >= ${input.quantity}
          RETURNING current_stock AS new_stock
        `
        if (rows.length === 0) throw new Error('OUT_OF_STOCK')
        newStock = Number(rows[0].new_stock)
      }

      // Record ledger in same transaction (both committed or both rolled back)
      await tx.inventoryAdjustment.create({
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
    })

    return result
  } catch (err: any) {
    if (err.message === 'OUT_OF_STOCK') {
      return { success: false, error: 'OUT_OF_STOCK' }
    }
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
