export type OrderStatus =
  | 'Pending'
  | 'Awaiting Pickup'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Refused'

export type ProductStatus = 'Active' | 'Draft' | 'Out of stock' | 'Low stock'
export type CampaignStatus = 'Active' | 'Scheduled' | 'Completed' | 'Draft' | 'Running'
export type LifecycleStage = 'Lead' | 'Customer' | 'VIP' | 'Churned'
export type Channel = 'INSTAGRAM' | 'WHATSAPP'

export interface ProductVariant {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  status: 'In stock' | 'Low stock' | 'Out of stock'
}

export interface Product {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  status: ProductStatus
  category: string
  variants: ProductVariant[]
  updatedAt: string
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  channels: Channel[]
  lifecycle: LifecycleStage
  orders: number
  totalSpent: number
  lastActive: string
}

export interface Order {
  id: string
  orderNumber: string
  customer: { name: string; phone: string; email: string }
  amount: number
  status: OrderStatus
  paymentMethod: string
  paymentStatus: 'Paid' | 'Pending' | 'Failed'
  channel: Channel
  createdAt: string
  items: { name: string; variant: string; qty: number; price: number }[]
}

export interface Conversation {
  id: string
  contact: string
  channel: Channel
  lastMessage: string
  time: string
  unread: number
  status: 'Open' | 'Resolved' | 'Snoozed'
}

export interface Campaign {
  id: string
  name: string
  type: 'Broadcast' | 'Automated'
  channels: Channel[]
  status: CampaignStatus
  sent: number
  openRate: number
  clickRate: number
  orders: number
  revenue: number
  startDate: string
}

// ─── API types (Phase 2C) ────────────────────────────────────────────────────

export interface ApiOrderTimeline {
  status: string
  reason?: string
  createdAt: string
}

export interface ApiOrderAddress {
  street: string
  city: string
  state: string
  pincode: string
}

export interface ApiOrderSnapshot {
  phone: string
  name: string
  email?: string
}

export interface ApiOrderItem {
  productId: string
  productName: string
  quantity: number
  price: number
}

export interface ApiOrderPayment {
  status: 'pending' | 'paid' | 'failed' | 'cancelled'
  method: string
  amount: number
  transactionId?: string
}

export interface ApiOrder {
  id: string
  orgId: string
  cartId: string
  orderNumber: string
  status: 'created' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  subtotal: number
  tax: number
  total: number
  snapshot: ApiOrderSnapshot
  address: ApiOrderAddress
  items: ApiOrderItem[]
  payment: ApiOrderPayment
  timeline: ApiOrderTimeline[]
  paidAt?: string
  createdAt: string
  updatedAt: string
}

export interface ApiOrdersListResponse {
  orders: ApiOrder[]
  total: number
  pages: number
}

export interface ApiInvoiceLineItem {
  productName: string
  hsnCode?: string
  sacCode?: string
  quantity: number
  sellingPrice: number
  taxRate: number
  lineTotal: number
  lineTax: number
}

export interface ApiInvoice {
  id: string
  invoiceNumber: string
  orderId: string
  customerName: string
  customerPhone: string
  customerEmail?: string
  address: ApiOrderAddress
  lineItems: ApiInvoiceLineItem[]
  subtotal: number
  cgst: number
  sgst: number
  igst: number
  totalTax: number
  total: number
  isBillOfSupply: boolean
  generatedAt: string
}

export interface ApiInvoicesListResponse {
  invoices: ApiInvoice[]
  total: number
  pages: number
}

// ─── Analytics types (Phase 2D) ─────────────────────────────────────────────

export interface TopProduct {
  id: string
  name: string
  units: number
  revenue: number // paise
  imageUrl?: string
}

export interface TopCustomer {
  id: string
  name: string
  phone: string
  totalRevenue: number // paise
  orderCount: number
}

export interface ChartDataPoint {
  date: string
  revenue: number // rupees (for chart display)
  orders: number
}

export interface AnalyticsMetrics {
  revenue: { total: number; delta: number }
  orders: { total: number; delta: number }
  topProducts: TopProduct[]
  topCustomers: TopCustomer[]
}
