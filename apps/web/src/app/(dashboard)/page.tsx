'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronDown, Zap, ArrowRight, TrendingUp, Send, Sparkles } from 'lucide-react'
import {
  LineChart, Line, ResponsiveContainer,
} from 'recharts'
import { KpiCard } from '@/components/ui/kpi-card'
import { StatusBadge } from '@/components/ui/status-badge'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { RevenueChart } from '@/components/analytics/RevenueChart'
import { OrdersChart } from '@/components/analytics/OrdersChart'
import { TopProductsCard } from '@/components/analytics/TopProducts'
import { TopCustomersCard } from '@/components/analytics/TopCustomers'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { useOrders } from '@/hooks/useOrders'
import { calculateMetrics, generateChartData } from '@/lib/analytics'
import { MOCK_CHART_DATA, MOCK_TOP_PRODUCTS, MOCK_TOP_CUSTOMERS, MOCK_AI_RESPONSES } from '@/lib/mockData'
import { formatINR } from '@/lib/utils'
import { formatPrice } from '@/lib/formatters'
import { getApiStatusLabel } from '@/lib/orderHelpers'
import { dashboardMetrics } from '@/lib/data'

const RECENT_MSGS = [
  { name: 'Priya Sharma', channel: 'INSTAGRAM', msg: 'Hi! I wanted to know if you ...', time: 'Now'  },
  { name: 'Rahul Verma',  channel: 'WHATSAPP',  msg: 'Do you offer home delivery ...', time: '5m'   },
  { name: 'Neha Patel',   channel: 'WHATSAPP',  msg: 'Do you have this dress in a...', time: '18m'  },
  { name: 'Simran Kaur',  channel: 'WHATSAPP',  msg: 'Can I get a discount on bul...', time: '32m'  },
]

const CAMPAIGN_STATS = [
  { label: 'Messages Sent', value: '12,456' },
  { label: 'Open Rate',     value: '68.3%'  },
  { label: 'Orders',        value: '212'    },
  { label: 'Revenue',       value: '₹45,231'},
]

const MINI_CHART = [
  { day: 'Mon', revenue: 6200, orders: 18 },
  { day: 'Tue', revenue: 7800, orders: 22 },
  { day: 'Wed', revenue: 9100, orders: 26 },
  { day: 'Thu', revenue: 8400, orders: 21 },
  { day: 'Fri', revenue: 11200, orders: 30 },
  { day: 'Sat', revenue: 12450, orders: 28 },
  { day: 'Sun', revenue: 10800, orders: 25 },
]

function pickAiResponse(q: string): string {
  const lower = q.toLowerCase()
  if (lower.includes('sales') || lower.includes('increase') || lower.includes('revenue')) return MOCK_AI_RESPONSES.sales
  if (lower.includes('best') || lower.includes('top') || lower.includes('popular')) return MOCK_AI_RESPONSES.best
  if (lower.includes('stock') || lower.includes('inventory')) return MOCK_AI_RESPONSES.inventory
  if (lower.includes('instagram') || lower.includes('whatsapp') || lower.includes('channel')) return MOCK_AI_RESPONSES.channel
  if (lower.includes('order') || lower.includes('pending')) return MOCK_AI_RESPONSES.orders
  return MOCK_AI_RESPONSES.default
}

export default function DashboardPage() {
  const [msgTab, setMsgTab] = useState<'all' | 'instagram' | 'whatsapp'>('all')
  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([])
  const [aiThinking, setAiThinking] = useState(false)
  const aiEndRef = useRef<HTMLDivElement>(null)

  const { orders, isLoading, fetchOrders } = useOrders()

  useEffect(() => {
    // Fetch recent pending orders for the awaiting-action widget
    fetchOrders(1, '', 'created')
  }, [])

  useEffect(() => {
    aiEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [aiMessages, aiThinking])

  const sendAiMessage = () => {
    const text = aiInput.trim()
    if (!text || aiThinking) return
    setAiInput('')
    setAiMessages((prev) => [...prev, { role: 'user', text }])
    setAiThinking(true)
    setTimeout(() => {
      setAiMessages((prev) => [...prev, { role: 'ai', text: pickAiResponse(text) }])
      setAiThinking(false)
    }, 600)
  }

  // Calculate metrics from real orders or fall back to mock
  const metrics = orders?.length > 0 ? calculateMetrics(orders) : null
  const chartData = orders?.length > 0 ? generateChartData(orders) : MOCK_CHART_DATA
  const topProducts = metrics?.topProducts?.length ? metrics.topProducts : MOCK_TOP_PRODUCTS
  const topCustomers = metrics?.topCustomers?.length ? metrics.topCustomers : MOCK_TOP_CUSTOMERS

  // Pending orders for the awaiting action widget
  const pendingOrders = orders?.slice(0, 5) ?? []

  const filteredMsgs = RECENT_MSGS.filter((m) =>
    msgTab === 'all' ||
    (msgTab === 'instagram' && m.channel === 'INSTAGRAM') ||
    (msgTab === 'whatsapp' && m.channel === 'WHATSAPP')
  )

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Main content ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto p-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[24px] font-bold text-sq-900">Good morning, Sarah! 👋</h1>
            <p className="text-[14px] text-sq-500 mt-1">Here&apos;s what&apos;s happening with your business today.</p>
          </div>
          <button className="flex items-center gap-2 bg-brand-indigo text-white rounded-lg px-4 py-2 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors">
            <Zap size={14} />
            Quick Actions
            <ChevronDown size={13} />
          </button>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <KpiCard
            label="Revenue Today"
            value={metrics ? formatPrice(metrics.revenue.total) : dashboardMetrics.revenueToday}
            delta={metrics ? `${metrics.revenue.delta > 0 ? '+' : ''}${metrics.revenue.delta}%` : '+18.6%'}
            trend={metrics ? (metrics.revenue.delta >= 0 ? 'up' : 'down') : 'up'}
            sparklineData={dashboardMetrics.revenueSparkline}
            color="emerald"
            isCurrency={!metrics}
          />
          <KpiCard
            label="Orders"
            value={metrics ? metrics.orders.total : dashboardMetrics.ordersToday}
            delta={metrics ? `${metrics.orders.delta > 0 ? '+' : ''}${metrics.orders.delta}%` : '+12%'}
            trend={metrics ? (metrics.orders.delta >= 0 ? 'up' : 'down') : 'up'}
            sparklineData={dashboardMetrics.ordersSparkline}
            color="indigo"
          />
          <KpiCard label="Messages" value={dashboardMetrics.messagesTotal} delta="-5%" trend="down" sparklineData={dashboardMetrics.messagesSparkline} color="red" />
          <KpiCard label="Conversion Rate" value={`${dashboardMetrics.conversionRate}%`} delta="+0.8%" trend="up" sparklineData={dashboardMetrics.conversionSparkline} color="emerald" />
        </div>

        {/* Row 2: AI insight + Pending Orders */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* AI Growth Insight */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <p className="text-[15px] font-semibold text-sq-900 mb-3">✨ AI Growth Insight</p>
            <div className="bg-sq-50 rounded-xl p-4 mb-3 flex items-center justify-center" style={{ height: 120 }}>
              <svg width="140" height="80" viewBox="0 0 140 80">
                <rect x="10" y="50" width="18" height="28" rx="3" fill="#EEF2FF" />
                <rect x="35" y="35" width="18" height="43" rx="3" fill="#C7D2FE" />
                <rect x="60" y="20" width="18" height="58" rx="3" fill="#818CF8" />
                <rect x="85" y="10" width="18" height="68" rx="3" fill="#4F46E5" />
                <rect x="110" y="5"  width="18" height="73" rx="3" fill="#4338CA" />
                <polyline points="19,50 44,35 69,20 94,10 119,5" stroke="#4F46E5" strokeWidth="2" fill="none" strokeDasharray="4,2" />
                <polygon points="119,5 130,0 125,12" fill="#4F46E5" />
              </svg>
            </div>
            <p className="text-[13px] text-sq-700 leading-relaxed">
              Your latest reel generated{' '}
              <span className="font-bold text-brand-indigo">38% more orders</span>
              {' '}than your average post.
            </p>
            <span className="inline-block bg-brand-indigo-light text-brand-indigo text-[11px] rounded px-2 py-0.5 mt-2 font-medium">
              AI Recommendation
            </span>
            <p className="text-[13px] text-sq-600 mt-1">
              Create 3 similar reels this week to maintain this momentum.
            </p>
            <button className="w-full mt-3 bg-brand-indigo text-white rounded-lg py-2 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors">
              ✨ Generate Content Ideas
            </button>
          </div>

          {/* Orders Awaiting Action */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold text-sq-900">Orders Awaiting Action</p>
              <a href="/orders" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">
                View all <ArrowRight size={12} />
              </a>
            </div>

            {isLoading && pendingOrders.length === 0 ? (
              <div className="space-y-2.5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-11 bg-sq-50 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : pendingOrders.length > 0 ? (
              pendingOrders.map((o) => (
                <div key={o.id} className="flex items-center gap-2.5 py-2.5 border-b last:border-0">
                  <AvatarInitials name={o.snapshot.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-sq-900 font-mono">{o.orderNumber}</p>
                    <p className="text-[12px] text-sq-500 truncate">{o.snapshot.name}</p>
                  </div>
                  <span className="text-[13px] font-semibold text-sq-900 shrink-0">{formatPrice(o.total)}</span>
                  <StatusBadge status={getApiStatusLabel(o.status)} />
                </div>
              ))
            ) : (
              // Fallback to static mock if no real orders yet
              [
                { id: '#4312', name: 'Neha Sharma',  amount: 1499, status: 'Awaiting Pickup' },
                { id: '#4311', name: 'Riya Patel',   amount:  899, status: 'Pending' },
                { id: '#4310', name: 'Anita Singh',  amount: 2299, status: 'Awaiting Pickup' },
                { id: '#4309', name: 'Kavya Reddy',  amount: 1199, status: 'Pending' },
              ].map((o) => (
                <div key={o.id} className="flex items-center gap-2.5 py-2.5 border-b last:border-0">
                  <AvatarInitials name={o.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-sq-900">{o.id}</p>
                    <p className="text-[12px] text-sq-500 truncate">{o.name}</p>
                  </div>
                  <span className="text-[13px] font-semibold text-sq-900 shrink-0">{formatINR(o.amount)}</span>
                  <StatusBadge status={o.status} />
                </div>
              ))
            )}
            <a href="/orders" className="block text-center text-[13px] text-brand-indigo mt-3 hover:underline">
              View all orders →
            </a>
          </div>
        </div>

        {/* Row 3: Campaign Performance + Recent Messages */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* Campaign Performance */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold text-sq-900">Campaign Performance</p>
              <a href="/campaigns" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">
                View all <ArrowRight size={12} />
              </a>
            </div>
            <div className="flex items-start gap-3 mb-3">
              <div className="w-16 h-12 bg-sq-red rounded-lg flex items-center justify-center shrink-0">
                <span className="text-white text-[9px] font-bold text-center leading-tight">Festival Sale</span>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-sq-900">Festival Offer Campaign</p>
                <p className="text-[12px] text-sq-500">Started on 10 Oct 2024</p>
                <StatusBadge status="Active" className="mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {CAMPAIGN_STATS.map((s) => (
                <div key={s.label} className="text-center">
                  <p className="text-[15px] font-bold text-sq-900">{s.value}</p>
                  <p className="text-[11px] text-sq-500">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 h-[80px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={MINI_CHART}>
                  <Line type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="orders"  stroke="#10B981" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Messages */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold text-sq-900">Recent Messages</p>
              <a href="/inbox" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">
                View all <ArrowRight size={12} />
              </a>
            </div>
            <div className="flex gap-4 border-b border-sq-200 mb-3">
              {(['all', 'instagram', 'whatsapp'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setMsgTab(tab)}
                  className={`text-[13px] pb-2 flex items-center gap-1.5 capitalize transition-colors ${
                    msgTab === tab
                      ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium'
                      : 'text-sq-500 hover:text-sq-700'
                  }`}
                >
                  {tab !== 'all' && <ChannelIcon channel={tab.toUpperCase()} size={13} />}
                  {tab}
                </button>
              ))}
            </div>
            {filteredMsgs.map((m, i) => (
              <div key={i} className="flex items-center gap-2.5 py-2 border-b last:border-0">
                <div className="relative shrink-0">
                  <AvatarInitials name={m.name} size="sm" />
                  <div className="absolute bottom-0 right-0">
                    <ChannelIcon channel={m.channel} size={8} />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-sq-900">{m.name}</p>
                  <p className="text-[12px] text-sq-500 truncate">{m.msg}</p>
                </div>
                <span className="text-[11px] text-sq-500 shrink-0">{m.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Row 4 (NEW): 30-day Charts */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <ErrorBoundary label="Revenue chart">
            <RevenueChart data={chartData} isLoading={isLoading && orders.length === 0} />
          </ErrorBoundary>
          <ErrorBoundary label="Orders chart">
            <OrdersChart data={chartData} isLoading={isLoading && orders.length === 0} />
          </ErrorBoundary>
        </div>

        {/* Row 5 (NEW): Top Products + Top Customers */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <ErrorBoundary label="Top products">
            <TopProductsCard products={topProducts} isLoading={isLoading && orders.length === 0} />
          </ErrorBoundary>
          <ErrorBoundary label="Top customers">
            <TopCustomersCard customers={topCustomers} isLoading={isLoading && orders.length === 0} />
          </ErrorBoundary>
        </div>
      </div>

      {/* ── Right sidebar ─────────────────────────────────────────────── */}
      <aside className="w-[260px] shrink-0 border-l border-sq-200 bg-white overflow-auto flex flex-col">
        {/* AI Assistant (interactive) */}
        <div className="p-4 border-b border-sq-200">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold text-sq-900 flex items-center gap-1.5">
              <Sparkles size={14} className="text-brand-indigo" />
              AI Assistant
            </p>
          </div>
          <p className="text-[12px] text-sq-500 mt-1 mb-2">Here are a few things you can do today</p>

          {/* Chat history or task list */}
          {aiMessages.length === 0 ? (
            <div className="space-y-0">
              {[
                { icon: '💬', text: 'Respond to 13 unread messages', href: '/inbox' },
                { icon: '📦', text: 'You have 5 orders to fulfill', href: '/orders' },
                { icon: '⚠️', text: 'Inventory for 2 products is low', href: '/products' },
                { icon: '✏️', text: 'Create a new post for today', href: '/campaigns' },
              ].map((a, i) => (
                <a
                  key={i}
                  href={a.href}
                  className="flex items-start gap-2 py-2 border-b last:border-0 hover:bg-sq-50 -mx-1 px-1 rounded transition-colors"
                >
                  <span className="text-[14px] shrink-0">{a.icon}</span>
                  <span className="text-[13px] text-sq-700">{a.text}</span>
                </a>
              ))}
            </div>
          ) : (
            <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1">
              {aiMessages.map((m, i) => (
                <div
                  key={i}
                  className={`text-[12px] px-2.5 py-2 rounded-lg ${
                    m.role === 'user'
                      ? 'bg-brand-indigo text-white ml-4'
                      : 'bg-sq-50 text-sq-800 mr-4'
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {aiThinking && (
                <div className="text-[12px] px-2.5 py-2 bg-sq-50 text-sq-400 rounded-lg mr-4">
                  Thinking…
                </div>
              )}
              <div ref={aiEndRef} />
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendAiMessage()}
              placeholder="Ask anything..."
              className="flex-1 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 focus:outline-none focus:border-brand-indigo"
            />
            <button
              onClick={sendAiMessage}
              disabled={!aiInput.trim() || aiThinking}
              className="bg-brand-indigo rounded-lg p-2 hover:bg-brand-indigo-hover transition-colors disabled:opacity-50"
            >
              <Send size={13} className="text-white" />
            </button>
          </div>

          {aiMessages.length > 0 && (
            <button
              onClick={() => setAiMessages([])}
              className="text-[11px] text-sq-400 hover:text-sq-600 mt-2 w-full text-center"
            >
              Clear chat
            </button>
          )}
        </div>

        {/* Top Selling Products */}
        <div className="p-4 border-b border-sq-200">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] font-semibold text-sq-900">Top Selling Products</p>
            <span className="text-[12px] text-sq-500">This Month</span>
          </div>
          {topProducts.slice(0, 4).map((p, i) => (
            <div key={p.id} className="flex items-center gap-2.5 py-2 border-b last:border-0">
              <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0 flex items-center justify-center text-[10px] text-sq-400">
                #{i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-sq-900 truncate">{p.name}</p>
                <p className="text-[12px] text-sq-500">{p.units} units</p>
              </div>
              <span className="text-[13px] font-semibold text-sq-900 shrink-0">
                {formatPrice(p.revenue)}
              </span>
            </div>
          ))}
          <a href="/products" className="block text-[12px] text-brand-indigo mt-2 hover:underline">
            View all products →
          </a>
        </div>

        {/* Business Health Score */}
        <div className="p-4">
          <p className="text-[13px] font-semibold text-sq-900">Business Health Score</p>
          <div className="flex items-center gap-4 mt-3">
            <svg width="80" height="80" viewBox="0 0 80 80" className="shrink-0">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#E2E8F0" strokeWidth="8" />
              <circle
                cx="40" cy="40" r="34"
                fill="none"
                stroke="#4F46E5"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 34 * 0.85} ${2 * Math.PI * 34}`}
                transform="rotate(-90 40 40)"
              />
              <text x="40" y="38" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#0F172A">85</text>
              <text x="40" y="51" textAnchor="middle" fontSize="10" fill="#64748B">/100</text>
            </svg>
            <div>
              <p className="text-[14px] font-semibold text-sq-900">Excellent! 🎉</p>
              <p className="text-[12px] text-sq-500 mt-1">
                Higher than 85% of businesses like yours.
              </p>
            </div>
          </div>
          <a href="/analytics" className="block text-[12px] text-brand-indigo mt-2 hover:underline">
            View detailed report →
          </a>
        </div>
      </aside>
    </div>
  )
}
