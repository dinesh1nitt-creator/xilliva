'use client'

import { useState, useCallback } from 'react'
import api from '@/lib/api'
import type { ApiOrder, ApiOrdersListResponse } from '@/lib/types'

export type { ApiOrder }

export function useOrders() {
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrders = useCallback(async (page = 1, search = '', status = '') => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      const { data } = await api.get<ApiOrdersListResponse>(`/orders?${params}`)
      setOrders(data.orders)
      setTotal(data.total)
      setPages(data.pages)
      setCurrentPage(page)
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load orders')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const fetchOrderDetail = useCallback(async (orderId: string) => {
    try {
      const { data } = await api.get<ApiOrder>(`/orders/${orderId}`)
      setSelectedOrder(data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load order')
    }
  }, [])

  const updateOrderStatus = useCallback(async (orderId: string, status: string) => {
    setIsSaving(true)
    try {
      const { data } = await api.patch<ApiOrder>(`/orders/${orderId}/status`, { status })
      setSelectedOrder(data)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: data.status, timeline: data.timeline } : o)))
      return data
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to update status')
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    orders,
    selectedOrder,
    total,
    pages,
    currentPage,
    isLoading,
    isSaving,
    error,
    fetchOrders,
    fetchOrderDetail,
    updateOrderStatus,
    setSelectedOrder,
  }
}
