const prisma = require('../../lib/prisma')

import type { CreateLinkRequest, UpdateLinkRequest } from '../../types/link.types'

function formatLink(link: any, orgSlug: string) {
  return {
    id: link.id,
    orgId: link.orgId,
    name: link.name,
    slug: link.slug,
    description: link.description ?? undefined,
    url: `pay.xilliva.com/${orgSlug}/${link.slug}`,
    status: link.status,
    publishedAt: link.publishedAt?.toISOString(),
    skin: {
      id: link.skin.id,
      name: link.skin.name,
      displayName: link.skin.displayName,
    },
    products: (link.products ?? []).map((lp: any) => ({
      id: lp.product.id,
      name: lp.product.name,
      sku: lp.product.sku ?? undefined,
      sellingPrice: lp.product.sellingPrice,
      currentStock: lp.product.currentStock,
      position: lp.position,
    })),
    analytics: { visits: link.visits, conversions: link.conversions },
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  }
}

const FULL_INCLUDE = {
  skin: true,
  products: {
    include: { product: true },
    orderBy: { position: 'asc' as const },
  },
}

async function getSkins() {
  return prisma.skin.findMany({ orderBy: { name: 'asc' } })
}

async function createLink(orgId: string, orgSlug: string, userId: string, input: CreateLinkRequest) {
  const skin = await prisma.skin.findUnique({ where: { id: input.skinId } })
  if (!skin) {
    const err: any = new Error('SKIN_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (input.productIds.length < skin.minProducts) {
    const err: any = new Error(`MINIMUM_${skin.minProducts}_PRODUCTS_REQUIRED`)
    err.statusCode = 400
    throw err
  }
  if (input.productIds.length > skin.maxProducts) {
    const err: any = new Error(`MAXIMUM_${skin.maxProducts}_PRODUCTS_ALLOWED`)
    err.statusCode = 400
    throw err
  }

  const linkId = await prisma.$transaction(async (tx: any) => {
    const newLink = await tx.link.create({
      data: {
        orgId,
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        skinId: input.skinId,
        config: input.config ?? {},
        createdBy: userId,
      },
    })

    if (input.productIds.length > 0) {
      await tx.linkProduct.createMany({
        data: input.productIds.map((productId, index) => ({
          linkId: newLink.id,
          productId,
          position: index,
        })),
      })
    }

    return newLink.id
  })

  const link = await prisma.link.findUnique({ where: { id: linkId }, include: FULL_INCLUDE })
  return formatLink(link, orgSlug)
}

async function getLink(orgId: string, orgSlug: string, linkId: string) {
  const link = await prisma.link.findUnique({ where: { id: linkId }, include: FULL_INCLUDE })
  if (!link || link.orgId !== orgId || link.deletedAt) return null
  return formatLink(link, orgSlug)
}

async function listLinks(
  orgId: string,
  orgSlug: string,
  page = 1,
  limit = 50,
  status?: string,
  includeArchived?: boolean
) {
  const skip = (page - 1) * limit
  const where: any = { orgId, deletedAt: null }

  if (status && status !== 'all') {
    where.status = status
  } else if (!includeArchived) {
    where.status = { not: 'archived' }
  }

  const [links, total] = await Promise.all([
    prisma.link.findMany({ where, skip, take: limit, include: FULL_INCLUDE, orderBy: { createdAt: 'desc' } }),
    prisma.link.count({ where }),
  ])

  return {
    links: links.map((l: any) => formatLink(l, orgSlug)),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

async function updateLink(orgId: string, orgSlug: string, linkId: string, input: UpdateLinkRequest) {
  const link = await prisma.link.findUnique({ where: { id: linkId } })
  if (!link || link.orgId !== orgId || link.deletedAt) {
    const err: any = new Error('LINK_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (input.skinId && input.skinId !== link.skinId) {
    const newSkin = await prisma.skin.findUnique({ where: { id: input.skinId } })
    if (!newSkin) {
      const err: any = new Error('SKIN_NOT_FOUND')
      err.statusCode = 404
      throw err
    }
    const productCount = input.productIds !== undefined
      ? input.productIds.length
      : await prisma.linkProduct.count({ where: { linkId } })

    if (productCount < newSkin.minProducts || productCount > newSkin.maxProducts) {
      const err: any = new Error('INVALID_PRODUCT_COUNT_FOR_SKIN')
      err.statusCode = 400
      throw err
    }
  }

  await prisma.$transaction(async (tx: any) => {
    await tx.link.update({
      where: { id: linkId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.slug !== undefined && { slug: input.slug }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.skinId !== undefined && { skinId: input.skinId }),
        ...(input.config !== undefined && { config: input.config }),
      },
    })

    if (input.productIds !== undefined) {
      await tx.linkProduct.deleteMany({ where: { linkId } })
      if (input.productIds.length > 0) {
        await tx.linkProduct.createMany({
          data: input.productIds.map((productId, index) => ({
            linkId,
            productId,
            position: index,
          })),
        })
      }
    }
  })

  const updated = await prisma.link.findUnique({ where: { id: linkId }, include: FULL_INCLUDE })
  return formatLink(updated, orgSlug)
}

async function publishLink(orgId: string, orgSlug: string, linkId: string, publish: boolean) {
  const link = await prisma.link.findUnique({ where: { id: linkId }, include: FULL_INCLUDE })
  if (!link || link.orgId !== orgId || link.deletedAt) {
    const err: any = new Error('LINK_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (publish && link.products.length === 0) {
    const err: any = new Error('CANNOT_PUBLISH_EMPTY_LINK')
    err.statusCode = 400
    throw err
  }

  const updated = await prisma.link.update({
    where: { id: linkId },
    data: {
      status: publish ? 'published' : 'draft',
      publishedAt: publish ? new Date() : null,
    },
    include: FULL_INCLUDE,
  })

  return formatLink(updated, orgSlug)
}

async function deleteLink(orgId: string, linkId: string) {
  const link = await prisma.link.findUnique({ where: { id: linkId } })
  if (!link || link.orgId !== orgId) {
    const err: any = new Error('LINK_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  await prisma.link.update({
    where: { id: linkId },
    data: { status: 'archived', deletedAt: new Date() },
  })
}

module.exports = { getSkins, createLink, getLink, listLinks, updateLink, publishLink, deleteLink }
