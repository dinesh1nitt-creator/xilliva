const jwt = require('jsonwebtoken')
const { JwtPayload } = require('../types/auth.types')

const ACCESS_SECRET = process.env.JWT_SECRET || 'dev-access-secret'
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret'
const ACCESS_TTL = '30m'
const REFRESH_TTL = '7d'

function signAccessToken(payload: { userId: string; orgId: string; email: string; role: string }): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_TTL })
}

function signRefreshToken(payload: { userId: string; orgId: string }): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_TTL })
}

function verifyAccessToken(token: string): any {
  return jwt.verify(token, ACCESS_SECRET)
}

function verifyRefreshToken(token: string): any {
  return jwt.verify(token, REFRESH_SECRET)
}

module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken }
