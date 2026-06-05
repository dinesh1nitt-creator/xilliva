'use client'
import { useState } from 'react'
import { Search, MoreHorizontal, X, ChevronLeft, Copy } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'
import { products } from '@/lib/data'
import { formatINR } from '@/lib/utils'

const TABS_DETAIL = ['Variants','Inventory','Description','Media','SEO','Activity']

const STOCK_COLOR: Record<string,string> = {
  'In stock':    'text-sq-emerald-dark',
  'Low stock':   'text-sq-amber-dark',
  'Out of stock':'text-sq-red-dark',
}

function stockLabel(n: number) {
  if (n === 0) return { label:'Out of stock', color:'text-sq-red-dark' }
  if (n <= 10)  return { label:'Low stock',   color:'text-sq-amber-dark' }
  return            { label:'In stock',    color:'text-sq-emerald-dark' }
}

export default function ProductsPage() {
  const [selected, setSelected] = useState<string|null>(null)
  const [detailTab, setDetailTab] = useState('Variants')

  const product = products.find(p => p.id === selected)

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* List panel */}
      <div className="flex flex-col overflow-hidden" style={{ width: selected ? 420 : undefined, flex: selected ? undefined : 1 }}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-sq-200 bg-white">
          <p className="text-[18px] font-bold text-sq-900">Products</p>
          <span className="bg-sq-100 text-sq-600 text-[12px] rounded-full px-2 py-0.5 font-medium">324</span>
          <button className="ml-auto bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors">
            + Add Product
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-sq-200 bg-sq-50">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input placeholder="Search products..." className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg bg-white focus:outline-none focus:border-brand-indigo" />
          </div>
          <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 hover:bg-sq-50 bg-white">Filters</button>
          <select className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 bg-white focus:outline-none">
            <option>Newest First</option><option>Price: Low→High</option><option>Stock: Low</option>
          </select>
        </div>

        {/* KPI mini row */}
        <div className="grid grid-cols-4 border-b border-sq-200">
          {[['324','Total'],['298','Active'],['16','Low Stock'],['10','Out of Stock']].map(([v,l]) => (
            <div key={l} className="p-3 border-r last:border-0 text-center">
              <p className="text-[16px] font-bold text-sq-900">{v}</p>
              <p className="text-[11px] text-sq-500">{l}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-sq-50 border-b border-sq-200 sticky top-0">
              <tr>
                {['','Product','SKU','Price','Stock','Status','Updated',''].map((h,i) => (
                  <th key={i} className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map(p => {
                const sl = stockLabel(p.stock)
                return (
                  <tr key={p.id} onClick={() => setSelected(p.id)}
                    className={`border-b border-sq-200 cursor-pointer transition-colors h-[52px] ${selected === p.id ? 'bg-brand-indigo-light' : 'hover:bg-sq-50'}`}>
                    <td className="px-4"><input type="checkbox" onClick={e => e.stopPropagation()} className="accent-brand-indigo" /></td>
                    <td className="px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0" />
                        <div>
                          <p className="font-medium text-sq-900 text-[13px]">{p.name}</p>
                          <p className="text-[11px] text-sq-500">{p.variants.length > 0 ? `${p.variants.length} variants` : p.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 font-mono text-[12px] text-sq-500 whitespace-nowrap">{p.sku}</td>
                    <td className="px-4 font-semibold text-sq-900 whitespace-nowrap">{formatINR(p.price)}</td>
                    <td className="px-4">
                      <p className="font-bold text-sq-900">{p.stock}</p>
                      <p className={`text-[11px] ${sl.color}`}>{sl.label}</p>
                    </td>
                    <td className="px-4"><StatusBadge status={p.status} /></td>
                    <td className="px-4 text-[12px] text-sq-500 whitespace-nowrap">{p.updatedAt}</td>
                    <td className="px-4"><button className="text-sq-400 hover:text-sq-700" onClick={e => e.stopPropagation()}><MoreHorizontal size={16}/></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="border-t border-sq-200 px-4 py-3 flex items-center justify-between bg-white">
          <span className="text-[13px] text-sq-500">Showing 1 to 8 of 324 products</span>
          <div className="flex items-center gap-1">
            {['←','1','2','3','...','→'].map((p,i) => (
              <button key={i} className={`w-7 h-7 rounded text-[13px] flex items-center justify-center ${p==='1' ? 'bg-brand-indigo text-white' : 'text-sq-600 hover:bg-sq-100'}`}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Detail panel */}
      {selected && product && (
        <div className="flex-1 border-l border-sq-200 overflow-auto bg-white">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-sq-200 sticky top-0 bg-white z-10">
            <button onClick={() => setSelected(null)} className="text-sq-500 hover:text-sq-700"><ChevronLeft size={16}/></button>
            <p className="font-bold text-[15px] text-sq-900 flex-1 truncate">{product.name}</p>
            <StatusBadge status={product.status} />
            <button className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50">Edit Product</button>
            <button className="text-sq-400 hover:text-sq-700"><MoreHorizontal size={16}/></button>
            <button onClick={() => setSelected(null)} className="text-sq-400 hover:text-sq-700"><X size={16}/></button>
          </div>

          <div className="p-6">
            {/* Product top */}
            <div className="flex gap-6 mb-6">
              <div className="w-[200px] h-[200px] rounded-xl bg-sq-100 border border-sq-200 shrink-0" />
              <div className="flex-1">
                <h2 className="text-[20px] font-bold text-sq-900">{product.name}</h2>
                <p className="text-[13px] font-mono text-sq-500 mt-1">SKU: {product.sku}</p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div><p className="text-[11px] text-sq-500">Price</p><p className="text-[14px] font-semibold text-sq-900">{formatINR(product.price)}</p></div>
                  <div><p className="text-[11px] text-sq-500">Category</p><p className="text-[14px] font-semibold text-sq-900">{product.category}</p></div>
                  <div><p className="text-[11px] text-sq-500">Total Stock</p><p className="text-[14px] font-semibold text-sq-900">{product.stock}</p></div>
                  <div><p className="text-[11px] text-sq-500">Status</p><StatusBadge status={product.status} className="mt-1" /></div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 border-b border-sq-200 mb-4">
              {TABS_DETAIL.map(t => (
                <button key={t} onClick={() => setDetailTab(t)}
                  className={`text-[13px] pb-2.5 transition-colors ${detailTab === t ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium' : 'text-sq-500 hover:text-sq-700'}`}>
                  {t}
                </button>
              ))}
            </div>

            {/* Variants tab */}
            {detailTab === 'Variants' && (
              <table className="w-full text-[13px]">
                <thead className="border-b border-sq-200">
                  <tr>{['Variant','SKU','Price','Stock','Status',''].map((h,i) => (
                    <th key={i} className="text-left py-2 px-3 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {product.variants.length > 0 ? product.variants.map(v => (
                    <tr key={v.id} className="border-b border-sq-200 hover:bg-sq-50 h-[48px]">
                      <td className="px-3 font-medium text-sq-900">{v.name}</td>
                      <td className="px-3 font-mono text-sq-500">{v.sku}</td>
                      <td className="px-3 font-semibold">{formatINR(v.price)}</td>
                      <td className="px-3">{v.stock}</td>
                      <td className="px-3"><StatusBadge status={v.status} /></td>
                      <td className="px-3"><button className="text-sq-400 hover:text-brand-indigo text-[13px]">✎</button></td>
                    </tr>
                  )) : (
                    <tr><td colSpan={6} className="px-3 py-6 text-center text-sq-400 text-[13px]">No variants — single product</td></tr>
                  )}
                </tbody>
              </table>
            )}

            {/* Bottom stats */}
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="border border-sq-200 rounded-xl p-4">
                <p className="text-[13px] font-semibold text-sq-900 mb-3">Inventory Summary</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[['45','Total'],['5','Reserved'],['40','Available']].map(([v,l]) => (
                    <div key={l}><p className="text-[16px] font-bold text-sq-900">{v}</p><p className="text-[11px] text-sq-500">{l}</p></div>
                  ))}
                </div>
                <p className="text-[12px] text-sq-amber-dark mt-2">⚠ Low Stock: 1 variant</p>
              </div>
              <div className="border border-sq-200 rounded-xl p-4">
                <p className="text-[13px] font-semibold text-sq-900 mb-3">Sales Performance <span className="text-sq-400 font-normal">(This Month)</span></p>
                <div className="grid grid-cols-2 gap-2">
                  {[['128','Units Sold','+18%'],['₹1,91,872','Revenue','+22%'],['2,432','Views','+15%'],['5.2%','Conversion','+1.3%']].map(([v,l,d]) => (
                    <div key={l}>
                      <p className="text-[14px] font-bold text-sq-900">{v}</p>
                      <p className="text-[11px] text-sq-500">{l} <span className="text-sq-emerald-dark">{d}</span></p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!selected && (
        <div className="flex-1 flex items-center justify-center text-sq-400 border-l border-sq-200">
          <div className="text-center">
            <div className="text-[40px] mb-3">📦</div>
            <p className="text-[14px]">Select a product to view details</p>
          </div>
        </div>
      )}
    </div>
  )
}
