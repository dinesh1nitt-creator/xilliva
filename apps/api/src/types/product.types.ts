export interface CreateProductRequest {
  name: string
  description?: string
  sku?: string
  hsnCode?: string
  sacCode?: string
  taxProfileId: string
  sellingPrice: number
  comparePrice?: number
  costPrice?: number
  trackInventory?: boolean
  lowStockAlert?: number
  status?: 'active' | 'draft' | 'archived'
}

export interface UpdateProductRequest {
  name?: string
  description?: string
  sku?: string
  hsnCode?: string
  sacCode?: string
  taxProfileId?: string
  sellingPrice?: number
  comparePrice?: number
  costPrice?: number
  lowStockAlert?: number
  status?: 'active' | 'draft' | 'archived'
}

export interface CreateVariantRequest {
  name: string
  sku?: string
  sellingPrice?: number
}

export interface StockAdjustmentRequest {
  quantity: number
  reason: string
  type: 'stock_added' | 'stock_removed' | 'manual_adjustment'
}

export interface StockDecrementInput {
  productId: string
  variantId?: string
  orgId: string
  quantity: number
  orderId: string
}

export interface StockDecrementResult {
  success: boolean
  newStock?: number
  error?: string
}
