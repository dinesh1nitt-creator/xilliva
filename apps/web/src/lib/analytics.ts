import type { ApiOrder, TopProduct, TopCustomer, ChartDataPoint, AnalyticsMetrics } from '@/lib/types'

export function calculateMetrics(orders: ApiOrder[]): AnalyticsMetrics {
  const cutoff30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const cutoff60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
  const now = new Date()

  const current = orders.filter((o) => new Date(o.createdAt) >= cutoff30)
  const previous = orders.filter((o) => {
    const d = new Date(o.createdAt)
    return d >= cutoff60 && d < cutoff30
  })

  const totalRevenue = current.reduce((s, o) => s + o.total, 0)
  const prevRevenue = previous.reduce((s, o) => s + o.total, 0)
  const revenueDelta = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0

  const orderCount = current.length
  const prevOrderCount = previous.length
  const orderDelta = prevOrderCount > 0 ? ((orderCount - prevOrderCount) / prevOrderCount) * 100 : 0

  // Top products
  const productMap = new Map<string, { name: string; units: number; revenue: number }>()
  current.forEach((order) => {
    order.items.forEach((item) => {
      const existing = productMap.get(item.productId) ?? { name: item.productName, units: 0, revenue: 0 }
      existing.units += item.quantity
      existing.revenue += item.price * item.quantity
      productMap.set(item.productId, existing)
    })
  })
  const topProducts: TopProduct[] = Array.from(productMap.entries())
    .map(([id, d]) => ({ id, ...d }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 5)

  // Top customers
  const customerMap = new Map<string, { name: string; phone: string; totalRevenue: number; orderCount: number }>()
  current.forEach((order) => {
    const key = order.snapshot.phone
    const existing = customerMap.get(key) ?? {
      name: order.snapshot.name,
      phone: order.snapshot.phone,
      totalRevenue: 0,
      orderCount: 0,
    }
    existing.totalRevenue += order.total
    existing.orderCount += 1
    customerMap.set(key, existing)
  })
  const topCustomers: TopCustomer[] = Array.from(customerMap.entries())
    .map(([id, d]) => ({ id, ...d }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 5)

  return {
    revenue: { total: totalRevenue, delta: Math.round(revenueDelta * 10) / 10 },
    orders: { total: orderCount, delta: Math.round(orderDelta * 10) / 10 },
    topProducts,
    topCustomers,
  }
}

export function generateChartData(orders: ApiOrder[], days = 30): ChartDataPoint[] {
  const result: ChartDataPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const label = date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
    const dayOrders = orders.filter((o) => {
      const d = new Date(o.createdAt)
      return d.toDateString() === date.toDateString()
    })
    result.push({
      date: label,
      revenue: Math.round(dayOrders.reduce((s, o) => s + o.total, 0) / 100),
      orders: dayOrders.length,
    })
  }
  return result
}
