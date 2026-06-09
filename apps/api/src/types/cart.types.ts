export interface AddToCartRequest {
  productId: string
  variantId?: string
  quantity: number
}

export interface CartItemResponse {
  id: string
  productId: string
  variantId?: string
  quantity: number
  product: {
    name: string
    sku?: string
    currentStock: number
  }
  priceAtAdd: number
  subtotal: number
}

export interface CartResponse {
  id: string
  items: CartItemResponse[]
  itemCount: number
  subtotal: number
  tax: number
  total: number
}

export interface CheckoutPhoneRequest {
  phone: string
  email?: string
}

export interface CheckoutPhoneResponse {
  sessionId: string
  status: string
  expiresAt: string
  otpCode?: string
}

export interface CheckoutVerifyOtpRequest {
  sessionId: string
  otpCode: string
}

export interface CheckoutAddressRequest {
  sessionId: string
  address: {
    street: string
    city: string
    state: string
    pincode: string
    country?: string
  }
}

export interface CheckoutConfirmRequest {
  sessionId: string
  idempotencyKey: string
}

export interface CheckoutConfirmResponse {
  orderId: string
  orderNumber: string
  phone: string
  total: number
  status: string
  items: Array<{
    productName: string
    quantity: number
    price: number
  }>
  createdAt: string
}
