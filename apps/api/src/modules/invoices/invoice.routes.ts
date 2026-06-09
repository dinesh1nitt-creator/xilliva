const { authMiddleware } = require('../../lib/auth-middleware')
const { generateInvoiceHandler, getInvoiceHandler, listInvoicesHandler } = require('./invoice.controller')

module.exports = async function invoiceRoutes(app: any) {
  app.post('/api/v1/invoices/generate', { preHandler: [authMiddleware] }, generateInvoiceHandler)
  app.get('/api/v1/invoices', { preHandler: [authMiddleware] }, listInvoicesHandler)
  app.get('/api/v1/invoices/:invoiceId', { preHandler: [authMiddleware] }, getInvoiceHandler)
}
