const { authMiddleware } = require('../../lib/auth-middleware')
const { getOrderHandler, getOrderByNumberHandler, listOrdersHandler, updateOrderStatusHandler } = require('./order.controller')

module.exports = async function orderRoutes(app: any) {
  app.get('/api/v1/orders', { preHandler: [authMiddleware] }, listOrdersHandler)
  app.get('/api/v1/orders/number/:orderNumber', { preHandler: [authMiddleware] }, getOrderByNumberHandler)
  app.get('/api/v1/orders/:orderId', { preHandler: [authMiddleware] }, getOrderHandler)
  app.patch('/api/v1/orders/:orderId/status', { preHandler: [authMiddleware] }, updateOrderStatusHandler)
}
