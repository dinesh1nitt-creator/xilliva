const prisma = require('../lib/prisma')

// Automation flows: keyword triggers → auto-reply DMs, order alerts, comment replies
module.exports = async function automationRoutes(app: any) {

  // List flows
  app.get('/v1/automation', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const flows = await prisma.chatFlow.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send({ code: 0, data: flows })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Get single flow
  app.get('/v1/automation/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const flow = await prisma.chatFlow.findFirst({ where: { id, tenantId } })
      if (!flow) return reply.status(404).send({ code: 1002, error: 'Flow not found' })
      return reply.send({ code: 0, data: flow })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Create flow
  // flow JSON structure: { steps: [{ type: 'message'|'buyLink'|'condition', ... }] }
  app.post('/v1/automation', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { name, trigger, flow } = request.body

      if (!name || !trigger || !flow) return reply.status(400).send({ code: 1003, error: 'name, trigger, and flow are required' })

      const created = await prisma.chatFlow.create({
        data: { tenantId, name, trigger, flow, isActive: true }
      })
      return reply.status(201).send({ code: 0, data: created })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Update flow
  app.put('/v1/automation/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.chatFlow.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Flow not found' })

      const { name, trigger, flow } = request.body
      const data: any = {}
      if (name !== undefined) data.name = name
      if (trigger !== undefined) data.trigger = trigger
      if (flow !== undefined) data.flow = flow

      const updated = await prisma.chatFlow.update({ where: { id }, data })
      return reply.send({ code: 0, data: updated })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Toggle active/inactive
  app.put('/v1/automation/:id/toggle', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.chatFlow.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Flow not found' })
      const updated = await prisma.chatFlow.update({ where: { id }, data: { isActive: !existing.isActive } })
      return reply.send({ code: 0, data: updated })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Delete flow
  app.delete('/v1/automation/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const existing = await prisma.chatFlow.findFirst({ where: { id, tenantId } })
      if (!existing) return reply.status(404).send({ code: 1002, error: 'Flow not found' })
      await prisma.chatFlow.delete({ where: { id } })
      return reply.send({ code: 0, message: 'Flow deleted' })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })

  // Trigger flow manually (for testing / order event hooks)
  app.post('/v1/automation/:id/trigger', async (request: any, reply: any) => {
    try {
      await request.jwtVerify()
      const { tenantId } = request.user
      const { id } = request.params
      const { context } = request.body

      const flow = await prisma.chatFlow.findFirst({ where: { id, tenantId, isActive: true } })
      if (!flow) return reply.status(404).send({ code: 1002, error: 'Active flow not found' })

      // In production: enqueue to a job queue (Bull/BullMQ) for async execution
      // For now: return the flow definition so the caller can act on it
      return reply.send({ code: 0, data: { flowId: flow.id, name: flow.name, flow: flow.flow, context } })
    } catch (err) {
      return reply.status(500).send({ code: 500, error: String(err) })
    }
  })
}
