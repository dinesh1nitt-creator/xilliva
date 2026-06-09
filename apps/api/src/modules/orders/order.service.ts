const prisma = require('../../lib/prisma')

// ─── FISCAL YEAR ─────────────────────────────────────────────────────────────

function getFiscalYear(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  if (month >= 4) return `${year}-${String(year + 1).slice(2)}`
  return `${year - 1}-${String(year).slice(2)}`
}

// ─── B.4 ATOMIC ORDER NUMBERING ──────────────────────────────────────────────

async function generateOrderNumber(orgId: string): Promise<string> {
  const fiscalYear = getFiscalYear()
  const yearForNumber = fiscalYear.slice(0, 4)

  // Single atomic INSERT ... ON CONFLICT DO UPDATE — no race conditions possible
  const result = await prisma.$queryRaw<Array<{ nextNumber: bigint }>>`
    INSERT INTO order_sequences ("orgId", "fiscalYear", "nextNumber", "createdAt", "updatedAt")
    VALUES (${orgId}, ${fiscalYear}, 1, NOW(), NOW())
    ON CONFLICT ("orgId", "fiscalYear") DO UPDATE
    SET "nextNumber" = order_sequences."nextNumber" + 1, "updatedAt" = NOW()
    RETURNING "nextNumber"
  `

  const sequenceNumber = Number(result[0].nextNumber)
  return `ORD-${yearForNumber}-${String(sequenceNumber).padStart(6, '0')}`
}

// ─── RESPONSE FORMATTER ───────────────────────────────────────────────────────

function formatOrderResponse(order: any) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    fiscalYear: order.fiscalYear,
    status: order.status,
    subtotal: order.subtotal,
    tax: order.tax,
    shipping: order.shipping,
    total: order.total,
    confirmedAt: order.confirmedAt?.toISOString() ?? null,
    paidAt: order.paidAt?.toISOString() ?? null,
    shippedAt: order.shippedAt?.toISOString() ?? null,
    deliveredAt: order.deliveredAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    snapshot: order.snapshot
      ? { phone: order.snapshot.phone, email: order.snapshot.email, name: order.snapshot.name }
      : null,
    address: order.address
      ? {
          street: order.address.street,
          city: order.address.city,
          state: order.address.state,
          pincode: order.address.pincode,
          country: order.address.country,
        }
      : null,
    items: (order.items || []).map((item: any) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      quantity: item.quantity,
      price: item.price,
    })),
    timeline: (order.timeline || []).map((entry: any) => ({
      status: entry.status,
      reason: entry.reason,
      changedAt: entry.createdAt.toISOString(),
      changedBy: entry.changedBy,
    })),
  }
}

// ─── QUERIES ──────────────────────────────────────────────────────────────────

async function getOrder(orgId: string, orderId: string): Promise<any> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, orgId },
    include: {
      items: true,
      snapshot: true,
      address: true,
      timeline: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!order) {
    const err: any = new Error('ORDER_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  return formatOrderResponse(order)
}

async function getOrderByNumber(orgId: string, orderNumber: string): Promise<any> {
  const order = await prisma.order.findFirst({
    where: { orgId, orderNumber },
    include: {
      items: true,
      snapshot: true,
      address: true,
      timeline: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!order) {
    const err: any = new Error('ORDER_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  return formatOrderResponse(order)
}

async function listOrders(orgId: string, params: any): Promise<any> {
  const page = params.page || 1
  const limit = Math.min(params.limit || 20, 100)
  const skip = (page - 1) * limit

  const where: any = { orgId }
  if (params.status) where.status = params.status

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        items: true,
        snapshot: true,
        address: true,
        timeline: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
    prisma.order.count({ where }),
  ])

  return {
    data: orders.map(formatOrderResponse),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

// ─── STATUS MACHINE ───────────────────────────────────────────────────────────

const allowedTransitions: Record<string, string[]> = {
  created: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

async function updateOrderStatus(orgId: string, orderId: string, input: any): Promise<any> {
  const order = await prisma.order.findFirst({ where: { id: orderId, orgId } })
  if (!order) {
    const err: any = new Error('ORDER_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  const allowed = allowedTransitions[order.status] || []
  if (!allowed.includes(input.status)) {
    const err: any = new Error(`INVALID_TRANSITION: ${order.status} → ${input.status}`)
    err.statusCode = 400
    throw err
  }

  const timestampUpdates: any = {}
  if (input.status === 'confirmed') timestampUpdates.confirmedAt = new Date()
  if (input.status === 'shipped') timestampUpdates.shippedAt = new Date()
  if (input.status === 'delivered') timestampUpdates.deliveredAt = new Date()

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: input.status,
      ...timestampUpdates,
      timeline: {
        create: {
          status: input.status,
          reason: input.reason ?? null,
          changedBy: input.changedBy ?? null,
        },
      },
    },
    include: {
      items: true,
      snapshot: true,
      address: true,
      timeline: { orderBy: { createdAt: 'desc' } },
    },
  })

  return formatOrderResponse(updated)
}

module.exports = { getFiscalYear, generateOrderNumber, getOrder, getOrderByNumber, listOrders, updateOrderStatus }
