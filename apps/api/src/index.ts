const Fastify = require('fastify')
const cors = require('@fastify/cors')
const jwt = require('@fastify/jwt')
const multipart = require('@fastify/multipart')
require('dotenv').config()

const app = Fastify({ logger: false })

app.register(cors, { origin: true })
app.register(jwt, { secret: process.env.JWT_SECRET || 'squiggly_jwt_secret_2024' })
app.register(multipart)

app.decorate('authenticate', async (request: any, reply: any) => {
  try {
    await request.jwtVerify()
  } catch {
    reply.status(401).send({ code: 1003, message: 'Unauthorized' })
  }
})

// ── v1 Modules ────────────────────────────────────────────────────────────────
app.register(require('./modules/auth/auth.routes'))
app.register(require('./modules/organization/organization.routes'))
app.register(require('./modules/products/products.routes'))
app.register(require('./modules/categories/categories.routes'))
app.register(require('./modules/inventory/inventory.routes'))
app.register(require('./modules/taxes/taxes.routes'))
app.register(require('./modules/discounts/discounts.routes'))
app.register(require('./modules/orders/orders.routes'))
app.register(require('./modules/customers/customers.routes'))
app.register(require('./modules/contacts/contacts.routes'))
app.register(require('./modules/invoices/invoices.routes'))
app.register(require('./modules/payments/payments.routes'))
app.register(require('./modules/links/links.routes'))
app.register(require('./modules/cart/cart.routes'))
app.register(require('./modules/orders/order.routes'))
app.register(require('./modules/payments/payment.routes'))
app.register(require('./modules/invoices/invoice.routes'))
app.register(require('./modules/tables/tables.routes'))
app.register(require('./modules/analytics/analytics.routes'))
app.register(require('./modules/inbox/inbox.routes'))
app.register(require('./modules/automation/automation.routes'))
app.register(require('./modules/broadcasts/broadcasts.routes'))
app.register(require('./modules/settings/settings.routes'))
app.register(require('./modules/storefront/storefront.routes'))

// ── Legacy routes (kept for backward compat) ──────────────────────────────────
app.register(require('./routes/checkout'))
app.register(require('./routes/delivery'))

app.get('/health', async () => ({ status: 'ok', version: 'v1', timestamp: new Date().toISOString() }))

const start = async () => {
  try {
    await app.listen({ port: Number(process.env.PORT) || 3001, host: '0.0.0.0' })
    console.log('🚀 Squiggly API running at http://localhost:3001')
    console.log('📋 Base URL: http://localhost:3001/api/v1')
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}

start()
