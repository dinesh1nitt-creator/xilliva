'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ApiProduct } from '@/hooks/useProducts'

interface StockModalProps {
  isOpen: boolean
  onClose: () => void
  onAdjust: (quantity: number, reason: string, type: 'stock_added' | 'stock_removed' | 'manual_adjustment') => Promise<void>
  product: ApiProduct | null
  isSaving?: boolean
}

const REASON_OPTIONS = [
  { label: 'Stock received',  type: 'stock_added' as const,      reason: 'Stock received' },
  { label: 'Return / refund', type: 'stock_added' as const,      reason: 'Return/refund' },
  { label: 'Sale',            type: 'stock_removed' as const,    reason: 'Manual sale' },
  { label: 'Damage / loss',   type: 'stock_removed' as const,    reason: 'Damage/loss' },
  { label: 'Inventory count', type: 'manual_adjustment' as const, reason: 'Inventory count' },
]

export function StockModal({ isOpen, onClose, onAdjust, product, isSaving }: StockModalProps) {
  const [quantity, setQuantity] = useState('')
  const [reasonIdx, setReasonIdx] = useState(0)
  const [error, setError] = useState('')

  if (!isOpen || !product) return null

  const selected = REASON_OPTIONS[reasonIdx]
  const qty = parseInt(quantity, 10)
  const isRemoval = selected.type === 'stock_removed'
  const newStock = !isNaN(qty)
    ? Math.max(0, product.currentStock + (isRemoval ? -Math.abs(qty) : Math.abs(qty)))
    : product.currentStock

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!quantity || isNaN(qty) || qty <= 0) {
      setError('Enter a valid quantity (positive number)')
      return
    }
    try {
      const finalQty = isRemoval ? Math.abs(qty) : Math.abs(qty)
      await onAdjust(finalQty, selected.reason, selected.type)
      setQuantity('')
      setReasonIdx(0)
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to adjust stock')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm mx-4 bg-white rounded-xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-sq-200">
          <h2 className="text-[15px] font-bold text-sq-900">Adjust Stock</h2>
          <button onClick={onClose} className="text-sq-400 hover:text-sq-600"><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          <div className="bg-sq-50 rounded-lg px-4 py-3 flex justify-between text-[13px]">
            <span className="text-sq-600">{product.name}</span>
            <span className="font-bold text-sq-900">Current: {product.currentStock}</span>
          </div>

          {error && (
            <div className="bg-sq-red-light text-sq-red-dark text-[13px] rounded-lg px-3 py-2">{error}</div>
          )}

          <div>
            <Label className="text-[13px] text-sq-700 mb-1 block">Reason</Label>
            <select
              value={reasonIdx}
              onChange={e => setReasonIdx(Number(e.target.value))}
              className="w-full h-9 px-3 border border-sq-200 rounded-lg text-[13px] bg-white focus:border-brand-indigo outline-none"
            >
              {REASON_OPTIONS.map((r, i) => (
                <option key={i} value={i}>{r.label}</option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="s-qty" className="text-[13px] text-sq-700 mb-1 block">
              Quantity {isRemoval ? '(to remove)' : '(to add)'}
            </Label>
            <Input
              id="s-qty"
              type="number"
              min="1"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              placeholder="e.g., 10"
              className="h-9 text-[13px]"
            />
          </div>

          {quantity && !isNaN(qty) && qty > 0 && (
            <div className="bg-brand-indigo-light rounded-lg px-4 py-2 text-[13px] flex justify-between">
              <span className="text-sq-600">New stock level</span>
              <span className="font-bold text-brand-indigo">{newStock} units</span>
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving} className="h-9 text-[13px]">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-brand-indigo hover:bg-brand-indigo-hover text-white h-9 text-[13px]"
            >
              {isSaving ? 'Adjusting…' : 'Adjust Stock'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
