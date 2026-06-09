const { authMiddleware } = require('../../lib/auth-middleware')
const {
  getOrCreateCartHandler,
  addToCartHandler,
  removeFromCartHandler,
  clearCartHandler,
  checkoutPhoneHandler,
  checkoutVerifyOtpHandler,
  checkoutAddressHandler,
  checkoutConfirmHandler,
} = require('./cart.controller')

module.exports = async function cartRoutes(app: any) {
  app.get('/api/v1/cart', { preHandler: [authMiddleware] }, getOrCreateCartHandler)
  app.post('/api/v1/cart/:cartId/items', { preHandler: [authMiddleware] }, addToCartHandler)
  app.delete('/api/v1/cart/:cartId/items/:itemId', { preHandler: [authMiddleware] }, removeFromCartHandler)
  app.delete('/api/v1/cart/:cartId', { preHandler: [authMiddleware] }, clearCartHandler)

  app.post('/api/v1/checkout/:cartId/phone', { preHandler: [authMiddleware] }, checkoutPhoneHandler)
  app.post('/api/v1/checkout/verify-otp', { preHandler: [authMiddleware] }, checkoutVerifyOtpHandler)
  app.post('/api/v1/checkout/address', { preHandler: [authMiddleware] }, checkoutAddressHandler)
  app.post('/api/v1/checkout/confirm', { preHandler: [authMiddleware] }, checkoutConfirmHandler)
}
