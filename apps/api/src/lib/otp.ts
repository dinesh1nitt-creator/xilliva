const prisma = require('./prisma')

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function storeOTP(
  phone: string,
  otp: string,
  tenantId: string
): Promise<void> {
  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10)
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000)

  // Invalidate previous OTPs for this phone+tenant
  await prisma.oTPVerification.updateMany({
    where: { phone, tenantId, verified: false },
    data: { verified: true }
  })

  await prisma.oTPVerification.create({
    data: { phone, otp, tenantId, expiresAt }
  })

  // In dev — log to console. Replace with SMS gateway after domain setup.
  console.log(`[OTP] phone=${phone} tenant=${tenantId} otp=${otp}`)
}

export async function verifyOTP(
  phone: string,
  otp: string,
  tenantId: string
): Promise<boolean> {
  const record = await prisma.oTPVerification.findFirst({
    where: {
      phone,
      otp,
      tenantId,
      verified: false,
      expiresAt: { gt: new Date() }
    }
  })

  if (!record) return false

  await prisma.oTPVerification.update({
    where: { id: record.id },
    data: { verified: true }
  })

  return true
}
