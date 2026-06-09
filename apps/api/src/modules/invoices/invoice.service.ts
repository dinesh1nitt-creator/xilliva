const prisma = require('../../lib/prisma')

// ─── FISCAL YEAR ──────────────────────────────────────────────────────────────

function getFiscalYear(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  if (month >= 4) return `${year}-${String(year + 1).slice(2)}`
  return `${year - 1}-${String(year).slice(2)}`
}

// ─── AMOUNTS IN WORDS ─────────────────────────────────────────────────────────

function numberToWords(num: number): string {
  if (num === 0) return 'Zero'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const scales = ['', 'Thousand', 'Lakh', 'Crore']

  let words = ''
  let scaleIndex = 0

  while (num > 0) {
    const chunk = num % 1000
    if (chunk > 0) {
      let chunkWords = ''
      const hundreds = Math.floor(chunk / 100)
      if (hundreds > 0) chunkWords += ones[hundreds] + ' Hundred '
      const remainder = chunk % 100
      if (remainder >= 20) {
        chunkWords += tens[Math.floor(remainder / 10)] + ' ' + ones[remainder % 10]
      } else if (remainder >= 10) {
        chunkWords += teens[remainder - 10]
      } else if (remainder > 0) {
        chunkWords += ones[remainder]
      }
      words = chunkWords.trim() + (scales[scaleIndex] ? ' ' + scales[scaleIndex] : '') + (words ? ' ' + words : '')
    }
    num = Math.floor(num / 1000)
    scaleIndex++
  }

  return words.trim()
}

function paiseToWords(paise: number): string {
  const rupees = Math.floor(paise / 100)
  const remainingPaise = paise % 100
  let words = numberToWords(rupees) + ' Rupees'
  if (remainingPaise > 0) words += ' and ' + numberToWords(remainingPaise) + ' Paise'
  return words
}

// ─── INVOICE NUMBER (ATOMIC) ──────────────────────────────────────────────────

async function generateInvoiceNumber(orgId: string): Promise<string> {
  const fiscalYear = getFiscalYear()
  const yearForNumber = fiscalYear.slice(0, 4)

  const result = await prisma.$queryRaw<Array<{ nextNumber: bigint }>>`
    INSERT INTO invoice_sequences ("orgId", "fiscalYear", "nextNumber", "createdAt", "updatedAt")
    VALUES (${orgId}, ${fiscalYear}, 1, NOW(), NOW())
    ON CONFLICT ("orgId", "fiscalYear") DO UPDATE
    SET "nextNumber" = invoice_sequences."nextNumber" + 1, "updatedAt" = NOW()
    RETURNING "nextNumber"
  `

  const sequenceNumber = Number(result[0].nextNumber)
  return `INV-${yearForNumber}-${String(sequenceNumber).padStart(6, '0')}`
}

// ─── RESPONSE FORMATTER ───────────────────────────────────────────────────────

function formatInvoiceResponse(invoice: any) {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    customerName: invoice.customerName,
    customerPhone: invoice.customerPhone,
    customerEmail: invoice.customerEmail ?? null,
    address: {
      street: invoice.street,
      city: invoice.city,
      state: invoice.state,
      pincode: invoice.pincode,
      country: invoice.country,
    },
    sellerGSTIN: invoice.sellerGSTIN ?? null,
    isBillOfSupply: invoice.isBillOfSupply,
    lineItems: (invoice.lineItems || []).map((item: any) => ({
      productName: item.productName,
      hsnCode: item.hsnCode ?? null,
      sacCode: item.sacCode ?? null,
      quantity: item.quantity,
      sellingPrice: item.sellingPrice,
      taxRate: item.taxRate,
      lineTotal: item.lineTotal,
      lineTax: item.lineTax,
    })),
    gst: invoice.taxDetails
      ? {
          cgstRate: invoice.taxDetails.cgstRate,
          cgstAmount: invoice.taxDetails.cgstAmount,
          sgstRate: invoice.taxDetails.sgstRate,
          sgstAmount: invoice.taxDetails.sgstAmount,
          igstRate: invoice.taxDetails.igstRate,
          igstAmount: invoice.taxDetails.igstAmount,
          totalTaxAmount: invoice.taxDetails.totalTaxAmount,
        }
      : { cgstRate: 0, cgstAmount: 0, sgstRate: 0, sgstAmount: 0, igstRate: 0, igstAmount: 0, totalTaxAmount: 0 },
    subtotal: invoice.subtotal,
    totalTax: invoice.totalTax,
    total: invoice.total,
    subtotalInWords: paiseToWords(invoice.subtotal),
    totalInWords: paiseToWords(invoice.total),
    generatedAt: invoice.generatedAt.toISOString(),
  }
}

// ─── GENERATE INVOICE ─────────────────────────────────────────────────────────

async function generateInvoiceForOrder(orgId: string, orderId: string): Promise<any> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      snapshot: true,
      address: true,
      items: { include: { product: { include: { taxProfile: true } } } },
    },
  })

  if (!order || order.orgId !== orgId) {
    const err: any = new Error('ORDER_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (order.status !== 'paid') {
    const err: any = new Error('INVALID_ORDER_STATUS_FOR_INVOICE')
    err.statusCode = 409
    throw err
  }

  // Idempotent: return existing
  const existing = await prisma.invoice.findFirst({ where: { orgId, orderId } })
  if (existing) return getInvoice(orgId, existing.id)

  const invoiceNumber = await generateInvoiceNumber(orgId)
  const fiscalYear = getFiscalYear()

  // v1: no GSTIN in org → Bill of Supply
  const sellerGSTIN: string | null = null
  const sellerStateCode = 'MH' // default — org.stateCode not in schema yet
  const isBillOfSupply = !sellerGSTIN
  const customerStateCode = order.address!.state

  // Line items — use price from OrderItem (snapshot), taxRate from product.taxProfile
  const lineItemsData = order.items.map((item: any) => {
    const taxRate = item.product?.taxProfile?.rate ?? 0
    const lineTotal = item.quantity * item.price
    const lineTax = isBillOfSupply ? 0 : Math.round(lineTotal * taxRate / 10000)
    return {
      productName: item.productName,
      hsnCode: item.product?.hsnCode ?? null,
      sacCode: item.product?.sacCode ?? null,
      quantity: item.quantity,
      sellingPrice: item.price,
      taxRate,
      lineTotal,
      lineTax,
    }
  })

  const subtotal = lineItemsData.reduce((sum: number, item: any) => sum + item.lineTotal, 0)
  const preRoutingTax = lineItemsData.reduce((sum: number, item: any) => sum + item.lineTax, 0)

  // GST routing engine
  let cgstAmount = 0, sgstAmount = 0, igstAmount = 0
  let cgstRate = 0, sgstRate = 0, igstRate = 0

  if (!isBillOfSupply && preRoutingTax > 0) {
    const isSameState = sellerStateCode.toUpperCase() === customerStateCode.toUpperCase()
    if (isSameState) {
      cgstAmount = Math.floor(preRoutingTax / 2)
      sgstAmount = preRoutingTax - cgstAmount
      const effectiveRate = subtotal > 0 ? Math.round(preRoutingTax / subtotal * 10000) : 0
      cgstRate = Math.floor(effectiveRate / 2)
      sgstRate = effectiveRate - cgstRate
    } else {
      igstAmount = preRoutingTax
      igstRate = subtotal > 0 ? Math.round(preRoutingTax / subtotal * 10000) : 0
    }
  }

  const totalTax = cgstAmount + sgstAmount + igstAmount
  const total = subtotal + totalTax

  const invoice = await prisma.invoice.create({
    data: {
      orgId,
      orderId,
      invoiceNumber,
      fiscalYear,
      customerName: order.snapshot!.name ?? order.snapshot!.phone,
      customerPhone: order.snapshot!.phone,
      customerEmail: order.snapshot?.email ?? null,
      street: order.address!.street,
      city: order.address!.city,
      state: order.address!.state,
      pincode: order.address!.pincode,
      country: order.address!.country,
      sellerGSTIN,
      isBillOfSupply,
      subtotal,
      cgst: cgstAmount,
      sgst: sgstAmount,
      igst: igstAmount,
      totalTax,
      total,
      lineItems: {
        createMany: {
          data: lineItemsData.map((item: any) => ({
            productName: item.productName,
            hsnCode: item.hsnCode,
            sacCode: item.sacCode,
            quantity: item.quantity,
            sellingPrice: item.sellingPrice,
            taxRate: item.taxRate,
            lineTotal: item.lineTotal,
            lineTax: item.lineTax,
          })),
        },
      },
      taxDetails: {
        create: {
          cgstRate, cgstAmount, sgstRate, sgstAmount, igstRate, igstAmount,
          totalTaxAmount: totalTax,
        },
      },
    },
    include: { lineItems: true, taxDetails: true },
  })

  return formatInvoiceResponse(invoice)
}

// ─── GET / LIST ───────────────────────────────────────────────────────────────

async function getInvoice(orgId: string, invoiceId: string): Promise<any> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lineItems: true, taxDetails: true },
  })

  if (!invoice || invoice.orgId !== orgId) {
    const err: any = new Error('INVOICE_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  return formatInvoiceResponse(invoice)
}

async function listInvoices(orgId: string, page: number = 1, limit: number = 50): Promise<any> {
  const skip = (page - 1) * limit

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where: { orgId },
      skip,
      take: limit,
      orderBy: { generatedAt: 'desc' },
      include: { lineItems: true, taxDetails: true },
    }),
    prisma.invoice.count({ where: { orgId } }),
  ])

  return {
    invoices: invoices.map(formatInvoiceResponse),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

module.exports = { getFiscalYear, generateInvoiceForOrder, getInvoice, listInvoices }
