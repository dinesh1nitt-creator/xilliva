import { PrismaClient } from '@prisma/client'
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ── Clean slate ─────────────────────────────────────────────────────────────
  await prisma.inventoryLog.deleteMany()
  await prisma.linkClick.deleteMany()
  await prisma.buyLink.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.delivery.deleteMany()
  await prisma.order.deleteMany()
  await prisma.productVariant.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.user.deleteMany()
  await prisma.tenant.deleteMany()

  // ── Tenant ───────────────────────────────────────────────────────────────────
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Priya Fashion House',
      slug: 'priya-fashion',
      email: 'priya@fashionhouse.com',
      phone: '+91 98765 43210',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      plan: 'GROWTH',
      gstin: '33AAPFU0939F1ZV',
      state: 'Tamil Nadu',
      city: 'Chennai',
      pincode: '600001',
      address: '12, Anna Salai, Chennai'
    }
  })
  console.log(`  ✓ Tenant: ${tenant.name}`)

  // ── Owner user ───────────────────────────────────────────────────────────────
  const hashed = await bcrypt.hash('Demo@1234', 10)
  const owner = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: 'priya@fashionhouse.com',
      password: hashed,
      firstName: 'Priya',
      lastName: 'Sharma',
      role: 'OWNER'
    }
  })
  console.log(`  ✓ Owner: ${owner.email} / Demo@1234`)

  // ── Categories ───────────────────────────────────────────────────────────────
  const cats = await Promise.all([
    prisma.category.create({ data: { tenantId: tenant.id, name: 'Sarees', slug: 'sarees' } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: 'Kurtis', slug: 'kurtis' } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: 'Accessories', slug: 'accessories' } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: 'Bottoms', slug: 'bottoms' } }),
    prisma.category.create({ data: { tenantId: tenant.id, name: 'Western', slug: 'western' } })
  ])
  const [catSarees, catKurtis, catAccessories, catBottoms, catWestern] = cats
  console.log(`  ✓ ${cats.length} categories`)

  // ── Products ─────────────────────────────────────────────────────────────────
  const products = await Promise.all([
    prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: catSarees.id,
        name: 'Kanjivaram Silk Saree',
        slug: 'kanjivaram-silk-saree',
        description: 'Authentic handwoven Kanjivaram silk saree with zari borders. Perfect for weddings and festivals.',
        price: 4500,
        stock: 15,
        images: [],
        isActive: true,
        hsnCode: '5007',
        taxRate: 5,
        taxType: 'EXCLUSIVE',
        unit: 'pcs',
        lowStockAlert: 5
      }
    }),
    prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: catKurtis.id,
        name: 'Cotton Kurti',
        slug: 'cotton-kurti',
        description: 'Lightweight pure cotton kurti with block print. Comfortable for everyday wear.',
        price: 899,
        comparePrice: 1299,
        stock: 45,
        images: [],
        isActive: true,
        hsnCode: '6106',
        taxRate: 5,
        taxType: 'EXCLUSIVE',
        unit: 'pcs',
        lowStockAlert: 10,
        variants: {
          create: [
            { name: 'Size', value: 'S', stock: 10 },
            { name: 'Size', value: 'M', stock: 15 },
            { name: 'Size', value: 'L', stock: 12 },
            { name: 'Size', value: 'XL', stock: 8 }
          ]
        }
      }
    }),
    prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: catAccessories.id,
        name: 'Embroidered Dupatta',
        slug: 'embroidered-dupatta',
        description: 'Beautiful hand-embroidered dupatta with mirror work. Pairs well with any salwar suit.',
        price: 650,
        stock: 30,
        images: [],
        isActive: true,
        hsnCode: '6214',
        taxRate: 5,
        taxType: 'EXCLUSIVE',
        unit: 'pcs',
        lowStockAlert: 5
      }
    }),
    prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: catBottoms.id,
        name: 'Palazzo Pants',
        slug: 'palazzo-pants',
        description: 'Flowy palazzo pants in georgette fabric. Easy to style with any top.',
        price: 750,
        stock: 3,
        images: [],
        isActive: true,
        hsnCode: '6204',
        taxRate: 5,
        taxType: 'EXCLUSIVE',
        unit: 'pcs',
        lowStockAlert: 5
      }
    }),
    prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: catWestern.id,
        name: 'Denim Jeans',
        slug: 'denim-jeans',
        description: 'Classic slim-fit denim jeans. Durable and comfortable.',
        price: 1299,
        stock: 0,
        images: [],
        isActive: true,
        hsnCode: '6203',
        taxRate: 12,
        taxType: 'EXCLUSIVE',
        unit: 'pcs',
        lowStockAlert: 5
      }
    })
  ])
  const [pSaree, pKurti, pDupatta, pPalazzo, pDenim] = products
  console.log(`  ✓ ${products.length} products`)

  // ── Customers (CRM contacts) ─────────────────────────────────────────────────
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Meera Iyer',
        phone: '+91 98765 43210',
        email: 'meera@gmail.com',
        isVerified: true,
        addresses: [{ id: '1', name: 'Meera Iyer', line1: '45, T Nagar', city: 'Chennai', state: 'Tamil Nadu', pincode: '600017' }]
      }
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Sunita Reddy',
        phone: '+91 87654 32109',
        email: 'sunita@gmail.com',
        isVerified: true,
        addresses: [{ id: '1', name: 'Sunita Reddy', line1: '23, Jubilee Hills', city: 'Hyderabad', state: 'Telangana', pincode: '500033' }]
      }
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Kavitha Nair',
        phone: '+91 76543 21098',
        isVerified: false,
        addresses: []
      }
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Deepa Pillai',
        phone: '+91 65432 10987',
        email: 'deepa@outlook.com',
        isVerified: true,
        addresses: [{ id: '1', name: 'Deepa Pillai', line1: '8, MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' }]
      }
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Preethi Raj',
        phone: '+91 54321 09876',
        isVerified: true,
        addresses: [{ id: '1', name: 'Preethi Raj', line1: '102, Park Street', city: 'Kolkata', state: 'West Bengal', pincode: '700016' }]
      }
    })
  ])
  console.log(`  ✓ ${customers.length} customers`)

  // ── Orders ───────────────────────────────────────────────────────────────────
  const orderData = [
    {
      customer: customers[0],
      product: pSaree,
      qty: 1,
      source: 'INSTAGRAM' as const,
      status: 'DELIVERED' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'UPI' as const,
      linkSource: 'INSTAGRAM_POST' as const
    },
    {
      customer: customers[1],
      product: pKurti,
      qty: 2,
      source: 'WHATSAPP' as const,
      status: 'SHIPPED' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'UPI' as const,
      linkSource: 'WHATSAPP_DM' as const
    },
    {
      customer: customers[2],
      product: pDupatta,
      qty: 3,
      source: 'ONLINE' as const,
      status: 'CONFIRMED' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'CASH' as const,
      linkSource: null
    },
    {
      customer: customers[3],
      product: pPalazzo,
      qty: 1,
      source: 'INSTAGRAM' as const,
      status: 'PENDING' as const,
      paymentStatus: 'UNPAID' as const,
      paymentMethod: null,
      linkSource: 'INSTAGRAM_BIO' as const
    },
    {
      customer: customers[4],
      product: pKurti,
      qty: 1,
      source: 'WHATSAPP' as const,
      status: 'DELIVERED' as const,
      paymentStatus: 'PAID' as const,
      paymentMethod: 'UPI' as const,
      linkSource: 'WHATSAPP_DM' as const
    }
  ]

  const orders = await Promise.all(
    orderData.map(async (o, i) => {
      const subtotal = o.product.price * o.qty
      const taxAmount = Math.round(subtotal * (o.product.taxRate || 0) / 100)
      const total = subtotal + taxAmount
      const orderNumber = `SQ-PRY-2024-${String(i + 1).padStart(4, '0')}`

      const order = await prisma.order.create({
        data: {
          tenantId: tenant.id,
          customerId: o.customer.id,
          orderNumber,
          status: o.status,
          paymentStatus: o.paymentStatus,
          subtotal,
          taxAmount,
          tax: taxAmount,
          total,
          source: o.source,
          linkSource: o.linkSource,
          shippingAddress: o.customer.addresses[0] || null,
          items: {
            create: [{
              productId: o.product.id,
              name: o.product.name,
              price: o.product.price,
              quantity: o.qty,
              total: o.product.price * o.qty
            }]
          }
        }
      })

      if (o.paymentMethod) {
        await prisma.payment.create({
          data: {
            orderId: order.id,
            amount: total,
            currency: 'INR',
            method: o.paymentMethod,
            status: o.paymentStatus
          }
        })
      }

      return order
    })
  )
  console.log(`  ✓ ${orders.length} orders`)

  // ── Buy Links ────────────────────────────────────────────────────────────────
  const links = await Promise.all([
    prisma.buyLink.create({
      data: {
        tenantId: tenant.id,
        productId: pKurti.id,
        shortCode: 'pfy-kurti',
        source: 'INSTAGRAM_BIO',
        campaign: 'instagram-bio-2024',
        skin: 'SOCIAL',
        accessType: 'OPEN',
        isActive: true
      }
    }),
    prisma.buyLink.create({
      data: {
        tenantId: tenant.id,
        productId: pSaree.id,
        shortCode: 'pfy-saree',
        source: 'WHATSAPP_DM',
        campaign: 'whatsapp-catalogue',
        skin: 'SOCIAL',
        accessType: 'OPEN',
        isActive: true
      }
    }),
    prisma.buyLink.create({
      data: {
        tenantId: tenant.id,
        productId: pDupatta.id,
        shortCode: 'pfy-sale',
        source: 'INSTAGRAM_STORY',
        campaign: 'sale-story',
        skin: 'ECOMMERCE',
        accessType: 'OPEN',
        isActive: true
      }
    })
  ])
  console.log(`  ✓ ${links.length} buy links`)

  // ── Done ─────────────────────────────────────────────────────────────────────
  console.log('\n✅ Seed complete!\n')
  console.log('  LOGIN CREDENTIALS:')
  console.log('  Email:    priya@fashionhouse.com')
  console.log('  Password: Demo@1234')
  console.log('  URL:      http://localhost:3000/login\n')
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
