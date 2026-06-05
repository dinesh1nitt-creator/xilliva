'use client'
import { useState } from 'react'
import { Copy, ExternalLink, Pencil, Trash2, X } from 'lucide-react'
import { ChannelIcon } from '@/components/ui/channel-icon'
import { formatINR } from '@/lib/utils'

const LINKS = [
  { id:'l1', title:'Floral Maxi Dress', type:'Product',  sku:'FMD-001', skin:'Social',   source:'IG Post',  clicks:847, orders:124, revenue:84200, active:true },
  { id:'l2', title:'Summer Collection', type:'Catalog',  sku:'CAT-001', skin:'Social',   source:'IG Bio',   clicks:632, orders:89,  revenue:63400, active:true },
  { id:'l3', title:'Festival Sale',     type:'Group',    sku:'GRP-001', skin:'POS',      source:'WA Blast', clicks:421, orders:67,  revenue:48300, active:true },
  { id:'l4', title:'Cake Shop Menu',    type:'Catalog',  sku:'CAT-002', skin:'Restaurant',source:'QR Code', clicks:312, orders:58,  revenue:29000, active:false },
  { id:'l5', title:'Jewellery Bundle',  type:'Group',    sku:'GRP-002', skin:'Social',   source:'Pinterest',clicks:198, orders:32,  revenue:38400, active:true },
  { id:'l6', title:'Kurti Set',         type:'Product',  sku:'PKS-005', skin:'Social',   source:'IG Story', clicks:134, orders:21,  revenue:17900, active:false },
]

const TYPE_COLORS: Record<string,string> = {
  Product: 'bg-brand-indigo-light text-brand-indigo',
  Catalog: 'bg-sq-emerald-light text-sq-emerald-dark',
  Group:   'bg-sq-purple-light text-[#5B21B6]',
}

const SKIN_COLORS: Record<string,string> = {
  Social:     'bg-sq-100 text-sq-600',
  POS:        'bg-sq-amber-light text-sq-amber-dark',
  Restaurant: 'bg-sq-orange-light text-[#C2410C]',
  Ecommerce:  'bg-sq-red-light text-sq-red-dark',
}

export default function BuyLinksPage() {
  const [showCreate, setShowCreate] = useState(false)
  const [linkType, setLinkType] = useState<'Product'|'Group'|'Catalog'>('Product')

  return (
    <div className="flex-1 overflow-auto p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-[24px] font-bold text-sq-900">Buy Links</h1>
          <p className="text-[13px] text-sq-500">Create shareable links for your products</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="bg-brand-indigo text-white rounded-lg px-4 py-2 text-[13px] font-medium hover:bg-brand-indigo-hover">
          + Create Link
        </button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[['12','Total Links'],['1,847','Total Clicks'],['₹2,98,800','Revenue from Links']].map(([v,l]) => (
          <div key={l} className="bg-white border border-sq-200 rounded-xl p-4">
            <p className="text-[28px] font-bold text-sq-900">{v}</p>
            <p className="text-[13px] text-sq-500">{l}</p>
          </div>
        ))}
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-3 gap-4">
        {LINKS.map(link => (
          <div key={link.id} className="bg-white border border-sq-200 rounded-xl p-4 flex flex-col">
            <div className="flex items-start justify-between mb-2">
              <p className="font-semibold text-sq-900 text-[14px]">{link.title}</p>
              <span className={`text-[11px] font-medium rounded-full px-2.5 py-0.5 ${TYPE_COLORS[link.type]}`}>{link.type}</span>
            </div>
            <div className="flex gap-2 mb-3">
              <span className={`text-[11px] font-medium rounded-full px-2.5 py-0.5 ${SKIN_COLORS[link.skin]}`}>{link.skin}</span>
              <span className="text-[11px] text-sq-500 bg-sq-50 rounded-full px-2.5 py-0.5">{link.source}</span>
            </div>
            <div className="flex items-center gap-2 py-2 border border-sq-200 rounded-lg px-3 mb-3">
              <span className="font-mono text-[12px] text-sq-500 flex-1 truncate">squig.ly/{link.sku.toLowerCase()}</span>
              <button className="text-sq-400 hover:text-brand-indigo shrink-0"><Copy size={13}/></button>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-sq-200 mb-3">
              {[['Clicks',link.clicks],['Orders',link.orders],['Revenue',formatINR(link.revenue)]].map(([l,v]) => (
                <div key={l as string} className="text-center">
                  <p className="text-[14px] font-bold text-sq-900">{v}</p>
                  <p className="text-[11px] text-sq-500">{l}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-sq-200 mt-auto">
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <div className={`w-8 h-4 rounded-full transition-colors ${link.active ? 'bg-sq-emerald' : 'bg-sq-300'} relative`}>
                  <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${link.active ? 'left-4' : 'left-0.5'}`} />
                </div>
                <span className="text-[12px] text-sq-500">{link.active ? 'Active' : 'Inactive'}</span>
              </label>
              <div className="ml-auto flex gap-1">
                <button className="p-1.5 text-sq-400 hover:text-sq-700 rounded"><ExternalLink size={14}/></button>
                <button className="p-1.5 text-sq-400 hover:text-brand-indigo rounded"><Pencil size={14}/></button>
                <button className="p-1.5 text-sq-400 hover:text-sq-red rounded"><Trash2 size={14}/></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create sheet */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setShowCreate(false)} />
          <div className="w-[440px] bg-white border-l border-sq-200 overflow-auto p-6 flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <p className="text-[16px] font-bold text-sq-900">Create Buy Link</p>
              <button onClick={() => setShowCreate(false)} className="text-sq-400 hover:text-sq-700"><X size={18}/></button>
            </div>
            <div className="space-y-4 flex-1">
              <div>
                <label className="text-[13px] text-sq-700 font-medium block mb-1">Link Title</label>
                <input placeholder="e.g. Summer Sale Collection" className="w-full border border-sq-200 rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:border-brand-indigo" />
              </div>
              <div>
                <label className="text-[13px] text-sq-700 font-medium block mb-1">Link Type</label>
                <div className="flex rounded-lg border border-sq-200 overflow-hidden">
                  {(['Product','Group','Catalog'] as const).map(t => (
                    <button key={t} onClick={() => setLinkType(t)}
                      className={`flex-1 py-2 text-[13px] transition-colors ${linkType === t ? 'bg-brand-indigo text-white font-medium' : 'text-sq-600 hover:bg-sq-50'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[13px] text-sq-700 font-medium block mb-1">Skin</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Social','POS','Restaurant','Ecommerce'].map(s => (
                    <button key={s} className="border border-sq-200 rounded-lg py-2 text-[13px] text-sq-600 hover:border-brand-indigo hover:text-brand-indigo">{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[13px] text-sq-700 font-medium block mb-1">Source</label>
                <select className="w-full border border-sq-200 rounded-lg px-3 py-2 text-[13px] text-sq-700 focus:outline-none focus:border-brand-indigo">
                  <option>IG Post</option><option>IG Story</option><option>IG Bio</option>
                  <option>WA DM</option><option>WA Broadcast</option>
                  <option>Pinterest</option><option>YouTube</option><option>QR Code</option><option>Other</option>
                </select>
              </div>
              <div>
                <label className="text-[13px] text-sq-700 font-medium block mb-1">Access</label>
                <select className="w-full border border-sq-200 rounded-lg px-3 py-2 text-[13px] text-sq-700 focus:outline-none focus:border-brand-indigo">
                  <option>Open</option><option>OTP</option><option>Passkey</option>
                </select>
              </div>
            </div>
            <button className="mt-6 w-full bg-brand-indigo text-white rounded-lg py-2.5 text-[14px] font-medium hover:bg-brand-indigo-hover">
              Generate Link
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
