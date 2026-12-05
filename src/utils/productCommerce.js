import { catalogFields } from "./commerce.js"

export function productCommerceFields(product, price) {
  const oldPrice = product.oldPrice == null || Number(product.oldPrice) === 0 ? null : Number(product.oldPrice)
  if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= price || price <= 0)) {
    throw new Error("El precio anterior tiene que ser mayor al precio de oferta.")
  }
  const featured = product.featured === true
  return { oldPrice, featured, ...catalogFields({ name: product.name, active: product.active, price, oldPrice }) }
}
