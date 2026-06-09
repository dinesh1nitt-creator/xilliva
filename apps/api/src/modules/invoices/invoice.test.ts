import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

const { getFiscalYear, generateInvoiceForOrder, getInvoice, listInvoices } = require('./invoice.service')

const prisma = new PrismaClient()

describe('Invoice Service (GST Routing)', () => {
  let orgId: string
  let orderId: string
  let invoiceId: string
  let taxProfileId: string
  let productId: string

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { slug: `test-invoices-${Date.now()}`, name: 'Test Invoices Org' },
    })
    orgId = org.id

    const taxProfile = await prisma.taxProfile.create({
      data: { name: `GST 18% invoice ${Date.now()}`, rate: 1800 },
    })
    taxProfileId = taxProfile.id

    const product = await prisma.product.create({
      data: { orgId, name: 'Invoice Product', sellingPrice: 10000, taxProfileId, hsnCode: '6203', currentStock: 100, trackInventory: true, createdBy: 'test' },
    })
    productId = product.id

    const cart = await prisma.cart.create({ data: { orgId, sessionId: uuidv4() } })

    const order = await prisma.order.create({
      data: {
        orgId,
        cartId: cart.id,
        orderNumber: `ORD-INV-${Date.now()}`,
        fiscalYear: '2024-25',
        subtotal: 10000,
        tax: 1800,
        total: 11800,
        status: 'paid',
        paidAt: new Date(),
        snapshot: { create: { phone: '+919876543210', name: 'Invoice Test Customer', email: 'test@example.com' } },
        address: { create: { street: '123 Main St', city: 'Mumbai', state: 'MH', pincode: '400001' } },
        items: { createMany: { data: [{ productId, productName: 'Invoice Product', quantity: 1, price: 10000 }] } },
        timeline: { create: { status: 'paid' } },
      },
    })
    orderId = order.id
  }, 30000)

  afterAll(async () => {
    await prisma.invoiceLineItem.deleteMany({ where: { invoice: { orgId } } })
    await prisma.invoiceGST.deleteMany({ where: { invoice: { orgId } } })
    await prisma.invoice.deleteMany({ where: { orgId } })
    await prisma.invoiceSequence.deleteMany({ where: { orgId } })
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

  it('should generate invoice for paid order', async () => {
    const invoice = await generateInvoiceForOrder(orgId, orderId)

    expect(invoice.invoiceNumber).toMatch(/^INV-\d{4}-\d{6}$/)
    expect(invoice.customerName).toBe('Invoice Test Customer')
    expect(invoice.isBillOfSupply).toBe(true)
    expect(invoice.subtotal).toBe(10000)
    expect(invoice.total).toBe(10000)

    invoiceId = invoice.id
  })

  it('should not duplicate invoice for same order', async () => {
    const inv1 = await generateInvoiceForOrder(orgId, orderId)
    const inv2 = await generateInvoiceForOrder(orgId, orderId)
    expect(inv1.id).toBe(inv2.id)
  })

  it('should reject invoice generation for non-paid order', async () => {
    const cart = await prisma.cart.create({ data: { orgId, sessionId: uuidv4() } })
    const order = await prisma.order.create({
      data: {
        orgId,
        cartId: cart.id,
        orderNumber: `ORD-INV-NP-${Date.now()}`,
        fiscalYear: '2024-25',
        subtotal: 5000,
        tax: 900,
        total: 5900,
        status: 'created',
        snapshot: { create: { phone: '+919876543211', name: 'Test' } },
        address: { create: { street: '456 Oak St', city: 'Delhi', state: 'DL', pincode: '110001' } },
        items: { createMany: { data: [{ productId, productName: 'Invoice Product', quantity: 1, price: 5000 }] } },
        timeline: { create: { status: 'created' } },
      },
    })
    await expect(generateInvoiceForOrder(orgId, order.id)).rejects.toThrow('INVALID_ORDER_STATUS_FOR_INVOICE')
  })

  it('should format amounts in words', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    expect(invoice.subtotalInWords).toBeDefined()
    expect(invoice.subtotalInWords).toContain('Rupees')
    expect(invoice.totalInWords).toBeDefined()
    expect(invoice.totalInWords).toContain('Rupees')
  })

  it('should get invoice by ID', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    expect(invoice.id).toBe(invoiceId)
    expect(invoice.invoiceNumber).toBeDefined()
  })

  it('should list invoices paginated', async () => {
    const result = await listInvoices(orgId, 1, 10)
    expect(result.invoices.length).toBeGreaterThan(0)
    expect(result.pagination.page).toBe(1)
    expect(result.pagination.total).toBeGreaterThan(0)
  })

  it('should preserve line items with HSN codes', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    expect(invoice.lineItems.length).toBeGreaterThan(0)
    expect(invoice.lineItems[0].productName).toBeDefined()
    expect(invoice.lineItems[0].hsnCode).toBe('6203')
  })

  it('should enforce org scoping', async () => {
    await expect(getInvoice('00000000-0000-0000-0000-000000000000', invoiceId)).rejects.toThrow('INVOICE_NOT_FOUND')
  })

  it('Bill of Supply (no GSTIN): should show zero tax', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    expect(invoice.isBillOfSupply).toBe(true)
    expect(invoice.gst.cgstAmount).toBe(0)
    expect(invoice.gst.sgstAmount).toBe(0)
    expect(invoice.gst.igstAmount).toBe(0)
    expect(invoice.totalTax).toBe(0)
  })

  it('Invoice number format: INV-{year}-{6digits}', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    const match = invoice.invoiceNumber.match(/^INV-(\d{4})-(\d{6})$/)
    expect(match).not.toBeNull()
    // Year matches the start year of the current fiscal year
    const expectedYear = getFiscalYear().slice(0, 4)
    expect(match![1]).toBe(expectedYear)
    expect(parseInt(match![2])).toBeGreaterThan(0)
  })

  it('should include complete address snapshot', async () => {
    const invoice = await getInvoice(orgId, invoiceId)
    expect(invoice.address.city).toBe('Mumbai')
    expect(invoice.address.state).toBe('MH')
    expect(invoice.address.pincode).toBe('400001')
  })
})
