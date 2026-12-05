import { availableStock, searchWords } from "./commerce.js"

export const emptyProductFilters = {
  search: "",
  category: "",
  status: "",
  stock: "",
  features: ""
}

export function productMatchesAdminFilters(product, filters, terms = searchWords(filters.search)) {
  if (filters.category && filters.category !== product.category) return false
  if (filters.status && (product.active !== false) !== (filters.status === "active")) return false
  if (filters.stock && (availableStock(product) > 0) !== (filters.stock === "available")) return false
  if (filters.features === "featured" && product.featured !== true) return false
  if (!terms.length) return true

  const words = searchWords([product.id, product.name].join(" "))
  return terms.every(term => words.some(word => word.startsWith(term)))
}
