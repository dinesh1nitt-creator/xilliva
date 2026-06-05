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
