import { create } from 'zustand'
import api from './api'

export interface AuthUser {
  id: string
  email: string
  name: string
  orgId: string
  organization?: { id: string; slug: string; name: string }
}

interface AuthStore {
  user: AuthUser | null
  isLoading: boolean
  error: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => Promise<void>
  initializeAuth: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,

  clearError: () => set({ error: null }),

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const { data: response } = await api.post('/auth/login', { email, password })
      const { user, tokens } = response.data
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', tokens.accessToken)
        localStorage.setItem('refreshToken', tokens.refreshToken)
      }
      set({ user, isAuthenticated: true, isLoading: false })
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Login failed', isLoading: false })
      throw err
    }
  },

  register: async (email, password, name) => {
    set({ isLoading: true, error: null })
    try {
      const { data: response } = await api.post('/auth/register', { email, password, name, orgName: name })
      const { user, tokens } = response.data
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', tokens.accessToken)
        localStorage.setItem('refreshToken', tokens.refreshToken)
      }
      set({ user, isAuthenticated: true, isLoading: false })
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Registration failed', isLoading: false })
      throw err
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore — clear locally regardless
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    }
    set({ user: null, isAuthenticated: false })
  },

  initializeAuth: async () => {
    if (get().isAuthenticated) return
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('accessToken')
    if (!token) return
    set({ isLoading: true })
    try {
      const { data: response } = await api.get('/auth/me')
      const me = response.data
      const membership = me.organizations?.[0]
      const org = membership?.organization
      set({
        user: {
          id: me.id,
          email: me.email,
          name: me.name,
          orgId: membership?.organizationId ?? '',
          organization: org ? { id: org.id, slug: org.slug, name: org.name } : undefined,
        },
        isAuthenticated: true,
      })
    } catch {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    } finally {
      set({ isLoading: false })
    }
  },
}))
