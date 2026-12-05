export function searchWords(value) {
  return [...new Set(String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "")
    .toLowerCase().match(/[\p{L}\d]+/gu) || [])]
}

export function catalogFields(product) {
  const words = searchWords(product.name)
  const { price } = offerInfo(product)
  return {
    sortPrice: Number.isFinite(price) ? price : Number.MAX_SAFE_INTEGER,
    active: product.active !== false,
    sortName: searchWords(product.name).join(" "),
    searchPrefixes: [...new Set(words.flatMap(word => Array.from(
      { length: Math.min(word.length, 40) }, (_, index) => word.slice(0, index + 1)
    )))].slice(0, 400)
  }
}

export function sameProductValue(left, right) {
  return JSON.stringify(left ?? null, sortObjectKeys) === JSON.stringify(right ?? null, sortObjectKeys)
}

function sortObjectKeys(_key, value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return value
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
}

export function stockNumber(value) {
  return Math.max(0, Math.floor(Number(value) || 0))
}

export function availableStock(product) {
  return stockNumber(product?.stock)
}

export function offerInfo(product) {
  const regular = Number(product?.oldPrice)
  const price = Number(product?.price)
  const discounted = Number.isFinite(regular) && regular > price && price > 0
  return { price, oldPrice: discounted ? regular : null,
    discount: discounted ? Math.round((1 - price / regular) * 100) : 0 }
}
