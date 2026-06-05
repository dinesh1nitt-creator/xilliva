const prisma = require('../../lib/prisma')
const { success, error } = require('../../lib/response')
const { ERR, MSG } = require('../../lib/errors')

module.exports = async function discountsRoutes(app: any) {

  app.get('/api/v1/discounts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const discounts = await prisma.discount.findMany({
        where: { tenantId: req.user.tenantId },
        orderBy: { createdAt: 'desc' }
      })
      return reply.send(success(discounts))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/discounts', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { code, name, type, value, minOrderAmount, maxUses, startsAt, expiresAt, productIds, categoryIds } = req.body
      if (!code || !name || !type || value === undefined) {
        return reply.status(400).send(error(ERR.VALIDATION, 'code, name, type, value are required'))
      }
      const discount = await prisma.discount.create({
        data: {
          tenantId: req.user.tenantId, code, name, type, value: Number(value),
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
          maxUses: maxUses ? Number(maxUses) : null,
          startsAt: startsAt ? new Date(startsAt) : null,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          productIds: productIds || [],
          categoryIds: categoryIds || []
        }
      })
      return reply.status(201).send(success(discount))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.get('/api/v1/discounts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const discount = await prisma.discount.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!discount) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Discount')))
      return reply.send(success(discount))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.put('/api/v1/discounts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.discount.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Discount')))
      const d = req.body
      const discount = await prisma.discount.update({
        where: { id: req.params.id },
        data: {
          ...(d.name && { name: d.name }),
          ...(d.code && { code: d.code }),
          ...(d.type && { type: d.type }),
          ...(d.value !== undefined && { value: Number(d.value) }),
          ...(d.isActive !== undefined && { isActive: d.isActive }),
          ...(d.expiresAt !== undefined && { expiresAt: d.expiresAt ? new Date(d.expiresAt) : null })
        }
      })
      return reply.send(success(discount))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.delete('/api/v1/discounts/:id', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const existing = await prisma.discount.findFirst({ where: { id: req.params.id, tenantId: req.user.tenantId } })
      if (!existing) return reply.status(404).send(error(ERR.NOT_FOUND, MSG.NOT_FOUND('Discount')))
      await prisma.discount.delete({ where: { id: req.params.id } })
      return reply.send(success(null, 'Discount deleted'))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })

  app.post('/api/v1/discounts/validate', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { code, orderAmount } = req.body
      const now = new Date()
      const discount = await prisma.discount.findFirst({
        where: {
          tenantId: req.user.tenantId,
          code: { equals: code, mode: 'insensitive' },
          isActive: true,
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
          AND: [
            { OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
            { OR: [{ maxUses: null }, { usedCount: { lt: prisma.discount.fields?.maxUses } }] }
          ]
        }
      })

      if (!discount) {
        return reply.status(400).send(error(ERR.VALIDATION, 'Invalid or expired discount code'))
      }
      if (discount.minOrderAmount && orderAmount < discount.minOrderAmount) {
        return reply.status(400).send(error(ERR.VALIDATION, `Minimum order amount ₹${discount.minOrderAmount} required`))
      }

      const discountAmount = discount.type === 'PERCENTAGE'
        ? (orderAmount * discount.value) / 100
        : discount.value

      return reply.send(success({ discount, discountAmount }))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, MSG.INTERNAL))
    }
  })
}
