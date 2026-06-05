'use client'
import { useState } from 'react'
import { Search, Download, Upload, MoreHorizontal, Printer } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { orders } from '@/lib/data'
import { formatINR } from '@/lib/utils'

const STATUS_TABS = ['All Orders','Pending','Awaiting Pickup','In Transit','Delivered','Cancelled','Refused']
const TAB_COUNTS = [324, 28, 18, 45, 198, 35, 5]

const TIMELINE = [
  { label:'Delivered',         desc:'Order has been delivered.',        time:'10 Oct 2024, 02:35 PM', done:true },
  { label:'Out for Delivery',  desc:'Rider on the way to your address.', time:'10 Oct 2024, 11:18 AM', done:true },
  { label:'Picked Up',         desc:'Order picked up from store.',       time:'10 Oct 2024, 10:45 AM', done:true },
  { label:'Awaiting Pickup',   desc:'Order is ready for pickup.',        time:'10 Oct 2024, 10:20 AM', done:true },
  { label:'Order Placed',      desc:'Order placed successfully.',        time:'10 Oct 2024, 10:15 AM', done:true },
]

export default function OrdersPage() {
  const [selected, setSelected] = useState<string|null>(null)
  const [activeTab, setActiveTab] = useState('All Orders')

  const order = orders.find(o => o.id === selected)

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* List */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-0">
          <h1 className="text-[24px] font-bold text-sq-900">Orders</h1>
          <p className="text-[13px] text-sq-500">Track, manage and fulfill all customer orders</p>
          <div className="flex items-center gap-2 mt-3">
            <div className="flex-1" />
            <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
              <Download size={13}/> Export
            </button>
            <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
              <Upload size={13}/> Import
            </button>
            <button className="bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover">
              + Create Order
            </button>
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex gap-6 px-6 border-b border-sq-200 mt-3">
          {STATUS_TABS.map((t, i) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`text-[13px] pb-2.5 flex items-center gap-1 whitespace-nowrap transition-colors ${
                activeTab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'
              }`}>
              {t} <span className="text-[11px] text-sq-400">[{TAB_COUNTS[i]}]</span>
            </button>
          ))}
        </div>

        {/* Filter row */}
        <div className="flex items-center gap-3 px-6 py-2.5 bg-sq-50 border-b border-sq-200">
          <div className="relative" style={{width:280}}>
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input placeholder="Search orders..." className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg bg-white focus:outline-none focus:border-brand-indigo" />
          </div>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Last 30 Days</button>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Filters</button>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Columns</button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200 sticky top-0">
              <tr>
                {['','Order ID','Customer','Amount','Payment','Status','Channel','Date',''].map((h,i) => (
                  <th key={i} className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id} onClick={() => setSelected(selected === o.id ? null : o.id)}
                  className={`border-b border-sq-200 cursor-pointer transition-colors h-[52px] ${
                    selected === o.id ? 'bg-brand-indigo-light border-l-2 border-l-brand-indigo' : 'hover:bg-sq-50'
                  }`}>
                  <td className="px-4"><input type="checkbox" onClick={e => e.stopPropagation()} className="accent-brand-indigo" /></td>
                  <td className="px-4">
                    <span className="font-mono text-[12px] text-brand-indigo">#{o.orderNumber}</span>
                  </td>
                  <td className="px-4">
                    <div className="flex items-center gap-2">
                      <AvatarInitials name={o.customer.name} size="sm" />
                      <div>
                        <p className="font-medium text-sq-900">{o.customer.name}</p>
                        <p className="text-[11px] text-sq-500">{o.customer.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 font-semibold text-sq-900">{formatINR(o.amount)}</td>
                  <td className="px-4">
                    <StatusBadge status={o.paymentStatus} />
                    <p className="text-[11px] text-sq-500 mt-0.5">{o.paymentMethod}</p>
                  </td>
                  <td className="px-4"><StatusBadge status={o.status} /></td>
                  <td className="px-4"><ChannelIcon channel={o.channel} size={16} /></td>
                  <td className="px-4 text-[12px] text-sq-500 whitespace-nowrap">{o.createdAt.slice(0,10)}</td>
                  <td className="px-4"><button className="text-sq-400 hover:text-sq-700" onClick={e => e.stopPropagation()}><MoreHorizontal size={16}/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="border-t border-sq-200 px-6 py-3 flex items-center justify-between bg-white">
          <span className="text-[13px] text-sq-500">Showing 1 to 10 of 324 orders</span>
          <div className="flex items-center gap-1">
            {['←','1','2','3','...','→'].map((p,i) => (
              <button key={i} className={`w-7 h-7 rounded text-[13px] flex items-center justify-center ${p==='1'?'bg-brand-indigo text-white':'text-sq-600 hover:bg-sq-100'}`}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Order detail */}
      {selected && order && (
        <div className="w-[480px] shrink-0 border-l border-sq-200 overflow-auto bg-white">
          <div className="px-4 py-3 border-b border-sq-200 sticky top-0 bg-white z-10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[16px] font-bold font-mono text-sq-900">Order #{order.orderNumber}</p>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={order.status} />
                  <span className="text-[12px] text-sq-500">
                    {order.createdAt.replace('T',' ').slice(0,16)} •{' '}
                  </span>
                  <ChannelIcon channel={order.channel} size={12} />
                  <span className="text-[12px] text-sq-500">{order.channel === 'INSTAGRAM' ? 'Instagram' : 'WhatsApp'}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">✎ Edit Order</button>
              <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50"><Printer size={13}/> Print Invoice</button>
              <button className="flex items-center gap-1.5 border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">More ▾</button>
            </div>
          </div>

          <div className="p-4 space-y-4">
            {/* Order summary */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">Order Summary</p>
              <div className="space-y-2">
                {[
                  { label:'Customer',         value:order.customer.name },
                  { label:'Phone',            value:order.customer.phone },
                  { label:'Email',            value:order.customer.email },
                  { label:'Shipping Address', value:'23, 2nd Cross, Koramangala 4th Block, Bangalore, Karnataka - 560034' },
                  { label:'Payment Method',   value:order.paymentMethod },
                ].map(r => (
                  <div key={r.label} className="flex gap-3 py-1.5 border-b last:border-0">
                    <span className="text-[12px] text-sq-500 w-36 shrink-0">{r.label}</span>
                    <span className="text-[13px] text-sq-700">{r.value}</span>
                  </div>
                ))}
                <div className="flex gap-3 py-1.5 border-b">
                  <span className="text-[12px] text-sq-500 w-36 shrink-0">Payment Status</span>
                  <StatusBadge status={order.paymentStatus} />
                </div>
                <div className="flex gap-3 py-1.5 border-b">
                  <span className="text-[12px] text-sq-500 w-36 shrink-0">Order Status</span>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex gap-3 py-1.5">
                  <span className="text-[12px] text-sq-500 w-36 shrink-0">Amount</span>
                  <span className="text-[13px] font-semibold text-sq-900">{formatINR(order.amount)} ({order.items.length} items)</span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">Order Timeline</p>
              <div className="relative pl-5">
                {TIMELINE.map((step, i) => (
                  <div key={i} className="relative mb-4 last:mb-0">
                    <span className={`absolute left-[-18px] top-1 w-2 h-2 rounded-full ${step.done ? 'bg-sq-emerald' : 'bg-sq-200 border-2 border-sq-300'}`} />
                    {i < TIMELINE.length - 1 && (
                      <span className="absolute left-[-15px] top-4 w-0.5 bg-sq-200" style={{height:'calc(100% + 4px)'}} />
                    )}
                    <p className="text-[13px] font-medium text-sq-900">{step.label}</p>
                    <p className="text-[12px] text-sq-500">{step.desc}</p>
                    <p className="text-[11px] text-sq-400">{step.time}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Order items */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">Order Items ({order.items.length})</p>
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-sq-900">{item.name}</p>
                    {item.variant && <p className="text-[12px] text-sq-500">{item.variant}</p>}
                  </div>
                  <span className="text-[13px] text-sq-500">Qty:{item.qty}</span>
                  <span className="text-[13px] font-semibold text-sq-900 ml-2">{formatINR(item.price)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-3 border-t mt-2 font-semibold">
                <span className="text-[13px] text-sq-900">Order Total</span>
                <span className="text-[13px] text-sq-900">{formatINR(order.amount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
