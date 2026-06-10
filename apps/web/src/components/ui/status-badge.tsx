import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, string> = {
  'Delivered':        'bg-sq-emerald-light text-sq-emerald-dark',
  'Active':           'bg-sq-emerald-light text-sq-emerald-dark',
  'Paid':             'bg-sq-emerald-light text-sq-emerald-dark',
  'In stock':         'bg-sq-emerald-light text-sq-emerald-dark',
  'Pending':          'bg-sq-amber-light text-sq-amber-dark',
  'Draft':            'bg-sq-amber-light text-sq-amber-dark',
  'Low stock':        'bg-sq-amber-light text-sq-amber-dark',
  'Confirmed':        'bg-[#DBEAFE] text-[#1E40AF]',
  'Awaiting Pickup':  'bg-brand-indigo-light text-brand-indigo',
  'Scheduled':        'bg-brand-indigo-light text-brand-indigo',
  'In Transit':       'bg-sq-purple-light text-[#5B21B6]',
  'Running':          'bg-sq-purple-light text-[#5B21B6]',
  'Cancelled':        'bg-sq-red-light text-sq-red-dark',
  'Failed':           'bg-sq-red-light text-sq-red-dark',
  'Out of stock':     'bg-sq-red-light text-sq-red-dark',
  'Refused':          'bg-sq-red-light text-sq-red-dark',
  'Out for Delivery': 'bg-sq-orange-light text-[#C2410C]',
  'Completed':        'bg-sq-100 text-sq-600',
  'Open':             'bg-sq-emerald-light text-sq-emerald-dark',
  'Resolved':         'bg-sq-100 text-sq-600',
}

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? 'bg-sq-100 text-sq-600'
  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-[20px] text-[12px] font-medium whitespace-nowrap',
      style,
      className
    )}>
      {status}
    </span>
  )
}
