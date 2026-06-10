'use client'

import { useState, useCallback } from 'react'
import api from '@/lib/api'

export interface TaxProfile {
  id: string
  name: string
  rate: number
}

export interface ProductVariant {
  id: string
  productId: string
  orgId: string
  name: string
  sku: string | null
  sellingPrice: number | null
  stock: number
  createdAt: string
}

export interface ApiProduct {
  id: string
  orgId: string
  name: string
  description: string | null
  sku: string | null
  hsnCode: string | null
  sacCode: string | null
  sellingPrice: number
  costPrice: number | null
  comparePrice: number | null
  taxProfileId: string
  taxProfile: TaxProfile
  imageUrl: string | null
  status: 'active' | 'inactive' | 'draft' | 'archived'
  currentStock: number
  trackInventory: boolean
  lowStockAlert: number
  createdAt: string
  updatedAt: string
  variants: ProductVariant[]
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

interface ProductsListResponse {
  products: ApiProduct[]
  pagination: Pagination
}

export interface CreateProductInput {
  name: string
  description?: string
  sku?: string
  hsnCode?: string
  sacCode?: string
  taxProfileId: string
  sellingPrice: number
  costPrice?: number
  trackInventory?: boolean
  status?: 'active' | 'draft'
}

export type UpdateProductInput = Partial<CreateProductInput> & { status?: string }

export function useProducts() {
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [selectedProduct, setSelectedProduct] = useState<ApiProduct | null>(null)
  const [taxProfiles, setTaxProfiles] = useState<TaxProfile[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 })
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async (page = 1, status = '') => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (status) params.set('status', status)
      const { data } = await api.get<ProductsListResponse>(`/products?${params}`)
      setProducts(data.products)
      setPagination(data.pagination)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load products')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const fetchTaxProfiles = useCallback(async () => {
    try {
      const { data } = await api.get<TaxProfile[]>('/tax-profiles')
      setTaxProfiles(data)
    } catch {
      // fallback to common GST rates if endpoint fails
      setTaxProfiles([
        { id: 'gst0', name: 'GST 0%', rate: 0 },
        { id: 'gst5', name: 'GST 5%', rate: 500 },
        { id: 'gst12', name: 'GST 12%', rate: 1200 },
        { id: 'gst18', name: 'GST 18%', rate: 1800 },
        { id: 'gst28', name: 'GST 28%', rate: 2800 },
      ])
    }
  }, [])

  const createProduct = useCallback(async (input: CreateProductInput): Promise<ApiProduct> => {
    setIsSaving(true)
    try {
      const { data } = await api.post<ApiProduct>('/products', input)
      setProducts(prev => [data, ...prev])
      return data
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to create product')
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateProduct = useCallback(async (productId: string, input: UpdateProductInput): Promise<ApiProduct> => {
    setIsSaving(true)
    try {
      const { data } = await api.put<ApiProduct>(`/products/${productId}`, input)
      setProducts(prev => prev.map(p => p.id === productId ? data : p))
      setSelectedProduct(data)
      return data
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to update product')
    } finally {
      setIsSaving(false)
    }
  }, [])

  const deleteProduct = useCallback(async (productId: string): Promise<void> => {
    setIsSaving(true)
    try {
      await api.delete(`/products/${productId}`)
      setProducts(prev => prev.filter(p => p.id !== productId))
      setSelectedProduct(null)
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to delete product')
    } finally {
      setIsSaving(false)
    }
  }, [])

  const adjustStock = useCallback(async (
    productId: string,
    quantity: number,
    reason: string,
    type: 'stock_added' | 'stock_removed' | 'manual_adjustment'
  ): Promise<void> => {
    setIsSaving(true)
    try {
      await api.post(`/products/${productId}/stock-adjustment`, { quantity, reason, type })
      // Optimistically update local stock
      const delta = type === 'stock_removed' ? -Math.abs(quantity) : Math.abs(quantity)
      setProducts(prev => prev.map(p =>
        p.id === productId ? { ...p, currentStock: Math.max(0, p.currentStock + delta) } : p
      ))
      if (selectedProduct?.id === productId) {
        setSelectedProduct(prev => prev ? { ...prev, currentStock: Math.max(0, prev.currentStock + delta) } : prev)
      }
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to adjust stock')
    } finally {
      setIsSaving(false)
    }
  }, [selectedProduct])

  const addVariant = useCallback(async (
    productId: string,
    variant: { name: string; sku?: string; sellingPrice?: number }
  ): Promise<ProductVariant> => {
    setIsSaving(true)
    try {
      const { data } = await api.post<ProductVariant>(`/products/${productId}/variants`, variant)
      setProducts(prev => prev.map(p =>
        p.id === productId ? { ...p, variants: [...(p.variants || []), data] } : p
      ))
      if (selectedProduct?.id === productId) {
        setSelectedProduct(prev => prev ? { ...prev, variants: [...(prev.variants || []), data] } : prev)
      }
      return data
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'Failed to add variant')
    } finally {
      setIsSaving(false)
    }
  }, [selectedProduct])

  return {
    products,
    selectedProduct,
    taxProfiles,
    pagination,
    isLoading,
    isSaving,
    error,
    fetchProducts,
    fetchTaxProfiles,
    createProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    addVariant,
    setSelectedProduct,
  }
}
