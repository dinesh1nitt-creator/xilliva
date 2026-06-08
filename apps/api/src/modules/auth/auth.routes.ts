const { registerHandler, loginHandler, refreshHandler, logoutHandler, meHandler } = require('./auth.controller')
const { authMiddleware } = require('../../lib/auth-middleware')

module.exports = async function authRoutes(app: any) {
  app.post('/api/v1/auth/register', registerHandler)
  app.post('/api/v1/auth/login', loginHandler)
  app.post('/api/v1/auth/refresh', refreshHandler)
  app.post('/api/v1/auth/logout', logoutHandler)
  app.get('/api/v1/auth/me', { preHandler: [authMiddleware] }, meHandler)
}
