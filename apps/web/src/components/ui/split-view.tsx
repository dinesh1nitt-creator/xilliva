import { cn } from '@/lib/utils'

interface SplitViewProps {
  listPanel: React.ReactNode
  detailPanel: React.ReactNode
  hasSelection: boolean
  emptyIcon?: React.ReactNode
  emptyLabel?: string
  listWidth?: string
  detailWidth?: string
}

export function SplitView({
  listPanel,
  detailPanel,
  hasSelection,
  emptyIcon,
  emptyLabel = 'Select an item to view details',
  listWidth = '420px',
  detailWidth,
}: SplitViewProps) {
  return (
    <div className="flex flex-1 overflow-hidden h-full">
      <div
        className="flex flex-col border-r border-sq-200 overflow-hidden shrink-0"
        style={{ width: listWidth }}
      >
        {listPanel}
      </div>
      <div className={cn('flex flex-col overflow-auto', detailWidth ? '' : 'flex-1')}
           style={detailWidth ? { width: detailWidth } : undefined}>
        {hasSelection
          ? detailPanel
          : (
            <div className="flex flex-col items-center justify-center flex-1 gap-3 text-sq-400">
              {emptyIcon && <div className="text-sq-300">{emptyIcon}</div>}
              <span className="text-[14px]">{emptyLabel}</span>
            </div>
          )
        }
      </div>
    </div>
  )
}
