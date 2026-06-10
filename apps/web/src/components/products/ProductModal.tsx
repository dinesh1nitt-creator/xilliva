'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { type ApiProduct, type TaxProfile, type CreateProductInput } from '@/hooks/useProducts'
import { paiseToRupees, rupeesToPaise } from '@/lib/formatters'

interface ProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: CreateProductInput) => Promise<void>
  product?: ApiProduct | null
  taxProfiles: TaxProfile[]
  isSaving?: boolean
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
]

export function ProductModal({ isOpen, onClose, onSave, product, taxProfiles, isSaving }: ProductModalProps) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    sku: '',
    hsnCode: '',
    sellingPriceRupees: '',
    costPriceRupees: '',
    taxProfileId: '',
    status: 'active' as 'active' | 'draft',
    trackInventory: true,
  })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    if (product) {
      setForm({
        name: product.name,
        description: product.description ?? '',
        sku: product.sku ?? '',
        hsnCode: product.hsnCode ?? '',
        sellingPriceRupees: String(paiseToRupees(product.sellingPrice)),
        costPriceRupees: product.costPrice ? String(paiseToRupees(product.costPrice)) : '',
        taxProfileId: product.taxProfileId,
        status: (product.status === 'active' || product.status === 'draft') ? product.status : 'active',
        trackInventory: product.trackInventory,
      })
    } else {
      setForm({
        name: '',
        description: '',
        sku: '',
        hsnCode: '',
        sellingPriceRupees: '',
        costPriceRupees: '',
        taxProfileId: taxProfiles[0]?.id ?? '',
        status: 'active',
        trackInventory: true,
      })
    }
    setError('')
  }, [isOpen, product, taxProfiles])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) { setError('Product name is required'); return }
    if (!form.sellingPriceRupees || isNaN(Number(form.sellingPriceRupees))) {
      setError('Valid selling price is required')
      return
    }
    if (!form.taxProfileId) { setError('Tax profile is required'); return }

    const input: CreateProductInput = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      sku: form.sku.trim() || undefined,
      hsnCode: form.hsnCode.trim() || undefined,
      taxProfileId: form.taxProfileId,
      sellingPrice: rupeesToPaise(Number(form.sellingPriceRupees)),
      costPrice: form.costPriceRupees ? rupeesToPaise(Number(form.costPriceRupees)) : undefined,
      status: form.status,
      trackInventory: form.trackInventory,
    }

    try {
      await onSave(input)
    } catch (err: any) {
      setError(err.message || 'Failed to save product')
    }
  }

  const set = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg mx-4 bg-white rounded-xl shadow-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-sq-200">
          <h2 className="text-[17px] font-bold text-sq-900">
            {product ? 'Edit Product' : 'Add Product'}
          </h2>
          <button onClick={onClose} className="text-sq-400 hover:text-sq-600">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {error && (
            <div className="bg-sq-red-light text-sq-red-dark text-[13px] rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <Label htmlFor="p-name" className="text-[13px] text-sq-700 mb-1 block">Product Name *</Label>
            <Input id="p-name" value={form.name} onChange={e => set('name', e.target.value)}
              placeholder="e.g., Floral Maxi Dress" className="h-9 text-[13px]" />
          </div>

          <div>
            <Label htmlFor="p-desc" className="text-[13px] text-sq-700 mb-1 block">Description</Label>
            <textarea id="p-desc" value={form.description} onChange={e => set('description', e.target.value)}
              placeholder="Product details..."
              className="w-full h-20 px-3 py-2 border border-sq-200 rounded-lg text-[13px] focus:border-brand-indigo outline-none resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="p-sku" className="text-[13px] text-sq-700 mb-1 block">SKU</Label>
              <Input id="p-sku" value={form.sku} onChange={e => set('sku', e.target.value)}
                placeholder="e.g., FMD-001" className="h-9 text-[13px]" />
            </div>
            <div>
              <Label htmlFor="p-hsn" className="text-[13px] text-sq-700 mb-1 block">HSN Code</Label>
              <Input id="p-hsn" value={form.hsnCode} onChange={e => set('hsnCode', e.target.value)}
                placeholder="e.g., 6203" className="h-9 text-[13px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="p-price" className="text-[13px] text-sq-700 mb-1 block">Selling Price (₹) *</Label>
              <Input id="p-price" type="number" step="0.01" min="0"
                value={form.sellingPriceRupees} onChange={e => set('sellingPriceRupees', e.target.value)}
                placeholder="1499" className="h-9 text-[13px]" />
            </div>
            <div>
              <Label htmlFor="p-cost" className="text-[13px] text-sq-700 mb-1 block">Cost Price (₹)</Label>
              <Input id="p-cost" type="number" step="0.01" min="0"
                value={form.costPriceRupees} onChange={e => set('costPriceRupees', e.target.value)}
                placeholder="800" className="h-9 text-[13px]" />
            </div>
          </div>

          <div>
            <Label className="text-[13px] text-sq-700 mb-1 block">Tax Profile *</Label>
            <select
              value={form.taxProfileId}
              onChange={e => set('taxProfileId', e.target.value)}
              className="w-full h-9 px-3 border border-sq-200 rounded-lg text-[13px] bg-white focus:border-brand-indigo outline-none"
            >
              {taxProfiles.length === 0 && <option value="">Loading...</option>}
              {taxProfiles.map(tp => (
                <option key={tp.id} value={tp.id}>{tp.name} ({(tp.rate / 100).toFixed(0)}%)</option>
              ))}
            </select>
          </div>

          <div>
            <Label className="text-[13px] text-sq-700 mb-1 block">Status</Label>
            <div className="flex gap-4">
              {STATUS_OPTIONS.map(opt => (
                <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="status" value={opt.value}
                    checked={form.status === opt.value}
                    onChange={() => set('status', opt.value)}
                    className="accent-brand-indigo" />
                  <span className="text-[13px] text-sq-700">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.trackInventory}
              onChange={e => set('trackInventory', e.target.checked)}
              className="accent-brand-indigo" />
            <span className="text-[13px] text-sq-700">Track inventory</span>
          </label>
        </form>

        {/* Footer */}
        <div className="flex gap-3 justify-end px-6 py-4 border-t border-sq-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}
            className="text-[13px] h-9">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            onClick={handleSubmit as any}
            className="bg-brand-indigo hover:bg-brand-indigo-hover text-white text-[13px] h-9"
          >
            {isSaving ? 'Saving…' : product ? 'Save Changes' : 'Add Product'}
          </Button>
        </div>
      </div>
    </div>
  )
}
