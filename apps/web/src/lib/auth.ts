import { create } from 'zustand'

interface User {
  id: string
  email: string
  firstName: string
  role: string
}

interface Tenant {
  id: string
  name: string
  slug: string
}

interface AuthState {
  user: User | null
  tenant: Tenant | null
  token: string | null
  setAuth: (user: User, tenant: Tenant, token: string) => void
  clearAuth: () => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  tenant: null,
  token: null,

  setAuth: (user, tenant, token) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('tenant', JSON.stringify(tenant))
    }
    set({ user, tenant, token })
  },

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('tenant')
    }
    set({ user: null, tenant: null, token: null })
  },

  isAuthenticated: () => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('token')
    }
    return !!get().token
  }
}))

export function initAuth() {
  if (typeof window === 'undefined') return
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('user')
  const tenant = localStorage.getItem('tenant')
  if (token && user && tenant) {
    useAuthStore.getState().setAuth(JSON.parse(user), JSON.parse(tenant), token)
  }
}
