import { cn } from '@/lib/utils'

interface ChannelIconProps {
  channel: 'INSTAGRAM' | 'WHATSAPP' | string
  size?: number
  className?: string
}

export function ChannelIcon({ channel, size = 16, className }: ChannelIconProps) {
  const isIG = channel === 'INSTAGRAM'
  return (
    <span
      title={isIG ? 'Instagram' : 'WhatsApp'}
      style={{ width: size, height: size, fontSize: size * 0.55 }}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-bold shrink-0',
        isIG
          ? 'bg-[#fce4ec] text-sq-instagram'
          : 'bg-[#e8f5e9] text-sq-whatsapp',
        className
      )}
    >
      {isIG ? 'I' : 'W'}
    </span>
  )
}
