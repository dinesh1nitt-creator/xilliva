'use client'
import { useState, useEffect } from 'react'
import { Search, MoreHorizontal, X, ChevronLeft, Plus, Package, TrendingUp } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'
import { Button } from '@/components/ui/button'
import { useProducts, type ApiProduct } from '@/hooks/useProducts'
import { formatPrice, getStockStatus, capitalizeFirst, calculateMargin } from '@/lib/formatters'
import { ProductModal } from '@/components/products/ProductModal'
import { StockModal } from '@/components/products/StockModal'

const TABS_DETAIL = ['Variants', 'Inventory', 'Description', 'Activity']

const STOCK_COLOR: Record<string, string> = {
  in_stock:    'text-sq-emerald-dark',
  low_stock:   'text-sq-amber-dark',
  out_of_stock:'text-sq-red-dark',
}

const STOCK_LABEL: Record<string, string> = {
  in_stock:    'In stock',
  low_stock:   'Low stock',
  out_of_stock:'Out of stock',
}

export default function ProductsPage() {
  const {
    products, selectedProduct, taxProfiles, pagination,
    isLoading, isSaving, error,
    fetchProducts, fetchTaxProfiles,
    createProduct, updateProduct, deleteProduct,
    adjustStock,
    setSelectedProduct,
  } = useProducts()

  const [detailTab, setDetailTab] = useState('Variants')
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editProduct, setEditProduct] = useState<ApiProduct | null>(null)
  const [stockModalOpen, setStockModalOpen] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    fetchProducts(1, statusFilter)
    fetchTaxProfiles()
  }, [])

  // ── Totals from loaded page ───────────────────────────────────────────────
  const totalCount    = pagination.total
  const activeCount   = products.filter(p => p.status === 'active').length
  const lowStockCount = products.filter(p => p.currentStock > 0 && p.currentStock <= (p.lowStockAlert ?? 10)).length
  const outOfStock    = products.filter(p => p.currentStock === 0).length

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleOpenCreate = () => { setEditProduct(null); setModalOpen(true) }
  const handleOpenEdit   = (p: ApiProduct) => { setEditProduct(p); setModalOpen(true) }

  const handleSave = async (input: any) => {
    setSaveError('')
    try {
      if (editProduct) {
        await updateProduct(editProduct.id, input)
      } else {
        await createProduct(input)
      }
      setModalOpen(false)
      fetchProducts(pagination.page, statusFilter)
    } catch (e: any) {
      throw e
    }
  }

  const handleDelete = async (p: ApiProduct) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return
    try {
      await deleteProduct(p.id)
      fetchProducts(pagination.page, statusFilter)
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleAdjustStock = async (
    qty: number,
    reason: string,
    type: 'stock_added' | 'stock_removed' | 'manual_adjustment'
  ) => {
    if (!selectedProduct) return
    await adjustStock(selectedProduct.id, qty, reason, type)
    setStockModalOpen(false)
  }

  const handleFilterStatus = (s: string) => {
    setStatusFilter(s)
    fetchProducts(1, s)
  }

  return (
    <div className="flex flex-1 overflow-hidden h-full">
      {/* ── List Panel ────────────────────────────────────────────────────── */}
      <div
        className="flex flex-col overflow-hidden"
        style={{ width: selectedProduct ? 420 : undefined, flex: selectedProduct ? undefined : 1 }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-sq-200 bg-white shrink-0">
          <p className="text-[18px] font-bold text-sq-900">Products</p>
          <span className="bg-sq-100 text-sq-600 text-[12px] rounded-full px-2 py-0.5 font-medium">
            {pagination.total}
          </span>
          <div className="ml-auto flex gap-2">
            <select
              value={statusFilter}
              onChange={e => handleFilterStatus(e.target.value)}
              className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-600 bg-white focus:outline-none"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <button
              onClick={handleOpenCreate}
              className="bg-brand-indigo text-white rounded-lg px-3 py-1.5 text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors"
            >
              + Add Product
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-sq-200 bg-sq-50 shrink-0">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-2.5 top-2.5 text-sq-400" />
            <input
              placeholder="Search products by name, SKU or HSN code..."
              className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-sq-200 rounded-lg bg-white focus:outline-none focus:border-brand-indigo"
            />
          </div>
        </div>

        {/* KPI mini row */}
        <div className="grid grid-cols-4 border-b border-sq-200 shrink-0">
          {[
            [String(totalCount),    'Total'],
            [String(activeCount),   'Active'],
            [String(lowStockCount), 'Low Stock'],
            [String(outOfStock),    'Out of Stock'],
          ].map(([v, l]) => (
            <div key={l} className="p-3 border-r last:border-0 text-center">
              <p className="text-[16px] font-bold text-sq-900">{v}</p>
              <p className="text-[11px] text-sq-500">{l}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {isLoading && products.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-[13px] text-sq-500">Loading products…</div>
          ) : error ? (
            <div className="flex items-center justify-center py-16 text-[13px] text-sq-red-dark">{error}</div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-sq-400">
              <Package size={40} className="mb-3" />
              <p className="text-[14px]">No products yet</p>
              <button onClick={handleOpenCreate}
                className="mt-3 text-brand-indigo text-[13px] font-medium hover:underline">
                Add your first product →
              </button>
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead className="bg-sq-50 border-b border-sq-200 sticky top-0">
                <tr>
                  {['', 'Product', 'SKU', 'Price', 'Stock', 'Status', 'Updated', ''].map((h, i) => (
                    <th key={i} className="text-left px-4 py-2.5 text-[11px] font-medium text-sq-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const ss = getStockStatus(p.currentStock)
                  return (
                    <tr
                      key={p.id}
                      onClick={() => { setSelectedProduct(p); setDetailTab('Variants') }}
                      className={`border-b border-sq-200 cursor-pointer transition-colors h-[52px] ${
                        selectedProduct?.id === p.id
                          ? 'bg-brand-indigo-light'
                          : 'hover:bg-sq-50'
                      }`}
                    >
                      <td className="px-4">
                        <input type="checkbox" onClick={e => e.stopPropagation()} className="accent-brand-indigo" />
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0 flex items-center justify-center text-[11px] text-sq-400 font-bold">
                            {p.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-sq-900 text-[13px]">{p.name}</p>
                            <p className="text-[11px] text-sq-500">{p.variants.length > 0 ? `${p.variants.length} variant${p.variants.length > 1 ? 's' : ''}` : p.hsnCode ?? ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 font-mono text-[12px] text-sq-500 whitespace-nowrap">{p.sku ?? '—'}</td>
                      <td className="px-4 font-semibold text-sq-900 whitespace-nowrap">{formatPrice(p.sellingPrice)}</td>
                      <td className="px-4">
                        <p className="font-bold text-sq-900">{p.currentStock}</p>
                        <p className={`text-[11px] ${STOCK_COLOR[ss]}`}>{STOCK_LABEL[ss]}</p>
                      </td>
                      <td className="px-4">
                        <StatusBadge status={capitalizeFirst(p.status)} />
                      </td>
                      <td className="px-4 text-[12px] text-sq-500 whitespace-nowrap">
                        {new Date(p.updatedAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4">
                        <button
                          className="text-sq-400 hover:text-sq-700"
                          onClick={e => { e.stopPropagation(); handleOpenEdit(p) }}
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="border-t border-sq-200 px-4 py-3 flex items-center justify-between bg-white shrink-0">
            <span className="text-[13px] text-sq-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total} products
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                className="h-7 px-2 text-[12px]"
                disabled={pagination.page === 1}
                onClick={() => fetchProducts(pagination.page - 1, statusFilter)}
              >
                ←
              </Button>
              <Button
                variant="outline"
                className="h-7 px-2 text-[12px]"
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchProducts(pagination.page + 1, statusFilter)}
              >
                →
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Panel ──────────────────────────────────────────────────── */}
      {selectedProduct && (
        <div className="flex-1 border-l border-sq-200 overflow-auto bg-white">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-sq-200 sticky top-0 bg-white z-10">
            <button onClick={() => setSelectedProduct(null)} className="text-sq-500 hover:text-sq-700">
              <ChevronLeft size={16} />
            </button>
            <p className="font-bold text-[15px] text-sq-900 flex-1 truncate">{selectedProduct.name}</p>
            <StatusBadge status={capitalizeFirst(selectedProduct.status)} />
            <button
              onClick={() => handleOpenEdit(selectedProduct)}
              className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-sq-700 hover:bg-sq-50"
            >
              Edit
            </button>
            <button
              onClick={() => setStockModalOpen(true)}
              className="border border-sq-200 rounded-lg px-3 py-1.5 text-[13px] text-brand-indigo hover:bg-brand-indigo-light"
            >
              Adjust Stock
            </button>
            <button
              onClick={() => handleDelete(selectedProduct)}
              className="text-sq-red-dark hover:text-red-700 border border-sq-red-light rounded-lg px-3 py-1.5 text-[13px]"
            >
              Delete
            </button>
            <button onClick={() => setSelectedProduct(null)} className="text-sq-400 hover:text-sq-700">
              <X size={16} />
            </button>
          </div>

          <div className="p-6">
            {/* Product top */}
            <div className="flex gap-6 mb-6">
              <div className="w-[160px] h-[160px] rounded-xl bg-sq-100 border border-sq-200 shrink-0 flex items-center justify-center">
                <span className="text-[40px] text-sq-400">{selectedProduct.name.charAt(0)}</span>
              </div>
              <div className="flex-1">
                <h2 className="text-[20px] font-bold text-sq-900">{selectedProduct.name}</h2>
                <p className="text-[13px] font-mono text-sq-500 mt-1">SKU: {selectedProduct.sku ?? '—'}</p>
                {selectedProduct.hsnCode && (
                  <p className="text-[12px] text-sq-500 mt-0.5">HSN: {selectedProduct.hsnCode}</p>
                )}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div>
                    <p className="text-[11px] text-sq-500">Selling Price</p>
                    <p className="text-[16px] font-semibold text-sq-900">{formatPrice(selectedProduct.sellingPrice)}</p>
                  </div>
                  {selectedProduct.costPrice && (
                    <div>
                      <p className="text-[11px] text-sq-500">Cost Price</p>
                      <p className="text-[14px] font-semibold text-sq-900">{formatPrice(selectedProduct.costPrice)}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] text-sq-500">Tax</p>
                    <p className="text-[14px] font-semibold text-sq-900">{selectedProduct.taxProfile.name}</p>
                  </div>
                  {selectedProduct.costPrice ? (
                    <div>
                      <p className="text-[11px] text-sq-500">Margin</p>
                      <p className="text-[14px] font-semibold text-sq-emerald-dark">
                        {calculateMargin(selectedProduct.sellingPrice, selectedProduct.costPrice)}%
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[11px] text-sq-500">Stock</p>
                      <p className={`text-[14px] font-semibold ${STOCK_COLOR[getStockStatus(selectedProduct.currentStock)]}`}>
                        {selectedProduct.currentStock} units
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 border-b border-sq-200 mb-4">
              {TABS_DETAIL.map(t => (
                <button
                  key={t}
                  onClick={() => setDetailTab(t)}
                  className={`text-[13px] pb-2.5 transition-colors ${
                    detailTab === t
                      ? 'text-brand-indigo border-b-2 border-brand-indigo font-medium'
                      : 'text-sq-500 hover:text-sq-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Variants tab */}
            {detailTab === 'Variants' && (
              <div>
                <table className="w-full text-[13px]">
                  <thead className="border-b border-sq-200">
                    <tr>
                      {['Variant', 'SKU', 'Price', 'Stock', ''].map((h, i) => (
                        <th key={i} className="text-left py-2 px-3 text-[11px] font-medium text-sq-500 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProduct.variants.length > 0 ? selectedProduct.variants.map(v => (
                      <tr key={v.id} className="border-b border-sq-200 hover:bg-sq-50 h-[48px]">
                        <td className="px-3 font-medium text-sq-900">{v.name}</td>
                        <td className="px-3 font-mono text-sq-500">{v.sku ?? '—'}</td>
                        <td className="px-3 font-semibold">{v.sellingPrice ? formatPrice(v.sellingPrice) : '—'}</td>
                        <td className="px-3">{v.stock}</td>
                        <td className="px-3">
                          <button className="text-sq-400 hover:text-brand-indigo text-[13px]">✎</button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-sq-400 text-[13px]">
                          No variants — single product
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Inventory tab */}
            {detailTab === 'Inventory' && (
              <div className="grid grid-cols-3 gap-4">
                {[
                  ['Total', selectedProduct.currentStock],
                  ['Reserved', 0],
                  ['Available', selectedProduct.currentStock],
                ].map(([label, value]) => (
                  <div key={label} className="border border-sq-200 rounded-xl p-4 text-center">
                    <p className="text-[22px] font-bold text-sq-900">{value}</p>
                    <p className="text-[12px] text-sq-500 mt-1">{label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Description tab */}
            {detailTab === 'Description' && (
              <p className="text-[13px] text-sq-600 leading-relaxed">
                {selectedProduct.description || 'No description added yet.'}
              </p>
            )}

            {/* Activity tab */}
            {detailTab === 'Activity' && (
              <p className="text-[13px] text-sq-400 text-center py-8">Inventory history coming soon.</p>
            )}

            {/* Bottom stats */}
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="border border-sq-200 rounded-xl p-4">
                <p className="text-[13px] font-semibold text-sq-900 mb-3">Inventory Summary</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[['Total', selectedProduct.currentStock], ['Reserved', 0], ['Available', selectedProduct.currentStock]].map(([l, v]) => (
                    <div key={l}>
                      <p className="text-[16px] font-bold text-sq-900">{v}</p>
                      <p className="text-[11px] text-sq-500">{l}</p>
                    </div>
                  ))}
                </div>
                {selectedProduct.currentStock <= (selectedProduct.lowStockAlert ?? 10) && selectedProduct.currentStock > 0 && (
                  <p className="text-[12px] text-sq-amber-dark mt-2">⚠ Low stock alert</p>
                )}
                {selectedProduct.currentStock === 0 && (
                  <p className="text-[12px] text-sq-red-dark mt-2">⚠ Out of stock</p>
                )}
              </div>
              <div className="border border-sq-200 rounded-xl p-4">
                <p className="text-[13px] font-semibold text-sq-900 mb-3">
                  Sales Performance <span className="text-sq-400 font-normal">(This Month)</span>
                </p>
                <div className="flex flex-col items-center justify-center py-4 gap-1">
                  <TrendingUp size={24} className="text-sq-300" />
                  <p className="text-[12px] text-sq-400">Sales data available after first orders</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Empty state ───────────────────────────────────────────────────── */}
      {!selectedProduct && products.length > 0 && (
        <div className="flex-1 flex items-center justify-center text-sq-400 border-l border-sq-200">
          <div className="text-center">
            <div className="text-[40px] mb-3">📦</div>
            <p className="text-[14px]">Select a product to view details</p>
          </div>
        </div>
      )}

      {/* ── Modals ────────────────────────────────────────────────────────── */}
      <ProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        product={editProduct}
        taxProfiles={taxProfiles}
        isSaving={isSaving}
      />

      <StockModal
        isOpen={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        onAdjust={handleAdjustStock}
        product={selectedProduct}
        isSaving={isSaving}
      />
    </div>
  )
}
