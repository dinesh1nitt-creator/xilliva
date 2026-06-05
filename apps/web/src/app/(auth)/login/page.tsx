'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  return (
    <div className="bg-white border border-sq-200 rounded-xl p-8 w-full max-w-sm">
      <div className="flex flex-col items-center mb-6">
        <div className="w-10 h-10 bg-sq-900 rounded-lg flex items-center justify-center mb-3">
          <span className="text-white font-bold text-[18px]">S</span>
        </div>
        <h1 className="font-bold text-[18px] text-sq-900">Squiggly</h1>
        <p className="text-[13px] text-sq-500 mt-1">Sign in to your account</p>
      </div>
      <form className="space-y-4" onSubmit={e => e.preventDefault()}>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] text-sq-700">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="h-9 text-[13px]" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[13px] text-sq-700">Password</Label>
          <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="h-9 text-[13px]" />
        </div>
        <Button type="submit" className="w-full bg-brand-indigo hover:bg-brand-indigo-hover text-white rounded-lg h-9 text-[13px] font-medium">
          Sign in
        </Button>
      </form>
      <p className="text-center text-[13px] text-sq-500 mt-4">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="text-brand-indigo font-medium hover:underline">Sign up</Link>
      </p>
    </div>
  )
}
