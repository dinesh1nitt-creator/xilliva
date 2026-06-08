const { register, login, refresh } = require('./auth.service')

const prisma = require('../../lib/prisma')

jest.mock('../../lib/prisma')

const MOCK_USER = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  passwordHash: '',
  role: 'OWNER',
  organizations: [
    {
      role: 'OWNER',
      organization: { id: 'org-1', name: 'Test Org', slug: 'test-org' },
    },
  ],
}

const MOCK_ORG = {
  id: 'org-1',
  name: 'Test Org',
  slug: 'test-org',
  members: [{ user: { ...MOCK_USER } }],
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('register', () => {
  it('throws 409 if email already exists', async () => {
    prisma.user.findUnique.mockResolvedValue(MOCK_USER)
    await expect(
      register({ name: 'Test', email: 'test@example.com', password: 'password123', orgName: 'Org' })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('creates org and user and returns tokens', async () => {
    prisma.user.findUnique.mockResolvedValue(null)
    prisma.organization.findUnique.mockResolvedValue(null)
    prisma.organization.create.mockResolvedValue(MOCK_ORG)
    prisma.session.create.mockResolvedValue({})

    const result = await register({ name: 'Test User', email: 'new@example.com', password: 'password123', orgName: 'New Org' })

    expect(result.user.email).toBe('test@example.com')
    expect(result.tokens.accessToken).toBeDefined()
    expect(result.tokens.refreshToken).toBeDefined()
    expect(prisma.session.create).toHaveBeenCalledTimes(1)
  })
})

describe('login', () => {
  it('throws 401 for unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null)
    await expect(login({ email: 'nobody@example.com', password: 'pass' })).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 for wrong password', async () => {
    const bcrypt = require('bcrypt')
    const realHash = await bcrypt.hash('correct-password', 10)
    prisma.user.findUnique.mockResolvedValue({ ...MOCK_USER, passwordHash: realHash })
    await expect(login({ email: 'test@example.com', password: 'wrong-password' })).rejects.toMatchObject({ statusCode: 401 })
  })

  it('returns tokens and user on valid credentials', async () => {
    const bcrypt = require('bcrypt')
    const realHash = await bcrypt.hash('password123', 10)
    prisma.user.findUnique.mockResolvedValue({ ...MOCK_USER, passwordHash: realHash })
    prisma.user.update.mockResolvedValue({})
    prisma.session.create.mockResolvedValue({})

    const result = await login({ email: 'test@example.com', password: 'password123' })
    expect(result.user.orgId).toBe('org-1')
    expect(result.tokens.accessToken).toBeDefined()
  })
})

describe('refresh', () => {
  it('throws 401 for invalid refresh token', async () => {
    await expect(refresh('invalid.token.here')).rejects.toMatchObject({ statusCode: 401 })
  })
})
