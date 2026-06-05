export const ERR = {
  VALIDATION: 1001,
  NOT_FOUND: 1002,
  UNAUTHORIZED: 1003,
  FORBIDDEN: 1004,
  CONFLICT: 1005,
  INTERNAL: 5000
}

export const MSG = {
  NOT_FOUND: (resource: string) => `${resource} not found`,
  UNAUTHORIZED: 'Unauthorized',
  FORBIDDEN: 'Forbidden',
  INTERNAL: 'Internal server error'
}
