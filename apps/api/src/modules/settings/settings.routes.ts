const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function settingsRoutes(app: any) {

  app.get('/api/v1/settings', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const tenant = await prisma.tenant.findUnique({ where: { id: req.user.tenantId } })
      if (!tenant) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Settings')))
      return reply.send(success(tenant))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/settings', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const allowed = ['name', 'phone', 'logo', 'currency', 'timezone', 'city', 'state', 'pincode', 'address', 'gstin', 'pan', 'businessType']
      const data: any = {}
      for (const key of allowed) {
        if (req.body[key] !== undefined) data[key] = req.body[key]
      }
      const tenant = await prisma.tenant.update({ where: { id: req.user.tenantId }, data })
      return reply.send(success(tenant))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/settings/integrations', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({
      whatsapp: { connected: false, phone: null },
      instagram: { connected: false, handle: null },
      cashfree: { connected: !!(process.env.CASHFREE_APP_ID && process.env.CASHFREE_APP_ID !== 'TEST_APP_ID_PLACEHOLDER') },
      porter: { connected: false, status: 'coming_soon' }
    }))
  })

  app.put('/api/v1/settings/integrations/:service', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    return reply.send(success({ service: req.params.service, status: 'Integration saved (stub)' }))
  })
}
