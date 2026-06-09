import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'

const { createLink, getLink, listLinks, updateLink, publishLink, deleteLink } = require('./link.service')

const prisma = new PrismaClient()

let orgId: string
let orgSlug: string
let productId: string
let skinId: string
let taxProfileId: string

beforeAll(async () => {
  const org = await prisma.organization.create({
    data: { slug: `test-links-${Date.now()}`, name: 'Test Links Org' },
  })
  orgId = org.id
  orgSlug = org.slug

  const taxProfile = await prisma.taxProfile.create({
    data: { name: `GST links test ${Date.now()}`, rate: 1800 },
  })
  taxProfileId = taxProfile.id

  const product = await prisma.product.create({
    data: {
      orgId,
      name: 'Test Product for Links',
      sellingPrice: 10000,
      taxProfileId,
      createdBy: 'test-user',
    },
  })
  productId = product.id

  let skin = await prisma.skin.findUnique({ where: { name: 'catalog' } })
  if (!skin) {
    skin = await prisma.skin.create({
      data: { name: 'catalog', displayName: 'Catalog', minProducts: 1, maxProducts: 1000 },
    })
  }
  skinId = skin.id
}, 30000)

afterAll(async () => {
  await prisma.linkProduct.deleteMany({ where: { link: { orgId } } })
  await prisma.link.deleteMany({ where: { orgId } })
  await prisma.inventoryAdjustment.deleteMany({ where: { orgId } })
  await prisma.product.deleteMany({ where: { id: productId } })
  await prisma.taxProfile.deleteMany({ where: { id: taxProfileId } })
  await prisma.organization.deleteMany({ where: { id: orgId } })
  await prisma.$disconnect()
}, 30000)

describe('Link Service', () => {
  it('creates a link in draft status', async () => {
    const link = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Summer Collection',
      slug: `summer-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    expect(link.name).toBe('Summer Collection')
    expect(link.status).toBe('draft')
    expect(link.url).toMatch(/^pay\.xilliva\.com\//)
    expect(link.products).toHaveLength(1)
  })

  it('rejects duplicate slug within the same org', async () => {
    const slug = `dup-slug-${Date.now()}`
    await createLink(orgId, orgSlug, 'test-user', {
      name: 'Link A',
      slug,
      skinId,
      productIds: [productId],
    })

    await expect(
      createLink(orgId, orgSlug, 'test-user', {
        name: 'Link B',
        slug,
        skinId,
        productIds: [productId],
      })
    ).rejects.toThrow()
  })

  it('retrieves a link by id', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Chocolate Cake',
      slug: `choc-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    const retrieved = await getLink(orgId, orgSlug, created.id)
    expect(retrieved?.name).toBe('Chocolate Cake')
    expect(retrieved?.products).toHaveLength(1)
  })

  it('lists links with pagination', async () => {
    const result = await listLinks(orgId, orgSlug, 1, 50)
    expect(result.links.length).toBeGreaterThan(0)
    expect(result.pagination.total).toBeGreaterThan(0)
  })

  it('updates name and description', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Original',
      slug: `orig-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    const updated = await updateLink(orgId, orgSlug, created.id, {
      name: 'Updated',
      description: 'New description',
    })

    expect(updated.name).toBe('Updated')
    expect(updated.description).toBe('New description')
  })

  it('publishes a link', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'To Publish',
      slug: `pub-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    expect(created.status).toBe('draft')

    const published = await publishLink(orgId, orgSlug, created.id, true)
    expect(published.status).toBe('published')
    expect(published.publishedAt).toBeDefined()
  })

  it('unpublishes back to draft', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Unpublish Me',
      slug: `unpub-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    await publishLink(orgId, orgSlug, created.id, true)
    const unpublished = await publishLink(orgId, orgSlug, created.id, false)
    expect(unpublished.status).toBe('draft')
    expect(unpublished.publishedAt).toBeUndefined()
  })

  it('cannot publish a link with no products', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Empty Link',
      slug: `empty-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    // Clear products
    await updateLink(orgId, orgSlug, created.id, { productIds: [] })

    await expect(publishLink(orgId, orgSlug, created.id, true)).rejects.toThrow('CANNOT_PUBLISH_EMPTY_LINK')
  })

  it('enforces org scoping — wrong orgId returns null', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Scoped Link',
      slug: `scoped-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    const result = await getLink('00000000-0000-0000-0000-000000000000', orgSlug, created.id)
    expect(result).toBeNull()
  })

  it('soft-deletes a link (archived links not visible)', async () => {
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'To Delete',
      slug: `del-${Date.now()}`,
      skinId,
      productIds: [productId],
    })

    await deleteLink(orgId, created.id)

    const result = await getLink(orgId, orgSlug, created.id)
    expect(result).toBeNull()
  })

  it('archived links excluded from list by default', async () => {
    const slug = `arch-${Date.now()}`
    const created = await createLink(orgId, orgSlug, 'test-user', {
      name: 'Archived',
      slug,
      skinId,
      productIds: [productId],
    })

    await deleteLink(orgId, created.id)

    const result = await listLinks(orgId, orgSlug, 1, 100)
    const found = result.links.find((l: any) => l.id === created.id)
    expect(found).toBeUndefined()
  })
})
