export interface CreatePaymentRequest {
  orderId: string
}

export interface InitiatePaymentRequest {
  paymentId: string
}

export interface PaymentGatewayResponse {
  gatewayPaymentId: string
  status: 'authorized' | 'captured' | 'failed'
  amount: number
  errorCode?: string
  errorMessage?: string
  metadata?: Record<string, any>
}

export interface PaymentWebhookPayload {
  gatewayPaymentId: string
  status: 'authorized' | 'captured' | 'failed'
  amount: number
  metadata?: Record<string, any>
}

export interface PaymentResponse {
  id: string
  orderId: string
  amount: number
  status: string
  gatewayPaymentId: string | null
  authorizedAt: string | null
  capturedAt: string | null
  failedAt: string | null
  createdAt: string
}
