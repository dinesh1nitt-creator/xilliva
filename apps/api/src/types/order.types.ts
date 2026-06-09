export interface OrderResponse {
  id: string
  orderNumber: string
  fiscalYear: string
  status: string
  subtotal: number
  tax: number
  shipping: number
  total: number
  confirmedAt: string | null
  paidAt: string | null
  shippedAt: string | null
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
  snapshot: { phone: string; email: string | null; name: string | null } | null
  address: { street: string; city: string; state: string; pincode: string; country: string } | null
  items: Array<{ id: string; productId: string; productName: string; sku: string | null; quantity: number; price: number }>
  timeline: Array<{ status: string; reason: string | null; changedAt: string; changedBy: string | null }>
}

export interface UpdateOrderStatusInput {
  status: string
  reason?: string
  changedBy?: string
}

export interface ListOrdersParams {
  page?: number
  limit?: number
  status?: string
}
