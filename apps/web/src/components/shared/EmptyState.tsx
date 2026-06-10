'use client'

interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
  className?: string
}

export function EmptyState({ icon = '📊', title, description, action, className }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-10 px-4 text-center ${className ?? ''}`}>
      <span className="text-[36px] mb-3">{icon}</span>
      <p className="text-[14px] font-semibold text-sq-700">{title}</p>
      {description && <p className="text-[13px] text-sq-400 mt-1 max-w-xs">{description}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-4 py-2 bg-brand-indigo text-white rounded-lg text-[13px] font-medium hover:bg-brand-indigo-hover transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
