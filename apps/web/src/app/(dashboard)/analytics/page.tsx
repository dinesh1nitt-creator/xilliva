'use client'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { formatINR } from '@/lib/utils'

const REVENUE_DATA = [
  { day:'01 Oct', revenue:28400, orders:84  },
  { day:'02 Oct', revenue:32100, orders:96  },
  { day:'03 Oct', revenue:29800, orders:89  },
  { day:'04 Oct', revenue:38200, orders:115 },
  { day:'05 Oct', revenue:41500, orders:124 },
  { day:'06 Oct', revenue:35600, orders:107 },
  { day:'07 Oct', revenue:44200, orders:133 },
  { day:'08 Oct', revenue:39800, orders:119 },
  { day:'09 Oct', revenue:48100, orders:144 },
  { day:'10 Oct', revenue:52300, orders:157 },
  { day:'11 Oct', revenue:47600, orders:143 },
  { day:'12 Oct', revenue:56800, orders:170 },
]

const TOP_PRODUCTS = [
  { name:'Floral Maxi Dress',    revenue:145200, orders:132, percent:85 },
  { name:'Handmade Necklace',    revenue:98900,  orders:98,  percent:65 },
  { name:'Chocolate Cake',       revenue:43500,  orders:87,  percent:45 },
  { name:'Skincare Combo',       revenue:38000,  orders:76,  percent:40 },
  { name:'Printed Kurti',        revenue:32500,  orders:65,  percent:34 },
]

const CHANNEL_DATA = [
  { channel:'Instagram', revenue:162500, percent:57 },
  { channel:'WhatsApp',  revenue:98400,  percent:35 },
  { channel:'Direct',    revenue:23600,  percent:8  },
]

const FUNNEL = [
  { label:'Visitors',    value:12456 },
  { label:'Clicked Link',value:4821  },
  { label:'Add to Cart', value:1842  },
  { label:'Purchased',   value:524   },
]

export default function AnalyticsPage() {
  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[24px] font-bold text-sq-900">Analytics</h1>
          <p className="text-[13px] text-sq-500">Track performance across all channels</p>
        </div>
        <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
          Last 30 Days ▾
        </button>
      </div>

      {/* 6-col KPI row */}
      <div className="grid grid-cols-6 gap-3 mb-5">
        {[
          { label:'Revenue',       value:'₹2,84,500', delta:'+18.6%' },
          { label:'Orders',        value:'1,247',      delta:'+12%'   },
          { label:'Messages',      value:'4,821',      delta:'-5%'    },
          { label:'Conv Rate',     value:'4.2%',       delta:'+0.8%'  },
          { label:'Avg Order',     value:'₹2,282',     delta:'+5.3%'  },
          { label:'Automation %',  value:'68%',        delta:'+8%'    },
        ].map(k => (
          <div key={k.label} className="bg-white border border-sq-200 rounded-xl p-3">
            <p className="text-[11px] text-sq-500">{k.label}</p>
            <p className="text-[18px] font-bold text-sq-900 mt-1">{k.value}</p>
            <p className="text-[11px] text-sq-emerald-dark font-medium mt-0.5">{k.delta}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-5 gap-4 mb-4">
        {/* Revenue area chart */}
        <div className="col-span-3 bg-white border border-sq-200 rounded-xl p-4">
          <p className="text-[14px] font-semibold text-sq-900 mb-4">Revenue Over Time</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={REVENUE_DATA}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="day" tick={{ fontSize:10 }} />
              <YAxis tick={{ fontSize:10 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatINR(v)} />
              <Area type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={2} fill="url(#revenueGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Conversion funnel */}
        <div className="col-span-2 bg-white border border-sq-200 rounded-xl p-4">
          <p className="text-[14px] font-semibold text-sq-900 mb-4">Conversion Funnel</p>
          <div className="space-y-3">
            {FUNNEL.map((step, i) => (
              <div key={i}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="text-sq-700">{step.label}</span>
                  <span className="font-semibold text-sq-900">{step.value.toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full bg-sq-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-brand-indigo"
                    style={{ width: `${(step.value / FUNNEL[0].value) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-sq-500 mt-4">
            Overall conversion: <span className="font-semibold text-sq-900">4.2%</span>
          </p>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Top products */}
        <div className="bg-white border border-sq-200 rounded-xl p-4">
          <p className="text-[14px] font-semibold text-sq-900 mb-3">Top Products</p>
          <table className="w-full text-[13px]">
            <thead className="border-b border-sq-200">
              <tr>{['Product','Orders','Revenue','Share'].map(h => (
                <th key={h} className="text-left py-2 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {TOP_PRODUCTS.map((p, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-sq-50">
                  <td className="py-2.5 font-medium text-sq-900">{p.name}</td>
                  <td className="py-2.5 text-sq-600">{p.orders}</td>
                  <td className="py-2.5 font-semibold text-sq-900">{formatINR(p.revenue)}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-16 bg-sq-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full bg-brand-indigo" style={{ width: `${p.percent}%` }} />
                      </div>
                      <span className="text-[11px] text-sq-500">{p.percent}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Sales by channel */}
        <div className="bg-white border border-sq-200 rounded-xl p-4">
          <p className="text-[14px] font-semibold text-sq-900 mb-4">Sales by Channel</p>
          <div className="space-y-4">
            {CHANNEL_DATA.map((c, i) => (
              <div key={i}>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="font-medium text-sq-900">{c.channel}</span>
                  <span className="font-semibold text-sq-900">{formatINR(c.revenue)}</span>
                </div>
                <div className="w-full bg-sq-100 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full ${i === 0 ? 'bg-sq-instagram' : i === 1 ? 'bg-sq-whatsapp' : 'bg-sq-amber'}`}
                    style={{ width: `${c.percent}%` }}
                  />
                </div>
                <p className="text-[11px] text-sq-500 mt-0.5">{c.percent}% of total revenue</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-[120px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CHANNEL_DATA}>
                <XAxis dataKey="channel" tick={{ fontSize:10 }} />
                <YAxis tick={{ fontSize:10 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#4F46E5" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
