const { success, error } = require('../../lib/response')
const { ERR } = require('../../lib/errors')
const { getTaxByHSN, getTaxBySAC, calculateTax } = require('../../lib/tax')

module.exports = async function taxesRoutes(app: any) {

  app.get('/api/v1/taxes/hsn/:hsnCode', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    const rate = getTaxByHSN(req.params.hsnCode)
    return reply.send(success({ hsnCode: req.params.hsnCode, taxRate: rate }))
  })

  app.get('/api/v1/taxes/sac/:sacCode', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    const rate = getTaxBySAC(req.params.sacCode)
    return reply.send(success({ sacCode: req.params.sacCode, taxRate: rate }))
  })

  app.post('/api/v1/taxes/calculate', { preHandler: [app.authenticate] }, async (req: any, reply: any) => {
    try {
      const { amount, taxRate, sellerState, buyerState } = req.body
      if (amount === undefined || taxRate === undefined) {
        return reply.status(400).send(error(ERR.VALIDATION, 'amount and taxRate are required'))
      }
      const result = calculateTax(Number(amount), Number(taxRate), sellerState, buyerState)
      return reply.send(success(result))
    } catch {
      return reply.status(500).send(error(ERR.INTERNAL, 'Tax calculation failed'))
    }
  })
}
