import type { FastifyRequest, FastifyReply } from 'fastify'

const { z } = require('zod')
const prisma = require('../../lib/prisma')
const { getSkins, createLink, getLink, listLinks, updateLink, publishLink, deleteLink } = require('./link.service')

const SlugSchema = z.string().min(1).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')

const CreateLinkSchema = z.object({
  name: z.string().min(1),
  slug: SlugSchema,
  description: z.string().optional(),
  skinId: z.string().uuid(),
  productIds: z.array(z.string().uuid()).min(1),
  config: z.record(z.any()).optional(),
})

const UpdateLinkSchema = z.object({
  name: z.string().min(1).optional(),
  slug: SlugSchema.optional(),
  description: z.string().optional(),
  skinId: z.string().uuid().optional(),
  productIds: z.array(z.string().uuid()).optional(),
  config: z.record(z.any()).optional(),
})

const PublishLinkSchema = z.object({
  publish: z.boolean(),
})

async function getOrgSlug(orgId: string): Promise<string | null> {
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { slug: true } })
  return org?.slug ?? null
}

async function getSkinsHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    return reply.send(await getSkins())
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function createLinkHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = CreateLinkSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }

  const orgId = (req as any).user.orgId
  const orgSlug = await getOrgSlug(orgId)
  if (!orgSlug) return reply.status(404).send({ error: 'ORGANIZATION_NOT_FOUND' })

  try {
    const link = await createLink(orgId, orgSlug, (req as any).user.userId, parsed.data)
    return reply.status(201).send(link)
  } catch (err: any) {
    if (err.code === 'P2002') return reply.status(409).send({ error: 'LINK_SLUG_ALREADY_EXISTS' })
    const status = err.statusCode || 500
    return reply.status(status).send({ error: err.message })
  }
}

async function getLinkHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { linkId } = req.params as { linkId: string }
    const orgId = (req as any).user.orgId
    const orgSlug = await getOrgSlug(orgId)
    if (!orgSlug) return reply.status(404).send({ error: 'ORGANIZATION_NOT_FOUND' })

    const link = await getLink(orgId, orgSlug, linkId)
    if (!link) return reply.status(404).send({ error: 'LINK_NOT_FOUND' })
    return reply.send(link)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function listLinksHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const q = req.query as any
    const orgId = (req as any).user.orgId
    const orgSlug = await getOrgSlug(orgId)
    if (!orgSlug) return reply.status(404).send({ error: 'ORGANIZATION_NOT_FOUND' })

    const result = await listLinks(
      orgId,
      orgSlug,
      parseInt(q.page || '1'),
      parseInt(q.limit || '50'),
      q.status,
      q.includeArchived === 'true'
    )
    return reply.send(result)
  } catch (err: any) {
    return reply.status(500).send({ error: err.message })
  }
}

async function updateLinkHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = UpdateLinkSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }

  try {
    const { linkId } = req.params as { linkId: string }
    const orgId = (req as any).user.orgId
    const orgSlug = await getOrgSlug(orgId)
    if (!orgSlug) return reply.status(404).send({ error: 'ORGANIZATION_NOT_FOUND' })

    const link = await updateLink(orgId, orgSlug, linkId, parsed.data)
    return reply.send(link)
  } catch (err: any) {
    if (err.code === 'P2002') return reply.status(409).send({ error: 'LINK_SLUG_ALREADY_EXISTS' })
    const status = err.statusCode || 500
    return reply.status(status).send({ error: err.message })
  }
}

async function publishLinkHandler(req: FastifyRequest, reply: FastifyReply) {
  const parsed = PublishLinkSchema.safeParse(req.body)
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.issues })
  }

  try {
    const { linkId } = req.params as { linkId: string }
    const orgId = (req as any).user.orgId
    const orgSlug = await getOrgSlug(orgId)
    if (!orgSlug) return reply.status(404).send({ error: 'ORGANIZATION_NOT_FOUND' })

    const link = await publishLink(orgId, orgSlug, linkId, parsed.data.publish)
    return reply.send(link)
  } catch (err: any) {
    const status = err.statusCode || 500
    return reply.status(status).send({ error: err.message })
  }
}

async function deleteLinkHandler(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { linkId } = req.params as { linkId: string }
    await deleteLink((req as any).user.orgId, linkId)
    return reply.status(204).send()
  } catch (err: any) {
    const status = err.statusCode || 500
    return reply.status(status).send({ error: err.message })
  }
}

module.exports = {
  getSkinsHandler,
  createLinkHandler,
  getLinkHandler,
  listLinksHandler,
  updateLinkHandler,
  publishLinkHandler,
  deleteLinkHandler,
}
