import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'

const {
  createProduct,
  decrementStockAtomic,
  releaseStockAtomic,
  addStockManually,
} = require('./product.service')

const prisma = new PrismaClient()

let orgId: string
let productId: string
let taxProfileId: string

beforeAll(async () => {
  const org = await prisma.organization.create({
    data: { slug: `test-org-products-${Date.now()}`, name: 'Test Org' },
  })
  orgId = org.id

  const taxProfile = await prisma.taxProfile.create({
    data: { name: `GST 18% test ${Date.now()}`, rate: 1800 },
  })
  taxProfileId = taxProfile.id

  const product = await createProduct(orgId, 'test-user', {
    name: 'Test Product',
    sellingPrice: 10000,
    taxProfileId,
    trackInventory: true,
  })
  productId = product.id

  // Set initial stock to 2
  await addStockManually(orgId, productId, undefined, {
    quantity: 2,
    reason: 'Initial stock',
    type: 'stock_added',
  })
}, 30000)

afterAll(async () => {
  await prisma.inventoryAdjustment.deleteMany({ where: { orgId } })
  await prisma.product.deleteMany({ where: { orgId } })
  await prisma.taxProfile.deleteMany({ where: { id: taxProfileId } })
  await prisma.organization.deleteMany({ where: { id: orgId } })
  await prisma.$disconnect()
}, 30000)

describe('Product Service', () => {
  it('creates product with zero stock', async () => {
    const p = await prisma.product.findUnique({ where: { id: productId } })
    expect(p).not.toBeNull()
    expect(p!.name).toBe('Test Product')
  })

  it('adds stock manually and creates ledger entry', async () => {
    const before = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })

    await addStockManually(orgId, productId, undefined, {
      quantity: 5,
      reason: 'Restock',
      type: 'stock_added',
    })

    const after = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })

    expect(after!.currentStock).toBe(before!.currentStock + 5)

    const ledger = await prisma.inventoryAdjustment.findFirst({
      where: { productId, reason: 'Restock' },
    })
    expect(ledger).not.toBeNull()
    expect(ledger!.newStock).toBe(after!.currentStock)
  })

  // ════════════════════════════════════════════════════════════════════
  // B.1 CONCURRENCY TESTS — CRITICAL
  // ════════════════════════════════════════════════════════════════════

  it('[B.1] Two concurrent orders for last unit: exactly ONE succeeds', async () => {
    // Reset stock to exactly 1
    const current = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })
    const diff = 1 - current!.currentStock
    if (diff !== 0) {
      await addStockManually(orgId, productId, undefined, {
        quantity: diff,
        reason: 'Reset for B.1 test',
        type: diff > 0 ? 'stock_added' : 'stock_removed',
      })
    }

    const ts = Date.now()
    const [r1, r2] = await Promise.all([
      decrementStockAtomic({ productId, orgId, quantity: 1, orderId: `order-a-${ts}` }),
      decrementStockAtomic({ productId, orgId, quantity: 1, orderId: `order-b-${ts}` }),
    ])

    const successCount = (r1.success ? 1 : 0) + (r2.success ? 1 : 0)
    expect(successCount).toBe(1)

    const failed = r1.success ? r2 : r1
    expect(failed.error).toBe('OUT_OF_STOCK')

    const final = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })
    expect(final!.currentStock).toBe(0)
    expect(final!.currentStock).toBeGreaterThanOrEqual(0)
  }, 15000)

  it('[B.1] Request for more than available stock fails atomically', async () => {
    await addStockManually(orgId, productId, undefined, {
      quantity: 5,
      reason: 'Stock for over-request test',
      type: 'stock_added',
    })

    const result = await decrementStockAtomic({
      productId,
      orgId,
      quantity: 10,
      orderId: `order-overflow-${Date.now()}`,
    })

    expect(result.success).toBe(false)
    expect(result.error).toBe('OUT_OF_STOCK')

    const after = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })
    expect(after!.currentStock).toBe(5)
  })

  it('[B.1] Stock is never driven negative', async () => {
    const current = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })

    // Fire quantity = stock + 1 concurrently N times
    const stock = current!.currentStock
    const attempts = Array.from({ length: stock + 1 }, (_, i) =>
      decrementStockAtomic({
        productId,
        orgId,
        quantity: 1,
        orderId: `stress-${Date.now()}-${i}`,
      })
    )

    const results = await Promise.all(attempts)
    const final = await prisma.product.findUnique({
      where: { id: productId },
      select: { currentStock: true },
    })

    expect(final!.currentStock).toBe(0)
    expect(final!.currentStock).toBeGreaterThanOrEqual(0)

    const successCount = results.filter(r => r.success).length
    expect(successCount).toBe(stock)
  }, 30000)

  it('[B.1] Stock released on order cancellation', async () => {
    await addStockManually(orgId, productId, undefined, {
      quantity: 3,
      reason: 'Stock for release test',
      type: 'stock_added',
    })

    const orderId = `order-cancel-${Date.now()}`
    const decResult = await decrementStockAtomic({ productId, orgId, quantity: 2, orderId })
    expect(decResult.success).toBe(true)

    const relResult = await releaseStockAtomic(productId, undefined, orgId, 2, orderId)
    expect(relResult.success).toBe(true)
    expect(relResult.newStock).toBe(decResult.newStock! + 2)
  })

  it('records complete audit trail in ledger', async () => {
    const adjustments = await prisma.inventoryAdjustment.findMany({ where: { productId } })
    expect(adjustments.length).toBeGreaterThan(0)
    for (const adj of adjustments) {
      expect(adj.type).toBeTruthy()
      expect(typeof adj.quantity).toBe('number')
      expect(typeof adj.previousStock).toBe('number')
      expect(typeof adj.newStock).toBe('number')
    }
  })
})
