import type { FastifyRequest, FastifyReply } from 'fastify'

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      userId: string
      orgId: string
      email: string
      role: string
    }
  }
}

const { verifyAccessToken } = require('./jwt')
const { error } = require('./response')
const { ERR } = require('./errors')

async function authMiddleware(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return reply.status(401).send(error(ERR.UNAUTHORIZED, 'Missing or invalid authorization header'))
  }

  const token = header.slice(7)
  try {
    const payload = verifyAccessToken(token)
    req.user = {
      userId: payload.userId,
      orgId: payload.orgId,
      email: payload.email,
      role: payload.role,
    }
  } catch {
    return reply.status(401).send(error(ERR.UNAUTHORIZED, 'Token expired or invalid'))
  }
}

module.exports = { authMiddleware }
