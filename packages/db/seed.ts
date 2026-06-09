import { PrismaClient } from '@prisma/client'
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ── Skins (system-level, predefined) ──────────────────────────────────────────
  const skinsData = [
    { name: 'single_product',   displayName: 'Single Product',   description: 'Display one product prominently',      minProducts: 1, maxProducts: 1    },
    { name: 'product_showcase', displayName: 'Product Showcase', description: '2-4 products in grid layout',          minProducts: 2, maxProducts: 4    },
    { name: 'menu',             displayName: 'Menu',             description: 'Many items in list (restaurants)',      minProducts: 1, maxProducts: 1000 },
    { name: 'catalog',          displayName: 'Catalog',          description: 'Many items in grid (ecommerce)',        minProducts: 1, maxProducts: 1000 },
    { name: 'pos',              displayName: 'POS',              description: 'POS-style quick add (retail/counter)',  minProducts: 1, maxProducts: 1000 },
  ]
  for (const skin of skinsData) {
    await prisma.skin.upsert({ where: { name: skin.name }, update: {}, create: skin })
  }
  console.log('  ✓ Skins (single_product, product_showcase, menu, catalog, pos)')

  // ── Tax Profiles (required for Product creation) ─────────────────────────────
  const taxProfiles = [
    { name: 'GST 0%', rate: 0 },
    { name: 'GST 5%', rate: 500 },
    { name: 'GST 12%', rate: 1200 },
    { name: 'GST 18%', rate: 1800 },
    { name: 'GST 28%', rate: 2800 },
  ]

  for (const tp of taxProfiles) {
    await prisma.taxProfile.upsert({
      where: { name: tp.name },
      update: {},
      create: tp,
    })
  }
  console.log('  ✓ Tax profiles (GST 0%, 5%, 12%, 18%, 28%)')

  // ── Demo Organization & Owner ─────────────────────────────────────────────────
  const baseSlug = 'priya-fashion'
  const existingOrg = await prisma.organization.findUnique({ where: { slug: baseSlug } })

  if (!existingOrg) {
    const passwordHash = await bcrypt.hash('Demo@1234', 10)
    const gst5 = await prisma.taxProfile.findUnique({ where: { name: 'GST 5%' } })

    const org = await prisma.organization.create({
      data: {
        name: 'Priya Fashion House',
        slug: baseSlug,
        members: {
          create: {
            role: 'OWNER',
            user: {
              create: {
                name: 'Priya Sharma',
                email: 'priya@fashionhouse.com',
                passwordHash,
                role: 'OWNER',
              },
            },
          },
        },
      },
      include: { members: { include: { user: true } } },
    })
    const userId = org.members[0].user.id

    console.log('  ✓ Demo org: Priya Fashion House')
    console.log('  ✓ Demo user: priya@fashionhouse.com / Demo@1234')

    // ── Demo Products ─────────────────────────────────────────────────────────────
    if (gst5) {
      await prisma.product.createMany({
        data: [
          {
            orgId: org.id,
            name: 'Kanjivaram Silk Saree',
            sku: 'SAR-001',
            hsnCode: '5007',
            taxProfileId: gst5.id,
            sellingPrice: 450000,
            currentStock: 15,
            trackInventory: true,
            status: 'active',
            createdBy: userId,
          },
          {
            orgId: org.id,
            name: 'Cotton Kurti',
            sku: 'KUR-001',
            hsnCode: '6106',
            taxProfileId: gst5.id,
            sellingPrice: 89900,
            comparePrice: 129900,
            currentStock: 45,
            trackInventory: true,
            status: 'active',
            createdBy: userId,
          },
          {
            orgId: org.id,
            name: 'Embroidered Dupatta',
            sku: 'DUP-001',
            hsnCode: '6214',
            taxProfileId: gst5.id,
            sellingPrice: 65000,
            currentStock: 30,
            trackInventory: true,
            status: 'active',
            createdBy: userId,
          },
        ],
      })
      console.log('  ✓ 3 demo products')
    }
  } else {
    console.log('  ─ Demo org already exists, skipping')
  }

  // ── Legacy Tenant (kept for backward compat with old routes) ─────────────────
  const existingTenant = await prisma.tenant.findUnique({ where: { slug: 'squiggly-demo' } })
  if (!existingTenant) {
    await prisma.tenant.create({
      data: {
        name: 'Squiggly Demo',
        slug: 'squiggly-demo',
        email: 'demo@squiggly.app',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        plan: 'STARTER',
      },
    })
    console.log('  ✓ Legacy tenant (for backward compat)')
  }

  console.log('\n✅ Seed complete!\n')
  console.log('  LOGIN:    priya@fashionhouse.com / Demo@1234')
  console.log('  API:      http://localhost:3001/api/v1/auth/login\n')
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
