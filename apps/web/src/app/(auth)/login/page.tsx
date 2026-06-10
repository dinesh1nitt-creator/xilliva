'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading, error, clearError } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    clearError()
    if (!email || !password) {
      setLocalError('Please fill in all fields')
      return
    }
    try {
      await login(email, password)
      router.replace('/')
    } catch {
      // error already set in store
    }
  }

  const displayError = localError || error

  return (
    <div className="bg-white border border-sq-200 rounded-xl p-8 w-full max-w-sm">
      <div className="flex flex-col items-center mb-6">
        <div className="w-10 h-10 bg-brand-indigo rounded-lg flex items-center justify-center mb-3">
          <span className="text-white font-bold text-[18px]">X</span>
        </div>
        <h1 className="font-bold text-[18px] text-sq-900">Xilliva</h1>
        <p className="text-[13px] text-sq-500 mt-1">Sign in to your account</p>
      </div>

      {displayError && (
        <div className="mb-4 rounded-lg border border-sq-red-light bg-sq-red-light px-3 py-2 text-[13px] text-sq-red-dark">
          {displayError}
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] text-sq-700">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setLocalError('') }}
            disabled={isLoading}
            className="h-9 text-[13px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[13px] text-sq-700">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => { setPassword(e.target.value); setLocalError('') }}
            disabled={isLoading}
            className="h-9 text-[13px]"
          />
        </div>
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-brand-indigo hover:bg-brand-indigo-hover text-white rounded-lg h-9 text-[13px] font-medium"
        >
          {isLoading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="text-center text-[13px] text-sq-500 mt-4">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="text-brand-indigo font-medium hover:underline">Sign up</Link>
      </p>
    </div>
  )
}
