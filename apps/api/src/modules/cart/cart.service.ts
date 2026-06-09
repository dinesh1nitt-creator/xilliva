const prisma = require('../../lib/prisma')

async function getOrCreateCart(orgId: string, sessionId: string): Promise<string> {
  let cart = await prisma.cart.findFirst({ where: { orgId, sessionId } })
  if (!cart) {
    cart = await prisma.cart.create({ data: { orgId, sessionId } })
  }
  return cart.id
}

async function addToCart(orgId: string, cartId: string, input: any): Promise<void> {
  const product = await prisma.product.findUnique({ where: { id: input.productId } })
  if (!product || product.orgId !== orgId) {
    const err: any = new Error('PRODUCT_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  if (input.variantId) {
    const variant = await prisma.productVariant.findUnique({ where: { id: input.variantId } })
    if (!variant || variant.productId !== input.productId) {
      const err: any = new Error('VARIANT_NOT_FOUND')
      err.statusCode = 404
      throw err
    }
  }

  const stock = input.variantId
    ? (await prisma.productVariant.findUnique({ where: { id: input.variantId }, select: { stock: true } }))?.stock
    : product.currentStock

  if ((stock ?? 0) < input.quantity) {
    const err: any = new Error('INSUFFICIENT_STOCK')
    err.statusCode = 409
    throw err
  }

  const existing = await prisma.cartItem.findFirst({
    where: { cartId, productId: input.productId, variantId: input.variantId ?? null },
  })

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: { increment: input.quantity } },
    })
  } else {
    await prisma.cartItem.create({
      data: {
        cartId,
        productId: input.productId,
        variantId: input.variantId ?? null,
        quantity: input.quantity,
        priceAtAdd: product.sellingPrice,
      },
    })
  }
}

async function removeFromCart(orgId: string, cartId: string, itemId: string): Promise<void> {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true } })
  if (!item || item.cart.orgId !== orgId || item.cartId !== cartId) {
    const err: any = new Error('ITEM_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  await prisma.cartItem.delete({ where: { id: itemId } })
}

async function getCart(orgId: string, cartId: string): Promise<any> {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: { items: { include: { product: true } } },
  })

  if (!cart || cart.orgId !== orgId) {
    const err: any = new Error('CART_NOT_FOUND')
    err.statusCode = 404
    throw err
  }

  const items = cart.items.map((item: any) => ({
    id: item.id,
    productId: item.productId,
    variantId: item.variantId ?? undefined,
    quantity: item.quantity,
    product: {
      name: item.product.name,
      sku: item.product.sku ?? undefined,
      currentStock: item.product.currentStock,
    },
    priceAtAdd: item.priceAtAdd,
    subtotal: item.quantity * item.priceAtAdd,
  }))

  const subtotal = items.reduce((sum: number, item: any) => sum + item.subtotal, 0)
  const tax = Math.round(subtotal * 0.18)
  const total = subtotal + tax

  return {
    id: cart.id,
    items,
    itemCount: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    subtotal,
    tax,
    total,
  }
}

async function clearCart(orgId: string, cartId: string): Promise<void> {
  const cart = await prisma.cart.findUnique({ where: { id: cartId } })
  if (!cart || cart.orgId !== orgId) {
    const err: any = new Error('CART_NOT_FOUND')
    err.statusCode = 404
    throw err
  }
  await prisma.cartItem.deleteMany({ where: { cartId } })
}

module.exports = { getOrCreateCart, addToCart, removeFromCart, getCart, clearCart }
