const { authMiddleware } = require('../../lib/auth-middleware')
const { createPaymentHandler, initiatePaymentHandler, getPaymentHandler, webhookPaymentHandler } = require('./payment.controller')

module.exports = async function paymentRoutes(app: any) {
  app.post('/api/v1/payments', { preHandler: [authMiddleware] }, createPaymentHandler)
  app.post('/api/v1/payments/:paymentId/initiate', { preHandler: [authMiddleware] }, initiatePaymentHandler)
  app.get('/api/v1/payments/:paymentId', { preHandler: [authMiddleware] }, getPaymentHandler)
  app.post('/webhooks/payments', webhookPaymentHandler)
}
