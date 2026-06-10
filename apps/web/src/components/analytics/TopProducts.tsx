'use client'

import { SkeletonListItem } from '@/components/shared/SkeletonLoader'
import { EmptyState } from '@/components/shared/EmptyState'
import { formatPrice } from '@/lib/formatters'
import type { TopProduct } from '@/lib/types'

interface TopProductsProps {
  products: TopProduct[]
  isLoading?: boolean
}

export function TopProductsCard({ products, isLoading }: TopProductsProps) {
  return (
    <div className="bg-white border border-sq-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[14px] font-semibold text-sq-900">Top Selling Products</p>
        <a href="/products" className="text-[12px] text-brand-indigo hover:underline">View all →</a>
      </div>

      {isLoading ? (
        <>
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </>
      ) : products.length === 0 ? (
        <EmptyState icon="📦" title="No products data" description="Add products and start selling to see top performers." />
      ) : (
        products.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2.5 py-2 border-b last:border-0">
            <span className="text-[11px] font-semibold text-brand-indigo w-5 shrink-0">#{i + 1}</span>
            <div className="w-8 h-8 rounded-lg bg-sq-100 shrink-0 flex items-center justify-center text-[10px] text-sq-400">
              📦
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-sq-900 truncate">{p.name}</p>
              <p className="text-[11px] text-sq-500">{p.units} units sold</p>
            </div>
            <span className="text-[13px] font-semibold text-sq-900 shrink-0">
              {formatPrice(p.revenue)}
            </span>
          </div>
        ))
      )}
    </div>
  )
}
