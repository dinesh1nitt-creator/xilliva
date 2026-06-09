export interface InvoiceLineItemResponse {
  productName: string
  hsnCode: string | null
  sacCode: string | null
  quantity: number
  sellingPrice: number
  taxRate: number
  lineTotal: number
  lineTax: number
}

export interface InvoiceGSTResponse {
  cgstRate: number
  cgstAmount: number
  sgstRate: number
  sgstAmount: number
  igstRate: number
  igstAmount: number
  totalTaxAmount: number
}

export interface InvoiceResponse {
  id: string
  invoiceNumber: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  address: { street: string; city: string; state: string; pincode: string; country: string }
  sellerGSTIN: string | null
  isBillOfSupply: boolean
  lineItems: InvoiceLineItemResponse[]
  gst: InvoiceGSTResponse
  subtotal: number
  totalTax: number
  total: number
  subtotalInWords: string
  totalInWords: string
  generatedAt: string
}
