'use client'
import { useState } from 'react'
import { StatusBadge } from '@/components/ui/status-badge'
import { formatINR } from '@/lib/utils'

const TRANSACTIONS = [
  { date:'12 Oct 2024', desc:'Order #XIL-100324 — Priya Sharma',  type:'Credit', amount:+1499,  status:'Paid',    balance:284500 },
  { date:'12 Oct 2024', desc:'Order #XIL-100323 — Neha Patel',    type:'Credit', amount:+899,   status:'Paid',    balance:283001 },
  { date:'12 Oct 2024', desc:'Platform Fee (2%)',                   type:'Debit',  amount:-30,    status:'Paid',    balance:282102 },
  { date:'11 Oct 2024', desc:'Order #XIL-100318 — Karan Mehta',   type:'Credit', amount:+2499,  status:'Paid',    balance:282132 },
  { date:'11 Oct 2024', desc:'Platform Fee (2%)',                   type:'Debit',  amount:-50,    status:'Paid',    balance:279633 },
  { date:'10 Oct 2024', desc:'Payout — HDFC ***4512',              type:'Debit',  amount:-18400, status:'Paid',    balance:279683 },
  { date:'09 Oct 2024', desc:'Order #XIL-100316 — Vikram Joshi',  type:'Credit', amount:+699,   status:'Paid',    balance:298083 },
  { date:'09 Oct 2024', desc:'Order #XIL-100317 — Divya Nair',    type:'Debit',  amount:-849,   status:'Pending', balance:297384 },
  { date:'08 Oct 2024', desc:'Campaign SMS charges',               type:'Debit',  amount:-280,   status:'Paid',    balance:298233 },
  { date:'07 Oct 2024', desc:'Order #XIL-100312 — Meera Iyer',    type:'Credit', amount:+1199,  status:'Paid',    balance:298513 },
]

const INVOICES = [
  { num:'INV-2410-001', customer:'Priya Sharma',  amount:1499, gst:270, status:'Paid',     date:'12 Oct 2024' },
  { num:'INV-2410-002', customer:'Neha Patel',    amount:899,  gst:162, status:'Paid',     date:'12 Oct 2024' },
  { num:'INV-2410-003', customer:'Ananya Singh',  amount:2299, gst:414, status:'Pending',  date:'10 Oct 2024' },
  { num:'INV-2410-004', customer:'Simran Kaur',   amount:1699, gst:306, status:'Paid',     date:'10 Oct 2024' },
  { num:'INV-2409-021', customer:'Vikram Joshi',  amount:699,  gst:126, status:'Paid',     date:'25 Sep 2024' },
  { num:'INV-2409-020', customer:'Pooja Gupta',   amount:1499, gst:270, status:'Overdue',  date:'20 Sep 2024' },
]

const TABS = ['Transactions','Payouts','Invoices','Analytics']

export default function MoneyPage() {
  const [tab, setTab] = useState('Transactions')

  return (
    <div className="flex-1 overflow-auto p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-[24px] font-bold text-sq-900">Money</h1>
          <p className="text-[13px] text-sq-500">Track revenue, payouts and invoices</p>
        </div>
        <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">
          Last 30 Days ▾
        </button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          { label:'Total Revenue',  value:'₹2,84,500', delta:'+18.6%', color:'text-sq-emerald-dark' },
          { label:'Pending Payout', value:'₹18,400',   delta:null,     color:'' },
          { label:'This Month',     value:'₹84,320',   delta:'+12%',   color:'text-sq-emerald-dark' },
          { label:'Platform Fee',   value:'₹5,686',    delta:'2%',     color:'text-sq-500' },
        ].map(k => (
          <div key={k.label} className="bg-white border border-sq-200 rounded-xl p-4">
            <p className="text-[13px] text-sq-500">{k.label}</p>
            <p className="text-[24px] font-bold text-sq-900 mt-1">{k.value}</p>
            {k.delta && <p className={`text-[13px] font-medium mt-1 ${k.color}`}>{k.delta}</p>}
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-sq-200 mb-4">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`text-[13px] pb-2.5 transition-colors ${tab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Transactions' && (
        <div className="bg-white border border-sq-200 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200">
              <tr>
                {['Date','Description','Type','Amount','Status','Balance'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TRANSACTIONS.map((t, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-sq-50 h-[52px]">
                  <td className="px-4 text-sq-500 whitespace-nowrap">{t.date}</td>
                  <td className="px-4 text-sq-700">{t.desc}</td>
                  <td className="px-4">
                    <span className={`text-[12px] font-medium ${t.type === 'Credit' ? 'text-sq-emerald-dark' : 'text-sq-red-dark'}`}>{t.type}</span>
                  </td>
                  <td className={`px-4 font-semibold ${t.amount >= 0 ? 'text-sq-emerald-dark' : 'text-sq-red-dark'}`}>
                    {t.amount >= 0 ? '+' : ''}{formatINR(Math.abs(t.amount))}
                  </td>
                  <td className="px-4"><StatusBadge status={t.status} /></td>
                  <td className="px-4 font-medium text-sq-900">{formatINR(Math.abs(t.balance))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Invoices' && (
        <div className="bg-white border border-sq-200 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200">
              <tr>
                {['Invoice#','Customer','Amount','GST','Status','Date','Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INVOICES.map(inv => (
                <tr key={inv.num} className="border-b last:border-0 hover:bg-sq-50 h-[52px]">
                  <td className="px-4 font-mono text-[12px] text-brand-indigo">{inv.num}</td>
                  <td className="px-4 font-medium text-sq-900">{inv.customer}</td>
                  <td className="px-4 font-semibold text-sq-900">{formatINR(inv.amount)}</td>
                  <td className="px-4 text-sq-700">{formatINR(inv.gst)}</td>
                  <td className="px-4"><StatusBadge status={inv.status} /></td>
                  <td className="px-4 text-sq-500">{inv.date}</td>
                  <td className="px-4">
                    <div className="flex gap-1">
                      <button className="text-[12px] text-brand-indigo hover:underline">View</button>
                      <span className="text-sq-300">|</span>
                      <button className="text-[12px] text-sq-600 hover:text-sq-900">Download</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(tab === 'Payouts' || tab === 'Analytics') && (
        <div className="flex items-center justify-center py-16 text-sq-400 text-[14px] bg-white border border-sq-200 rounded-xl">
          {tab} — coming soon
        </div>
      )}
    </div>
  )
}
