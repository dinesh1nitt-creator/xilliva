'use client'
import { useState } from 'react'
import { Search, MoreHorizontal } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { customers } from '@/lib/data'
import { formatINR } from '@/lib/utils'

const OVERVIEW_TABS = ['Overview','Orders','Conversations','Activity']
const LIFECYCLE_COLORS: Record<string,string> = {
  Lead:     'bg-sq-amber-light text-sq-amber-dark',
  Customer: 'bg-brand-indigo-light text-brand-indigo',
  VIP:      'bg-sq-purple-light text-[#5B21B6]',
  Churned:  'bg-sq-100 text-sq-600',
}

export default function CustomersPage() {
  const [selected, setSelected] = useState<string|null>(null)
  const [tab, setTab] = useState('Overview')
  const customer = customers.find(c => c.id === selected)

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* List */}
      <div className={`flex flex-col overflow-hidden ${selected ? 'flex-1' : 'flex-1'}`}>
        <div className="px-6 pt-5 pb-3 border-b border-sq-200 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-[24px] font-bold text-sq-900">Customers</h1>
              <p className="text-[13px] text-sq-500">Manage all your customers in one place</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
                <input placeholder="Search customers..." className="pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg focus:outline-none focus:border-brand-indigo w-60" />
              </div>
              <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Filters</button>
              <button className="bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover">+ Add Customer</button>
            </div>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-4 gap-3">
            {[['1,284','Total Customers'],['892','Active'],['156','VIP'],['48','New This Month']].map(([v,l]) => (
              <div key={l} className="bg-sq-50 border border-sq-200 rounded-lg p-3">
                <p className="text-[18px] font-bold text-sq-900">{v}</p>
                <p className="text-[12px] text-sq-500">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200 sticky top-0">
              <tr>
                {['','Customer','Phone','Channels','Lifecycle','Orders','Spent','Last Active',''].map((h,i) => (
                  <th key={i} className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id} onClick={() => setSelected(selected === c.id ? null : c.id)}
                  className={`border-b border-sq-200 cursor-pointer h-[52px] transition-colors ${selected === c.id ? 'bg-brand-indigo-light' : 'hover:bg-sq-50'}`}>
                  <td className="px-4"><input type="checkbox" onClick={e => e.stopPropagation()} className="accent-brand-indigo" /></td>
                  <td className="px-4">
                    <div className="flex items-center gap-2.5">
                      <AvatarInitials name={c.name} size="sm" />
                      <div>
                        <p className="font-medium text-sq-900">{c.name}</p>
                        <p className="text-[11px] text-sq-500">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 text-sq-700">{c.phone}</td>
                  <td className="px-4">
                    <div className="flex gap-1">{c.channels.map(ch => <ChannelIcon key={ch} channel={ch} size={14} />)}</div>
                  </td>
                  <td className="px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-[20px] text-[12px] font-medium ${LIFECYCLE_COLORS[c.lifecycle] || ''}`}>
                      {c.lifecycle}
                    </span>
                  </td>
                  <td className="px-4 text-sq-700">{c.orders}</td>
                  <td className="px-4 font-semibold text-sq-900">{formatINR(c.totalSpent)}</td>
                  <td className="px-4 text-[12px] text-sq-500">{c.lastActive}</td>
                  <td className="px-4"><button className="text-sq-400 hover:text-sq-700" onClick={e => e.stopPropagation()}><MoreHorizontal size={16}/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail */}
      {selected && customer && (
        <div className="w-[440px] shrink-0 border-l border-sq-200 overflow-auto bg-white">
          <div className="px-4 py-4 bg-sq-50 border-b border-sq-200">
            <div className="flex items-center gap-4">
              <AvatarInitials name={customer.name} size="lg" className="w-14 h-14 text-[18px]" />
              <div>
                <p className="text-[18px] font-bold text-sq-900">{customer.name}</p>
                <p className="text-[13px] text-sq-500">{customer.email}</p>
                <div className="flex items-center gap-3 mt-0.5 text-[12px] text-sq-500">
                  <span>{customer.phone}</span>
                  <div className="flex gap-1">{customer.channels.map(ch => <ChannelIcon key={ch} channel={ch} size={12} />)}</div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-[20px] text-[12px] font-medium ${LIFECYCLE_COLORS[customer.lifecycle] || ''}`}>
                {customer.lifecycle}
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 px-4 border-b border-sq-200">
            {OVERVIEW_TABS.map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`text-[13px] py-3 transition-colors ${tab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'}`}>
                {t}
              </button>
            ))}
          </div>

          <div className="p-4">
            {tab === 'Overview' && (
              <>
                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="border border-sq-200 rounded-xl p-3 text-center">
                    <p className="text-[18px] font-bold text-sq-900">{customer.orders}</p>
                    <p className="text-[12px] text-sq-500">Total Orders</p>
                  </div>
                  <div className="border border-sq-200 rounded-xl p-3 text-center">
                    <p className="text-[15px] font-bold text-sq-900">{formatINR(customer.totalSpent)}</p>
                    <p className="text-[12px] text-sq-500">Total Spent</p>
                  </div>
                  <div className="border border-sq-200 rounded-xl p-3 text-center">
                    <p className="text-[15px] font-bold text-sq-900">{formatINR(Math.round(customer.totalSpent / Math.max(customer.orders, 1)))}</p>
                    <p className="text-[12px] text-sq-500">Avg Order</p>
                  </div>
                </div>

                <p className="text-[13px] font-semibold text-sq-900 mb-2">Recent Orders</p>
                <div className="space-y-2 mb-4">
                  {[
                    { num:'XIL-100324', status:'Delivered',       amount:1499 },
                    { num:'XIL-100287', status:'Delivered',       amount:1799 },
                    { num:'XIL-100254', status:'Awaiting Pickup', amount:2499 },
                  ].map(o => (
                    <div key={o.num} className="flex items-center gap-3 py-2 border-b last:border-0">
                      <span className="font-mono text-[12px] text-brand-indigo flex-1">#{o.num}</span>
                      <StatusBadge status={o.status} />
                      <span className="text-[13px] font-semibold text-sq-900">{formatINR(o.amount)}</span>
                    </div>
                  ))}
                </div>

                <p className="text-[13px] font-semibold text-sq-900 mb-2">Notes</p>
                <textarea rows={3} placeholder="Add a note about this customer..."
                  className="w-full border border-sq-200 rounded-lg p-2.5 text-[13px] text-sq-700 resize-none focus:outline-none focus:border-brand-indigo" />
                <button className="mt-1 text-[12px] text-brand-indigo hover:underline float-right">💾 Save</button>
              </>
            )}
            {tab !== 'Overview' && (
              <div className="flex items-center justify-center py-12 text-sq-400 text-[14px]">
                {tab} — coming soon
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
