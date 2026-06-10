'use client'

import { CheckCircle2, Circle, XCircle } from 'lucide-react'
import { getTimelineStepStatus, getTimelineItemForStep } from '@/lib/orderHelpers'
import type { ApiOrder } from '@/lib/types'

const TIMELINE_STEPS = [
  { status: 'created',    label: 'Order Placed' },
  { status: 'confirmed',  label: 'Confirmed' },
  { status: 'processing', label: 'Awaiting Pickup' },
  { status: 'shipped',    label: 'Shipped / In Transit' },
  { status: 'delivered',  label: 'Delivered' },
]

export function OrderTimeline({ order }: { order: ApiOrder }) {
  const isCancelled = order.status === 'cancelled'

  return (
    <div className="border border-sq-200 rounded-xl p-4">
      <p className="text-[13px] font-semibold text-sq-900 mb-3">Order Timeline</p>

      {isCancelled && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-sq-red-light rounded-lg">
          <XCircle size={14} className="text-sq-red-dark shrink-0" />
          <span className="text-[12px] text-sq-red-dark font-medium">Order was cancelled</span>
        </div>
      )}

      <div className="relative pl-5">
        {TIMELINE_STEPS.map((step, idx) => {
          const stepStatus = getTimelineStepStatus(order.status, step.status)
          const item = getTimelineItemForStep(order, step.status)
          const isCompleted = stepStatus === 'completed'
          const isCurrent = stepStatus === 'current'
          const isLast = idx === TIMELINE_STEPS.length - 1

          return (
            <div key={step.status} className="relative mb-4 last:mb-0">
              {/* connector line */}
              {!isLast && (
                <span
                  className={`absolute left-[-15px] top-4 w-0.5 bg-sq-200`}
                  style={{ height: 'calc(100% + 4px)' }}
                />
              )}
              {/* dot */}
              <span className={`absolute left-[-18px] top-1 w-2.5 h-2.5 rounded-full flex items-center justify-center ${
                isCompleted || isCurrent
                  ? 'bg-sq-emerald'
                  : 'bg-sq-200 border-2 border-sq-300'
              }`} />

              <p className={`text-[13px] font-medium ${
                isCompleted || isCurrent ? 'text-sq-900' : 'text-sq-400'
              }`}>
                {step.label}
              </p>

              {item ? (
                <>
                  <p className="text-[11px] text-sq-400">
                    {new Date(item.createdAt).toLocaleString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                  {item.reason && (
                    <p className="text-[12px] text-sq-500">{item.reason}</p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-sq-300">—</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
