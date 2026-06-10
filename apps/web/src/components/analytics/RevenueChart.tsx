'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts'
import { SkeletonChart } from '@/components/shared/SkeletonLoader'
import { EmptyState } from '@/components/shared/EmptyState'
import type { ChartDataPoint } from '@/lib/types'

interface RevenueChartProps {
  data: ChartDataPoint[]
  isLoading?: boolean
}

export function RevenueChart({ data, isLoading }: RevenueChartProps) {
  if (isLoading) return <SkeletonChart />

  if (data.length === 0) {
    return (
      <div className="bg-white border border-sq-200 rounded-xl p-5">
        <EmptyState icon="📈" title="No revenue data yet" description="Revenue chart will appear once orders come in." />
      </div>
    )
  }

  return (
    <div className="bg-white border border-sq-200 rounded-xl p-5">
      <p className="text-[14px] font-semibold text-sq-900 mb-4">Revenue — Last 30 Days</p>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#4F46E5" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
            </linearGradient>
          </defs>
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
            tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 12 }}
            formatter={(value: any): [string, string] => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
            labelStyle={{ color: '#0F172A', fontWeight: 600 }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#4F46E5"
            strokeWidth={2}
            fill="url(#rev-grad)"
            dot={false}
            activeDot={{ r: 4, fill: '#4F46E5' }}
            isAnimationActive
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
