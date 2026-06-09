const { authMiddleware } = require('../../lib/auth-middleware')
const {
  getSkinsHandler,
  createLinkHandler,
  getLinkHandler,
  listLinksHandler,
  updateLinkHandler,
  publishLinkHandler,
  deleteLinkHandler,
} = require('./link.controller')

module.exports = async function linkRoutes(app: any) {
  // Public — no auth needed
  app.get('/api/v1/skins', getSkinsHandler)

  // Protected — org-scoped
  app.post('/api/v1/links', { preHandler: [authMiddleware] }, createLinkHandler)
  app.get('/api/v1/links', { preHandler: [authMiddleware] }, listLinksHandler)
  app.get('/api/v1/links/:linkId', { preHandler: [authMiddleware] }, getLinkHandler)
  app.put('/api/v1/links/:linkId', { preHandler: [authMiddleware] }, updateLinkHandler)
  app.post('/api/v1/links/:linkId/publish', { preHandler: [authMiddleware] }, publishLinkHandler)
  app.delete('/api/v1/links/:linkId', { preHandler: [authMiddleware] }, deleteLinkHandler)
}
