'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/auth'
import { Sidebar } from '@/components/sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { isAuthenticated, isLoading, initializeAuth } = useAuthStore()
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    initializeAuth().finally(() => setChecked(true))
  }, [])

  useEffect(() => {
    if (checked && !isLoading && !isAuthenticated) {
      router.replace('/login')
    }
  }, [checked, isLoading, isAuthenticated, router])

  if (!checked || isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-sq-100">
        <div className="text-center">
          <div className="w-10 h-10 bg-brand-indigo rounded-lg flex items-center justify-center mx-auto mb-3">
            <span className="text-white font-bold text-[18px]">X</span>
          </div>
          <p className="text-[13px] text-sq-500">Loading…</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="flex h-screen overflow-hidden bg-sq-100">
      <Sidebar />
      {children}
    </div>
  )
}
