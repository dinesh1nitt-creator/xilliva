'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  House, MessageSquare, Users, Package, Link2,
  ShoppingBag, Wallet, Megaphone, Settings, LogOut, FileText,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/lib/auth'
import { getInitials } from '@/lib/utils'

const NAV = [
  { label: 'Home',       href: '/',          icon: House       },
  { label: 'Inbox',      href: '/inbox',      icon: MessageSquare, badge: 13 },
  { label: 'Customers',  href: '/customers',  icon: Users       },
  { label: 'Products',   href: '/products',   icon: Package     },
  { label: 'Buy Links',  href: '/buy-links',  icon: Link2       },
  { label: 'Orders',     href: '/orders',     icon: ShoppingBag },
  { label: 'Invoices',   href: '/invoices',   icon: FileText    },
  { label: 'Money',      href: '/money',      icon: Wallet      },
  { label: 'Campaigns',  href: '/campaigns',  icon: Megaphone   },
  { label: 'Settings',   href: '/settings',   icon: Settings    },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()

  const handleLogout = async () => {
    await logout()
    router.replace('/login')
  }

  const orgName = user?.organization?.name ?? user?.name ?? 'Your Store'
  const initials = getInitials(orgName)

  return (
    <aside className="flex flex-col h-full w-[210px] shrink-0 bg-white border-r border-sq-200 overflow-hidden">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-sq-100">
        <div className="w-7 h-7 bg-brand-indigo rounded-md flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-[13px]">X</span>
        </div>
        <span className="font-bold text-[15px] text-sq-900 tracking-tight">Xilliva</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ label, href, icon: Icon, badge }) => {
          const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] transition-all duration-150',
                isActive
                  ? 'bg-brand-indigo-light text-brand-indigo font-semibold'
                  : 'text-sq-600 hover:text-sq-800 hover:bg-sq-50'
              )}
            >
              <Icon
                size={15}
                className={cn(isActive ? 'text-brand-indigo' : 'text-sq-400')}
              />
              <span className="flex-1">{label}</span>
              {badge && (
                <span className="bg-brand-indigo text-white text-[10px] rounded-full px-1.5 py-0.5 leading-none font-medium">
                  {badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="border-t border-sq-100 p-3 space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-brand-indigo-light text-brand-indigo font-semibold text-[11px] flex items-center justify-center">
              {initials}
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-sq-800 truncate">{orgName}</p>
            <p className="text-[11px] text-sq-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-1.5 h-8 rounded-lg border border-sq-200 text-[12px] text-sq-600 hover:bg-sq-50 transition-colors"
        >
          <LogOut size={13} />
          Logout
        </button>
      </div>
    </aside>
  )
}
