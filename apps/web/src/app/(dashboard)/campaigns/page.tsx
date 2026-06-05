'use client'
import { useState } from 'react'
import { Search, MoreHorizontal, ArrowLeft } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { StatusBadge } from '@/components/ui/status-badge'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { AvatarInitials } from '@/components/ui/avatar-initials'
import { campaigns } from '@/lib/data'
import { formatINR } from '@/lib/utils'
import type { Campaign } from '@/lib/types'

const CHART_DATA = [
  { day:'20 May', sent:1200, opens:580, clicks:152, orders:34 },
  { day:'21 May', sent:1380, opens:663, clicks:184, orders:42 },
  { day:'22 May', sent:1240, opens:598, clicks:157, orders:38 },
  { day:'23 May', sent:1560, opens:750, clicks:197, orders:51 },
  { day:'24 May', sent:1420, opens:685, clicks:179, orders:46 },
  { day:'25 May', sent:1680, opens:810, clicks:212, orders:58 },
  { day:'26 May', sent:1751, opens:843, clicks:221, orders:67 },
]

export default function CampaignsPage() {
  const [selected, setSelected] = useState<string|null>(null)
  const campaign = campaigns.find(c => c.id === selected)

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* List panel */}
      <div className={`flex flex-col overflow-hidden ${selected ? 'w-[380px] shrink-0' : 'flex-1'}`}>
        <div className="px-6 pt-5 pb-3 border-b border-sq-200 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[24px] font-bold text-sq-900">Campaigns</h1>
              <p className="text-[13px] text-sq-500">Manage your broadcast & automated campaigns</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Last 30 Days</button>
              <button className="bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover">
                + Create Campaign
              </button>
            </div>
          </div>

          {/* KPI mini cards */}
          <div className="grid grid-cols-6 gap-3 mt-4">
            {[['28','Total'],['8','Active'],['45,231','Total Sent'],['₹3,24,680','Revenue'],['1,287','Orders'],['4.7%','Conv.']].map(([v,l]) => (
              <div key={l} className="bg-sq-50 border border-sq-200 rounded-lg p-3 text-center">
                <p className="text-[15px] font-bold text-sq-900">{v}</p>
                <p className="text-[11px] text-sq-500">{l}</p>
              </div>
            ))}
          </div>

          {/* Filter */}
          <div className="flex gap-3 mt-3">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
              <input placeholder="Search campaigns..." className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg focus:outline-none focus:border-brand-indigo" />
            </div>
            <select className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 bg-white focus:outline-none">
              <option>All Types</option><option>Broadcast</option><option>Automated</option>
            </select>
            <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Filters</button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200 sticky top-0">
              <tr>
                {['','Name','Type','Channel','Status','Sent','Open%','Click%','Orders','Revenue','Start',''].map((h,i) => (
                  <th key={i} className="text-left px-3 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {campaigns.map(c => (
                <tr key={c.id} onClick={() => setSelected(selected === c.id ? null : c.id)}
                  className={`border-b border-sq-200 cursor-pointer h-[52px] transition-colors ${selected === c.id ? 'bg-brand-indigo-light' : 'hover:bg-sq-50'}`}>
                  <td className="px-3"><input type="checkbox" onClick={e => e.stopPropagation()} className="accent-brand-indigo" /></td>
                  <td className="px-3">
                    <p className="font-medium text-sq-900 truncate max-w-[160px]">{c.name}</p>
                  </td>
                  <td className="px-3">
                    <span className="bg-sq-100 text-sq-600 text-[11px] rounded px-1.5 py-0.5">{c.type}</span>
                  </td>
                  <td className="px-3">
                    <div className="flex items-center gap-1">
                      {c.channels.map(ch => <ChannelIcon key={ch} channel={ch} size={14} />)}
                    </div>
                  </td>
                  <td className="px-3"><StatusBadge status={c.status} /></td>
                  <td className="px-3 text-sq-700">{c.sent > 0 ? c.sent.toLocaleString('en-IN') : '—'}</td>
                  <td className="px-3 text-sq-700">{c.openRate > 0 ? `${c.openRate}%` : '—'}</td>
                  <td className="px-3 text-sq-700">{c.clickRate > 0 ? `${c.clickRate}%` : '—'}</td>
                  <td className="px-3 text-sq-700">{c.orders > 0 ? c.orders : '—'}</td>
                  <td className="px-3 font-semibold text-sq-900">{c.revenue > 0 ? formatINR(c.revenue) : '—'}</td>
                  <td className="px-3 text-[12px] text-sq-500 whitespace-nowrap">{c.startDate}</td>
                  <td className="px-3"><button className="text-sq-400 hover:text-sq-700" onClick={e => e.stopPropagation()}><MoreHorizontal size={16}/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {selected && campaign && (
        <div className="flex-1 border-l border-sq-200 overflow-auto bg-white">
          <div className="px-5 py-4 border-b border-sq-200 sticky top-0 bg-white z-10">
            <div className="flex items-center gap-3">
              <button onClick={() => setSelected(null)} className="text-sq-500 hover:text-sq-700"><ArrowLeft size={15}/></button>
              <p className="font-bold text-[16px] text-sq-900 flex-1">{campaign.name}</p>
              <StatusBadge status={campaign.status} />
              <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">Edit Campaign</button>
              <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">More ▾</button>
            </div>
          </div>

          <div className="p-5">
            {/* Performance KPIs */}
            <div className="grid grid-cols-6 gap-3 mb-5">
              {[
                ['Sent',        campaign.sent.toLocaleString('en-IN'), '+16%'],
                ['Delivered',   '7,982', '97%'],
                ['Open Rate',   `${campaign.openRate}%`, '+6.3%'],
                ['Click Rate',  `${campaign.clickRate}%`, '+2.1%'],
                ['Orders',      String(campaign.orders), '+18%'],
                ['Revenue',     formatINR(campaign.revenue), '+22%'],
              ].map(([l,v,d]) => (
                <div key={l} className="border border-sq-200 rounded-xl p-3">
                  <p className="text-[11px] text-sq-500 mb-1">{l}</p>
                  <p className="text-[18px] font-bold text-sq-900">{v}</p>
                  <p className="text-[11px] text-sq-emerald-dark font-medium">{d}</p>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="border border-sq-200 rounded-xl p-4 mb-5">
              <p className="text-[14px] font-semibold text-sq-900 mb-4">Performance Over Time</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={CHART_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="day" tick={{ fontSize:11 }} />
                  <YAxis tick={{ fontSize:11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize:12 }} />
                  <Line type="monotone" dataKey="sent"   stroke="#94A3B8" strokeWidth={2} dot={false} name="Sent" />
                  <Line type="monotone" dataKey="opens"  stroke="#10B981" strokeWidth={2} dot={false} name="Opens" />
                  <Line type="monotone" dataKey="clicks" stroke="#4F46E5" strokeWidth={2} dot={false} name="Clicks" />
                  <Line type="monotone" dataKey="orders" stroke="#F97316" strokeWidth={2} dot={false} name="Orders" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Campaign details */}
            <div className="border border-sq-200 rounded-xl p-4">
              <p className="text-[13px] font-semibold text-sq-900 mb-3">Campaign Details</p>
              <div className="space-y-2.5">
                {[
                  { label:'Type',       value:campaign.type },
                  { label:'Start Date', value:campaign.startDate },
                  { label:'Audience',   value:'8,500 customers' },
                ].map(r => (
                  <div key={r.label} className="flex items-center gap-3">
                    <span className="text-[12px] text-sq-500 w-28 shrink-0">{r.label}</span>
                    <span className="text-[13px] text-sq-700">{r.value}</span>
                  </div>
                ))}
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-sq-500 w-28 shrink-0">Channel</span>
                  <div className="flex gap-1">{campaign.channels.map(ch => <ChannelIcon key={ch} channel={ch} size={16} />)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-sq-500 w-28 shrink-0">Created By</span>
                  <AvatarInitials name="Sarah" size="sm" />
                  <span className="text-[13px] text-sq-700">Sarah</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
