import { cn, getInitials } from '@/lib/utils'

const SIZE_CLASSES = {
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-8 h-8 text-[11px]',
  lg: 'w-10 h-10 text-[13px]',
}

function colorForName(name: string): string {
  const ch = (name || 'A')[0].toUpperCase()
  if ('AB'.includes(ch)) return 'bg-brand-indigo-light text-brand-indigo'
  if ('CD'.includes(ch)) return 'bg-sq-amber-light text-sq-amber-dark'
  if ('EFG'.includes(ch)) return 'bg-sq-emerald-light text-sq-emerald-dark'
  if ('HIJK'.includes(ch)) return 'bg-sq-purple-light text-[#5B21B6]'
  if ('LM'.includes(ch)) return 'bg-sq-red-light text-sq-red-dark'
  if ('NOP'.includes(ch)) return 'bg-[#FDF2F8] text-[#9D174D]'
  if ('QRS'.includes(ch)) return 'bg-[#ECFDF5] text-sq-emerald-dark'
  return 'bg-[#EFF6FF] text-[#1E40AF]'
}

interface AvatarInitialsProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function AvatarInitials({ name, size = 'md', className }: AvatarInitialsProps) {
  return (
    <span className={cn(
      'inline-flex items-center justify-center rounded-full font-semibold shrink-0',
      SIZE_CLASSES[size],
      colorForName(name),
      className
    )}>
      {getInitials(name)}
    </span>
  )
}
