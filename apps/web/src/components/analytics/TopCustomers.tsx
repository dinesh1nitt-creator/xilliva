'use client'

import { AvatarInitials } from '@/components/ui/avatar-initials'
import { SkeletonListItem } from '@/components/shared/SkeletonLoader'
import { EmptyState } from '@/components/shared/EmptyState'
import { formatPrice } from '@/lib/formatters'
import type { TopCustomer } from '@/lib/types'

interface TopCustomersProps {
  customers: TopCustomer[]
  isLoading?: boolean
}

export function TopCustomersCard({ customers, isLoading }: TopCustomersProps) {
  return (
    <div className="bg-white border border-sq-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[14px] font-semibold text-sq-900">Top Customers</p>
        <a href="/customers" className="text-[12px] text-brand-indigo hover:underline">View all →</a>
      </div>

      {isLoading ? (
        <>
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </>
      ) : customers.length === 0 ? (
        <EmptyState icon="👥" title="No customer data" description="Customer analytics will appear once orders come in." />
      ) : (
        customers.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2.5 py-2 border-b last:border-0">
            <span className="text-[11px] font-semibold text-brand-indigo w-5 shrink-0">#{i + 1}</span>
            <AvatarInitials name={c.name} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-sq-900 truncate">{c.name}</p>
              <p className="text-[11px] text-sq-500">{c.orderCount} orders</p>
            </div>
            <span className="text-[13px] font-semibold text-sq-900 shrink-0">
              {formatPrice(c.totalRevenue)}
            </span>
          </div>
        ))
      )}
    </div>
  )
}
