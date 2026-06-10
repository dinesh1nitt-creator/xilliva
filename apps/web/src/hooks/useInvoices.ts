'use client'

import { useState, useCallback } from 'react'
import api from '@/lib/api'
import type { ApiInvoice, ApiInvoicesListResponse } from '@/lib/types'

export type { ApiInvoice }

export function useInvoices() {
  const [invoices, setInvoices] = useState<ApiInvoice[]>([])
  const [selectedInvoice, setSelectedInvoice] = useState<ApiInvoice | null>(null)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchInvoices = useCallback(async (page = 1, search = '') => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (search) params.set('search', search)
      const { data } = await api.get<ApiInvoicesListResponse>(`/invoices?${params}`)
      setInvoices(data.invoices)
      setTotal(data.total)
      setPages(data.pages)
      setCurrentPage(page)
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load invoices')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const fetchInvoiceDetail = useCallback(async (invoiceId: string) => {
    try {
      const { data } = await api.get<ApiInvoice>(`/invoices/${invoiceId}`)
      setSelectedInvoice(data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load invoice')
    }
  }, [])

  return {
    invoices,
    selectedInvoice,
    total,
    pages,
    currentPage,
    isLoading,
    error,
    fetchInvoices,
    fetchInvoiceDetail,
    setSelectedInvoice,
  }
}
