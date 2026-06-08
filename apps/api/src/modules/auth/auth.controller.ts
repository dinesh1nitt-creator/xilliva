import type { FastifyRequest, FastifyReply } from 'fastify'
import type { RegisterInput, LoginInput } from '../../types/auth.types'

const { z } = require('zod')
const authService = require('./auth.service')
const { success, error } = require('../../lib/response')
const { ERR } = require('../../lib/errors')

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  orgName: z.string().min(1),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

async function registerHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send(error(ERR.VALIDATION, parsed.error.issues[0].message))
  }

  try {
    const result = await authService.register(parsed.data as RegisterInput)
    return reply.status(201).send(success(result))
  } catch (err: any) {
    const status = err.statusCode || 500
    return reply.status(status).send(error(status === 409 ? ERR.CONFLICT : ERR.INTERNAL, err.message))
  }
}

async function loginHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send(error(ERR.VALIDATION, parsed.error.issues[0].message))
  }

  try {
    const result = await authService.login(parsed.data as LoginInput)
    return reply.send(success(result))
  } catch (err: any) {
    const status = err.statusCode || 500
    return reply.status(status).send(error(status === 401 ? ERR.UNAUTHORIZED : ERR.INTERNAL, err.message))
  }
}

async function refreshHandler(req: FastifyRequest, reply: FastifyReply) {
  const body: any = req.body
  if (!body?.refreshToken) {
    return reply.status(400).send(error(ERR.VALIDATION, 'refreshToken is required'))
  }

  try {
    const tokens = await authService.refresh(body.refreshToken)
    return reply.send(success(tokens))
  } catch (err: any) {
    const status = err.statusCode || 500
    return reply.status(status).send(error(status === 401 ? ERR.UNAUTHORIZED : ERR.INTERNAL, err.message))
  }
}

async function logoutHandler(req: FastifyRequest, reply: FastifyReply) {
  const body: any = req.body
  if (body?.refreshToken) {
    await authService.logout(body.refreshToken).catch(() => {})
  }
  return reply.send(success(null, 'Logged out'))
}

async function meHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const prisma = require('../../lib/prisma')
    const user = await prisma.user.findUnique({
      where: { id: (req as any).user.userId },
      include: { organizations: { include: { organization: true } } },
    })
    if (!user) return reply.status(404).send(error(ERR.NOT_FOUND, 'User not found'))
    const { passwordHash: _ph, ...safe } = user
    return reply.send(success(safe))
  } catch (err: any) {
    return reply.status(500).send(error(ERR.INTERNAL, err.message))
  }
}

module.exports = { registerHandler, loginHandler, refreshHandler, logoutHandler, meHandler }
