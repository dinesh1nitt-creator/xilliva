'use client'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { LineChart, Line, ResponsiveContainer } from 'recharts'
import { formatINR } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: string | number
  delta: string
  trend: 'up' | 'down'
  sparklineData: number[]
  color: 'emerald' | 'indigo' | 'red'
  isCurrency?: boolean
}

const LINE_COLORS = {
  emerald: '#10B981',
  indigo:  '#4F46E5',
  red:     '#EF4444',
}

export function KpiCard({ label, value, delta, trend, sparklineData, color, isCurrency }: KpiCardProps) {
  const lineColor = LINE_COLORS[color]
  const isUp = trend === 'up'

  const displayValue = isCurrency && typeof value === 'number'
    ? formatINR(value)
    : value

  return (
    <div className="bg-white border border-sq-200 rounded-xl p-4 flex flex-col gap-1">
      <span className="text-[13px] text-sq-500">{label}</span>
      <span className="text-[28px] font-bold text-sq-900 leading-tight">{displayValue}</span>
      <div className="flex items-center gap-1">
        {isUp
          ? <TrendingUp size={13} className="text-sq-emerald shrink-0" />
          : <TrendingDown size={13} className="text-sq-red shrink-0" />
        }
        <span className={`text-[13px] font-medium ${isUp ? 'text-sq-emerald-dark' : 'text-sq-red-dark'}`}>
          {delta}
        </span>
        <span className="text-[12px] text-sq-500 ml-1">vs yesterday</span>
      </div>
      <div className="h-[60px] mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sparklineData.map((v, i) => ({ i, v }))}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={lineColor}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
