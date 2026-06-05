'use client'
import { useState } from 'react'
import { MessageSquare, CreditCard, Package, Truck } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

const TABS = ['General','Integrations','Team','Billing']

const INTEGRATIONS = [
  { name:'WhatsApp Business',  desc:'Connect your WhatsApp Business API',    icon: MessageSquare, iconBg:'bg-[#E8F5E9]', iconColor:'text-sq-whatsapp', status:'Not connected', connected:false },
  { name:'Instagram Business', desc:'Connect your Instagram Business account', icon: MessageSquare, iconBg:'bg-[#FCE4EC]', iconColor:'text-sq-instagram', status:'Not connected', connected:false },
  { name:'Cashfree Payments',  desc:'Accept UPI, cards and net banking',      icon: CreditCard,    iconBg:'bg-[#EFF6FF]', iconColor:'text-[#1E40AF]',   status:'Not connected', connected:false },
  { name:'Porter Delivery',    desc:'Same-day delivery integration',          icon: Truck,         iconBg:'bg-sq-orange-light', iconColor:'text-sq-orange', status:'Coming Soon', connected:false, comingSoon:true },
]

const TEAM_MEMBERS = [
  { name:'Sarah Johnson',  role:'Owner',     email:'sarah@sarahsboutique.com', status:'Active' },
  { name:'Neha Kapoor',    role:'Manager',   email:'neha@sarahsboutique.com',  status:'Active' },
  { name:'Preethi Nair',   role:'Support',   email:'preethi@sarahsboutique.com',status:'Active' },
]

export default function SettingsPage() {
  const [tab, setTab] = useState('General')

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="mb-5">
        <h1 className="text-[24px] font-bold text-sq-900">Settings</h1>
        <p className="text-[13px] text-sq-500">Manage your store settings and integrations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-sq-200 mb-6">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`text-[13px] pb-2.5 transition-colors ${tab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'General' && (
        <div className="max-w-2xl bg-white border border-sq-200 rounded-xl p-6">
          <p className="text-[15px] font-semibold text-sq-900 mb-5">Store Information</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label:'Store Name',  placeholder:"Sarah's Boutique",       value:"Sarah's Boutique" },
              { label:'Email',       placeholder:'sarah@sarahsboutique.com', value:'sarah@sarahsboutique.com' },
              { label:'Phone',       placeholder:'+91 98765 43210',         value:'+91 98765 43210' },
              { label:'GSTIN',       placeholder:'27AAPFU0939F1ZV',         value:'' },
              { label:'State',       placeholder:'Karnataka',               value:'Karnataka' },
              { label:'City',        placeholder:'Bangalore',               value:'Bangalore' },
              { label:'Pincode',     placeholder:'560034',                  value:'560034' },
            ].map(f => (
              <div key={f.label} className={`space-y-1.5 ${f.label === 'Store Name' ? 'col-span-2' : ''}`}>
                <Label className="text-[13px] text-sq-700">{f.label}</Label>
                <Input defaultValue={f.value} placeholder={f.placeholder} className="h-9 text-[13px]" />
              </div>
            ))}
            <div className="col-span-2 space-y-1.5">
              <Label className="text-[13px] text-sq-700">Address</Label>
              <textarea placeholder="23, 2nd Cross, Koramangala 4th Block" rows={2}
                className="w-full border border-sq-200 rounded-lg px-3 py-2 text-[13px] resize-none focus:outline-none focus:border-brand-indigo" />
            </div>
          </div>
          <Button className="mt-5 bg-brand-indigo hover:bg-brand-indigo-hover text-white rounded-lg h-9 text-[13px] font-medium">
            Save Changes
          </Button>
        </div>
      )}

      {tab === 'Integrations' && (
        <div className="max-w-2xl space-y-3">
          {INTEGRATIONS.map(intg => {
            const Icon = intg.icon
            return (
              <div key={intg.name} className="bg-white border border-sq-200 rounded-xl p-5 flex items-center gap-4">
                <div className={`w-11 h-11 rounded-xl ${intg.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon size={20} className={intg.iconColor} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-[14px] text-sq-900">{intg.name}</p>
                  <p className="text-[12px] text-sq-500">{intg.desc}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${intg.connected ? 'bg-sq-emerald' : 'bg-sq-300'}`} />
                    <span className="text-[12px] text-sq-500">{intg.status}</span>
                  </div>
                  {intg.comingSoon ? (
                    <span className="bg-sq-amber-light text-sq-amber-dark text-[11px] font-medium rounded-full px-2.5 py-0.5">Coming Soon</span>
                  ) : (
                    <Button variant="outline" size="sm" className="text-[12px] h-8">
                      {intg.connected ? 'Disconnect' : 'Connect'}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'Team' && (
        <div className="max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[15px] font-semibold text-sq-900">Team Members</p>
            <Button className="bg-brand-indigo hover:bg-brand-indigo-hover text-white rounded-lg h-8 text-[13px] font-medium">
              + Invite Member
            </Button>
          </div>
          <div className="bg-white border border-sq-200 rounded-xl overflow-hidden">
            <table className="w-full text-[13px]">
              <thead className="bg-sq-50 border-b border-sq-200">
                <tr>{['Member','Role','Email','Status','Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {TEAM_MEMBERS.map(m => (
                  <tr key={m.email} className="border-b last:border-0 hover:bg-sq-50 h-[52px]">
                    <td className="px-4 font-medium text-sq-900">{m.name}</td>
                    <td className="px-4">
                      <span className="bg-brand-indigo-light text-brand-indigo text-[11px] font-medium rounded-full px-2.5 py-0.5">{m.role}</span>
                    </td>
                    <td className="px-4 text-sq-500">{m.email}</td>
                    <td className="px-4">
                      <span className="bg-sq-emerald-light text-sq-emerald-dark text-[11px] font-medium rounded-full px-2.5 py-0.5">{m.status}</span>
                    </td>
                    <td className="px-4">
                      <button className="text-[12px] text-sq-500 hover:text-sq-900">⋯</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Billing' && (
        <div className="flex items-center justify-center py-16 text-sq-400 text-[14px] bg-white border border-sq-200 rounded-xl max-w-2xl">
          Billing — coming soon
        </div>
      )}
    </div>
  )
}
