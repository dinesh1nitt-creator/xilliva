const bcrypt = require('bcrypt')

const SALT_ROUNDS = 10

async function hash(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS)
}

async function verify(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed)
}

module.exports = { hash, verify }
