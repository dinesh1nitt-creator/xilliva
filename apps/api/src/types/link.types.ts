export interface CreateLinkRequest {
  name: string
  slug: string
  description?: string
  skinId: string
  productIds: string[]
  config?: Record<string, any>
}

export interface UpdateLinkRequest {
  name?: string
  slug?: string
  description?: string
  skinId?: string
  productIds?: string[]
  config?: Record<string, any>
}

export interface PublishLinkRequest {
  publish: boolean
}

export interface LinkResponse {
  id: string
  orgId: string
  name: string
  slug: string
  description?: string
  url: string
  status: 'draft' | 'published' | 'archived'
  publishedAt?: string
  skin: {
    id: string
    name: string
    displayName: string
  }
  products: Array<{
    id: string
    name: string
    sku?: string
    sellingPrice: number
    currentStock: number
    position: number
  }>
  analytics: {
    visits: number
    conversions: number
  }
  createdAt: string
  updatedAt: string
}

export interface SkinResponse {
  id: string
  name: string
  displayName: string
  description?: string
  minProducts: number
  maxProducts: number
}
