import type { ApiOrder } from '@/lib/types'

export function getApiStatusLabel(status: string): string {
  const map: Record<string, string> = {
    created: 'Pending',
    confirmed: 'Confirmed',
    processing: 'Awaiting Pickup',
    shipped: 'In Transit',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  }
  return map[status] ?? status.charAt(0).toUpperCase() + status.slice(1)
}

export function getPaymentStatusLabel(status: string): string {
  const map: Record<string, string> = {
    paid: 'Paid',
    pending: 'Pending',
    failed: 'Failed',
    cancelled: 'Cancelled',
  }
  return map[status] ?? status.charAt(0).toUpperCase() + status.slice(1)
}

export function getPaymentMethodLabel(method: string): string {
  const map: Record<string, string> = {
    upi: 'UPI',
    card: 'Card',
    cod: 'COD',
    wallet: 'Wallet',
    bank_transfer: 'Bank Transfer',
  }
  return map[method] ?? method.toUpperCase()
}

export function getTimelineStepStatus(
  orderStatus: string,
  step: string
): 'completed' | 'current' | 'pending' {
  const flow = ['created', 'confirmed', 'processing', 'shipped', 'delivered']
  const currentIdx = flow.indexOf(orderStatus)
  const stepIdx = flow.indexOf(step)
  if (currentIdx === -1 || stepIdx === -1) return 'pending'
  if (stepIdx < currentIdx) return 'completed'
  if (stepIdx === currentIdx) return 'current'
  return 'pending'
}

export function getTimelineItemForStep(
  order: ApiOrder,
  step: string
): ApiOrder['timeline'][number] | undefined {
  return order.timeline.find((t) => t.status === step)
}
