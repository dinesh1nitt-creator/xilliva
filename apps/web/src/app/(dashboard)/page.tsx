'use client'
import { useState } from 'react'
import { ChevronDown, Zap, ArrowRight, TrendingUp } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { KpiCard } from '@/components/ui/kpi-card'
import { StatusBadge } from '@/components/ui/status-badge'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { formatINR } from '@/lib/utils'
import { dashboardMetrics } from '@/lib/data'

const PENDING_ORDERS = [
  { id:'#4312', name:'Neha Sharma',  time:'10:30 AM', amount:1499, status:'Awaiting Pickup' },
  { id:'#4311', name:'Riya Patel',   time:'10:15 AM', amount:899,  status:'Pending'         },
  { id:'#4310', name:'Anita Singh',  time:'9:50 AM',  amount:2299, status:'Awaiting Pickup' },
  { id:'#4309', name:'Kavya Reddy',  time:'9:30 AM',  amount:1199, status:'Pending'         },
  { id:'#4308', name:'Meera Joshi',  time:'9:10 AM',  amount:1699, status:'Out for Delivery'},
]

const RECENT_MSGS = [
  { name:'Priya Sharma', channel:'INSTAGRAM', msg:'Hi! I wanted to know if you ...', time:'Now'  },
  { name:'Rahul Verma',  channel:'WHATSAPP',  msg:'Do you offer home delivery ...', time:'5m'   },
  { name:'Neha Patel',   channel:'WHATSAPP',  msg:'Do you have this dress in a...', time:'18m'  },
  { name:'Simran Kaur',  channel:'WHATSAPP',  msg:'Can I get a discount on bul...', time:'32m'  },
]

const CAMPAIGN_STATS = [
  { label:'Messages Sent', value:'12,456' },
  { label:'Open Rate',     value:'68.3%'  },
  { label:'Orders',        value:'212'    },
  { label:'Revenue',       value:'₹45,231'},
]

// Fake chart data for campaign performance
const CHART_DATA = [
  { day:'Mon', revenue:6200, orders:18 },
  { day:'Tue', revenue:7800, orders:22 },
  { day:'Wed', revenue:9100, orders:26 },
  { day:'Thu', revenue:8400, orders:21 },
  { day:'Fri', revenue:11200, orders:30 },
  { day:'Sat', revenue:12450, orders:28 },
  { day:'Sun', revenue:10800, orders:25 },
]

export default function DashboardPage() {
  const [msgTab, setMsgTab] = useState<'all'|'instagram'|'whatsapp'>('all')

  const filteredMsgs = RECENT_MSGS.filter(m =>
    msgTab === 'all' ||
    (msgTab === 'instagram' && m.channel === 'INSTAGRAM') ||
    (msgTab === 'whatsapp' && m.channel === 'WHATSAPP')
  )

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Main content */}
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
          <KpiCard label="Revenue Today"    value={dashboardMetrics.revenueToday}  delta="+18.6%" trend="up"   sparklineData={dashboardMetrics.revenueSparkline}    color="emerald" isCurrency />
          <KpiCard label="Orders"           value={dashboardMetrics.ordersToday}   delta="+12%"   trend="up"   sparklineData={dashboardMetrics.ordersSparkline}     color="indigo" />
          <KpiCard label="Messages"         value={dashboardMetrics.messagesTotal} delta="-5%"    trend="down" sparklineData={dashboardMetrics.messagesSparkline}   color="red" />
          <KpiCard label="Conversion Rate"  value={`${dashboardMetrics.conversionRate}%`} delta="+0.8%" trend="up" sparklineData={dashboardMetrics.conversionSparkline} color="emerald" />
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* AI Growth Insight */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <p className="text-[15px] font-semibold text-sq-900 mb-3">✨ AI Growth Insight</p>
            <div className="bg-sq-50 rounded-xl p-4 mb-3 flex items-center justify-center" style={{ height:120 }}>
              <svg width="140" height="80" viewBox="0 0 140 80">
                <rect x="10" y="50" width="18" height="28" rx="3" fill="#EEF2FF"/>
                <rect x="35" y="35" width="18" height="43" rx="3" fill="#C7D2FE"/>
                <rect x="60" y="20" width="18" height="58" rx="3" fill="#818CF8"/>
                <rect x="85" y="10" width="18" height="68" rx="3" fill="#4F46E5"/>
                <rect x="110" y="5" width="18" height="73" rx="3" fill="#4338CA"/>
                <polyline points="19,50 44,35 69,20 94,10 119,5" stroke="#4F46E5" strokeWidth="2" fill="none" strokeDasharray="4,2"/>
                <polygon points="119,5 130,0 125,12" fill="#4F46E5"/>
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
            <button className="w-full mt-3 bg-brand-indigo text-white rounded-lg py-2 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors flex items-center justify-center gap-2">
              ✨ Generate Content Ideas
            </button>
          </div>

          {/* Orders Awaiting Action */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold text-sq-900">Orders Awaiting Action</p>
              <a href="/orders" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">View all <ArrowRight size={12}/></a>
            </div>
            {PENDING_ORDERS.map(o => (
              <div key={o.id} className="flex items-center gap-2.5 py-2.5 border-b last:border-0">
                <AvatarInitials name={o.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-sq-900">{o.id}</p>
                  <p className="text-[12px] text-sq-500 truncate">{o.name}</p>
                </div>
                <span className="text-[12px] text-sq-500 shrink-0">{o.time}</span>
                <span className="text-[13px] font-semibold text-sq-900 shrink-0">{formatINR(o.amount)}</span>
                <StatusBadge status={o.status} />
              </div>
            ))}
            <a href="/orders" className="block text-center text-[13px] text-brand-indigo mt-3 hover:underline">
              View all orders →
            </a>
          </div>
        </div>

        {/* Row 3 */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* Campaign Performance */}
          <div className="bg-white border border-sq-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold text-sq-900">Campaign Performance</p>
              <a href="/campaigns" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">View all <ArrowRight size={12}/></a>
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
              {CAMPAIGN_STATS.map(s => (
                <div key={s.label} className="text-center">
                  <p className="text-[15px] font-bold text-sq-900">{s.value}</p>
                  <p className="text-[11px] text-sq-500">{s.label}</p>
                </div>
              ))}
            </div>
            {/* Mini chart */}
            <div className="mt-3 h-[80px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={CHART_DATA}>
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
              <a href="/inbox" className="text-[13px] text-brand-indigo hover:underline flex items-center gap-1">View all <ArrowRight size={12}/></a>
            </div>
            {/* Tabs */}
            <div className="flex gap-4 border-b border-sq-200 mb-3">
              {(['all','instagram','whatsapp'] as const).map(tab => (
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
      </div>

      {/* Right panel */}
      <aside className="w-[260px] shrink-0 border-l border-sq-200 bg-white overflow-auto p-4">
        {/* AI Assistant */}
        <div>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold text-sq-900">✨ AI Assistant</p>
          </div>
          <p className="text-[12px] text-sq-500 mt-1">Here are a few things you can do today</p>
          <div className="mt-2 space-y-0">
            {[
              { icon:'💬', text:'Respond to 13 unread messages' },
              { icon:'📦', text:'You have 5 orders to fulfill' },
              { icon:'⚠️', text:'Inventory for 2 products is low' },
              { icon:'✏️', text:'Create a new post for today' },
            ].map((a, i) => (
              <div key={i} className="flex items-start gap-2 py-2 border-b last:border-0">
                <span className="text-[14px] shrink-0">{a.icon}</span>
                <span className="text-[13px] text-sq-700">{a.text}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <input
              type="text"
              placeholder="Ask anything..."
              className="flex-1 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 focus:outline-none focus:border-brand-indigo"
            />
            <button className="bg-brand-indigo rounded-lg p-2 hover:bg-brand-indigo-hover transition-colors">
              <ArrowRight size={14} className="text-white" />
            </button>
          </div>
        </div>

        <div className="border-t border-sq-200 mt-4 pt-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] font-semibold text-sq-900">Top Selling Products</p>
            <span className="text-[12px] text-sq-500">This Month ▾</span>
          </div>
          {dashboardMetrics.topProducts.map((p, i) => (
            <div key={i} className="flex items-center gap-2.5 py-2 border-b last:border-0">
              <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-sq-900 truncate">{p.name}</p>
                <p className="text-[12px] text-sq-500">{p.orders} orders</p>
              </div>
              <span className="text-[13px] font-semibold text-sq-900 shrink-0">{formatINR(p.revenue)}</span>
            </div>
          ))}
          <a href="/products" className="block text-[12px] text-brand-indigo mt-2 hover:underline">View all products →</a>
        </div>

        {/* Business Health Score */}
        <div className="border-t border-sq-200 mt-4 pt-4">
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
              <p className="text-[12px] text-sq-500 mt-1">Your score is higher than 85% of businesses like yours.</p>
            </div>
          </div>
          <a href="/analytics" className="block text-[12px] text-brand-indigo mt-2 hover:underline">View detailed report →</a>
        </div>
      </aside>
    </div>
  )
}
