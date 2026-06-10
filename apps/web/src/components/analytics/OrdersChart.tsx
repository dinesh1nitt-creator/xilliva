'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts'
import { SkeletonChart } from '@/components/shared/SkeletonLoader'
import { EmptyState } from '@/components/shared/EmptyState'
import type { ChartDataPoint } from '@/lib/types'

interface OrdersChartProps {
  data: ChartDataPoint[]
  isLoading?: boolean
}

export function OrdersChart({ data, isLoading }: OrdersChartProps) {
  if (isLoading) return <SkeletonChart />

  if (data.length === 0) {
    return (
      <div className="bg-white border border-sq-200 rounded-xl p-5">
        <EmptyState icon="🛍️" title="No orders data yet" description="Orders chart will appear once customers start buying." />
      </div>
    )
  }

  return (
    <div className="bg-white border border-sq-200 rounded-xl p-5">
      <p className="text-[14px] font-semibold text-sq-900 mb-4">Orders — Last 30 Days</p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#94A3B8' }}
            interval={Math.floor(data.length / 6)}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#94A3B8' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 12 }}
            formatter={(value: any): [string, string] => [String(value), 'Orders']}
            labelStyle={{ color: '#0F172A', fontWeight: 600 }}
          />
          <Bar
            dataKey="orders"
            fill="#10B981"
            radius={[4, 4, 0, 0]}
            isAnimationActive
            animationDuration={700}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
