const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function automationRoutes(app: any) {

  app.get('/api/v1/automation/rules', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const rules = await prisma.chatFlow.findMany({
        where: { tenantId: req.user.tenantId },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(rules))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/automation/rules', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { name, trigger, flow } = req.body
      if (!name || !trigger) return reply.status(400).send(error(ERR.VALIDATION, 'name and trigger are required'))
      const rule = await prisma.chatFlow.create({
        data: { tenantId: req.user.tenantId, name, trigger, flow: flow || {} }
      })
      return reply.status(201).send(success(rule))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/automation/rules/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const rule = await prisma.chatFlow.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!rule) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Rule')))
      return reply.send(success(rule))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/automation/rules/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.chatFlow.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Rule')))
      const { name, trigger, flow, isActive } = req.body
      const rule = await prisma.chatFlow.update({
        where: { id: req.params.id },
        data: {
          ...(name && { name }),
          ...(trigger && { trigger }),
          ...(flow !== undefined && { flow }),
          ...(isActive !== undefined && { isActive })
        }
      })
      return reply.send(success(rule))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/automation/rules/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.chatFlow.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Rule')))
      await prisma.chatFlow.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Rule deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/automation/rules/:id/toggle', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.chatFlow.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Rule')))
      const rule = await prisma.chatFlow.update({ where: { id: req.params.id }, data: { isActive: !existing.isActive } })
      return reply.send(success(rule))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
