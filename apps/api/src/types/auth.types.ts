export interface JwtPayload {
  userId: string
  orgId: string
  email: string
  role: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  orgName: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: string
  orgId: string
  orgName: string
}
