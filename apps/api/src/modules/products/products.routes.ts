const { authMiddleware } = require('../../lib/auth-middleware')
const prisma = require('../../lib/prisma')
const {
  createProductHandler,
  listProductsHandler,
  getProductHandler,
  updateProductHandler,
  createVariantHandler,
  getInventoryHistoryHandler,
  adjustStockHandler,
} = require('./product.controller')

module.exports = async function productRoutes(app: any) {
  app.post('/api/v1/products', { preHandler: [authMiddleware] }, createProductHandler)
  app.get('/api/v1/products', { preHandler: [authMiddleware] }, listProductsHandler)
  app.get('/api/v1/products/:productId', { preHandler: [authMiddleware] }, getProductHandler)
  app.put('/api/v1/products/:productId', { preHandler: [authMiddleware] }, updateProductHandler)
  app.post('/api/v1/products/:productId/variants', { preHandler: [authMiddleware] }, createVariantHandler)
  app.get('/api/v1/products/:productId/inventory-history', { preHandler: [authMiddleware] }, getInventoryHistoryHandler)
  app.post('/api/v1/products/:productId/stock-adjustment', { preHandler: [authMiddleware] }, adjustStockHandler)

  app.get('/api/v1/tax-profiles', { preHandler: [authMiddleware] }, async (_req: any, reply: any) => {
    const profiles = await prisma.taxProfile.findMany({ orderBy: { rate: 'asc' } })
    return reply.send(profiles)
  })
}
