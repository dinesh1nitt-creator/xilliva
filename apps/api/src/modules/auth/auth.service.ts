const prisma = require('../../lib/prisma')
const { hash, verify } = require('../../lib/password')
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../lib/jwt')

import type { RegisterInput, LoginInput, AuthTokens, AuthUser } from '../../types/auth.types'

async function register(input: RegisterInput): Promise<{ user: AuthUser; tokens: AuthTokens }> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })
  if (existing) {
    const err: any = new Error('Email already registered')
    err.statusCode = 409
    throw err
  }

  let baseSlug = input.orgName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  let slug = baseSlug
  let attempt = 0
  while (await prisma.organization.findUnique({ where: { slug } })) {
    attempt++
    slug = `${baseSlug}-${attempt}`
  }

  const passwordHash = await hash(input.password)

  const org = await prisma.organization.create({
    data: {
      name: input.orgName,
      slug,
      members: {
        create: {
          role: 'OWNER',
          user: {
            create: {
              name: input.name,
              email: input.email,
              passwordHash,
              role: 'OWNER',
            },
          },
        },
      },
    },
    include: { members: { include: { user: true } } },
  })

  const user = org.members[0].user

  const tokens = await _issueTokens(user.id, org.id, user.email, user.role)

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, orgId: org.id, orgName: org.name },
    tokens,
  }
}

async function login(input: LoginInput): Promise<{ user: AuthUser; tokens: AuthTokens }> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: { organizations: { include: { organization: true } } },
  })

  if (!user || !(await verify(input.password, user.passwordHash))) {
    const err: any = new Error('Invalid email or password')
    err.statusCode = 401
    throw err
  }

  const membership = user.organizations[0]
  if (!membership) {
    const err: any = new Error('No organization found for user')
    err.statusCode = 403
    throw err
  }

  const org = membership.organization
  const tokens = await _issueTokens(user.id, org.id, user.email, user.role)

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, orgId: org.id, orgName: org.name },
    tokens,
  }
}

async function refresh(refreshToken: string): Promise<AuthTokens> {
  let payload: any
  try {
    payload = verifyRefreshToken(refreshToken)
  } catch {
    const err: any = new Error('Refresh token expired or invalid')
    err.statusCode = 401
    throw err
  }

  const session = await prisma.session.findUnique({ where: { refreshToken } })
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    const err: any = new Error('Session not found or revoked')
    err.statusCode = 401
    throw err
  }

  await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } })

  const user = await prisma.user.findUnique({ where: { id: payload.userId } })
  if (!user) {
    const err: any = new Error('User not found')
    err.statusCode = 401
    throw err
  }

  return _issueTokens(user.id, payload.orgId, user.email, user.role)
}

async function logout(refreshToken: string): Promise<void> {
  await prisma.session.updateMany({
    where: { refreshToken },
    data: { revokedAt: new Date() },
  })
}

async function _issueTokens(userId: string, orgId: string, email: string, role: string): Promise<AuthTokens> {
  const accessToken = signAccessToken({ userId, orgId, email, role })
  const rawRefresh = signRefreshToken({ userId, orgId })

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7)

  await prisma.session.create({
    data: { userId, refreshToken: rawRefresh, expiresAt },
  })

  return { accessToken, refreshToken: rawRefresh }
}

module.exports = { register, login, refresh, logout }
