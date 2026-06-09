export interface PaymentResult {
  gatewayPaymentId: string
  status: 'authorized' | 'captured' | 'failed'
  amount: number
  errorCode?: string
  errorMessage?: string
  metadata?: Record<string, any>
}

export interface WebhookResult {
  gatewayPaymentId: string
  status: 'authorized' | 'captured' | 'failed'
  amount: number
  metadata?: Record<string, any>
}

export interface IPaymentGateway {
  name: string
  initiatePayment(amount: number, orderId: string): Promise<PaymentResult>
  handleWebhook(payload: any): Promise<WebhookResult>
}

export class MockPaymentGateway implements IPaymentGateway {
  name = 'MockPaymentGateway'

  async initiatePayment(amount: number, _orderId: string): Promise<PaymentResult> {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const gatewayPaymentId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    console.log(`[MockPaymentGateway] Payment initiated: ${gatewayPaymentId}`)
    return {
      gatewayPaymentId,
      status: 'captured',
      amount,
      metadata: { simulatedAt: new Date().toISOString() },
    }
  }

  async handleWebhook(payload: any): Promise<WebhookResult> {
    return {
      gatewayPaymentId: payload.gatewayPaymentId,
      status: payload.status || 'captured',
      amount: payload.amount,
    }
  }
}
