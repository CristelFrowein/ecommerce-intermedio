import { sameProductValue } from "./commerce.js"
import { productCommerceFields } from "./productCommerce.js"
import { normalizeProductImages, validateProductNumbers } from "./productValidation.js"

export const ALL_IMPORT_CATEGORIES = "*"

export const IMPORT_FIELDS = [
  ["name", "Nombre", ["nombre", "producto"]],
  ["category", "Categoría", ["categoria"]],
  ["price", "Precio", ["precio"]],
  ["stock", "Stock", ["cantidad", "existencias"]],
  ["image", "Imagen principal", ["imagen", "img", "url imagen"]],
  ["description", "Descripción", ["descripcion"]],
  ["active", "Activo", ["activo", "estado"]],
  ["id", "ID", ["identificador"]],
  ["featured", "Destacado", ["destacado"]],
  ["oldPrice", "Precio anterior", ["precio anterior"]],
  ["images", "Galería", ["galeria", "imagenes"]],
]

export const IMPORT_STATUS = {
  new: "Nuevo",
  price: "Actualizar precio",
  details: "Actualizar detalles",
  both: "Actualizar precio y detalles",
  review: "Revisar coincidencia",
  unchanged: "Sin cambios",
  invalid: "Revisar fila",
  saved: "Guardado"
}

const headers = new Map(IMPORT_FIELDS.flatMap(([field, , aliases]) =>
  [field, ...aliases].map(alias => [searchText(alias), field])
))

function text(value) { return String(value ?? "").trim() }

export function searchText(value) {
  return text(value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ")
}

const categoryKey = value => searchText(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim()
export const productKey = value => searchText(value)
export const importIdentity = (category, name) => JSON.stringify([category, productKey(name)])

export function parseProductSheet(sheetRows, firstRow = 1) {
  const headerIndex = sheetRows.findIndex(row => row.some(value => text(value)))
  if (headerIndex === -1) throw new Error("La primera hoja está vacía.")

  const columns = sheetRows[headerIndex].map(value => headers.get(searchText(value)))
  const known = columns.filter(Boolean)
  if (!known.includes("name")) throw new Error('La primera hoja debe incluir una columna "name" o "nombre".')
  if (new Set(known).size !== known.length) {
    throw new Error("Hay dos encabezados para el mismo campo. Dejá una sola columna por campo.")
  }

  const rows = sheetRows.slice(headerIndex + 1).flatMap((cells, index) => {
    if (!columns.some((field, column) => field && text(cells[column]))) return []
    const source = Object.fromEntries(IMPORT_FIELDS.map(([field]) => [field, ""]))
    columns.forEach((field, column) => {
      if (field) source[field] = cells[column] ?? ""
    })
    return [{ number: firstRow + headerIndex + index + 1, source }]
  })
  if (!rows.length) throw new Error("La primera hoja no tiene filas de productos.")
  return rows
}

export async function readProductExcel(file) {
  const { read, utils } = await import("xlsx")
  const workbook = read(await file.arrayBuffer(), { type: "array" })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet?.["!ref"]) throw new Error("La primera hoja está vacía.")
  return parseProductSheet(
    utils.sheet_to_json(sheet, { header: 1, defval: "", blankrows: true, raw: true }),
    utils.decode_range(sheet["!ref"]).s.r + 1
  )
}

function importNumber(value) {
  if (typeof value === "number") return value
  const formatted = text(value).replace(/^(?:ARS\s*\$?|\$)\s*/i, "").replace(/\s/g, "")
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(formatted)) {
    return formatted.replaceAll(".", "").replace(",", ".")
  }
  if (/^\d{1,3}(,\d{3})+\.\d+$/.test(formatted)) return formatted.replaceAll(",", "")
  if (/^[+-]?\d+(?:[.,]\d+)?$/.test(formatted)) return formatted.replace(",", ".")
  return formatted ? NaN : ""
}

function importActive(value) {
  const normalized = searchText(value)
  if (["si", "true", "1", "activo", "activa"].includes(normalized)) return true
  if (["no", "false", "0", "inactivo", "inactiva"].includes(normalized)) return false
  throw new Error("Indicá si el producto está activo con Sí o No.")
}

function importGallery(source, existing, edits) {
  const incoming = edits.images ?? source.images
  if (!Array.isArray(incoming) && !text(incoming)) {
    return Object.hasOwn(edits, "images") ? [] : existing?.images || []
  }

  let urls = incoming
  if (!Array.isArray(urls)) {
    const value = text(urls)
    if (value.startsWith("[")) {
      try {
        urls = JSON.parse(value)
      } catch {
        throw new Error("Revisá la galería. Podés pegar una URL por línea.")
      }
    } else {
      urls = value.split(/[\r\n]+/u)
    }
  }
  if (!Array.isArray(urls) || urls.length > 100 || urls.some(url => typeof url !== "string")) {
    throw new Error("La galería admite hasta 100 URLs, una por línea.")
  }
  return urls
}

function productChanges(source, existing, edits, category) {
  const byIdentifier = Boolean(text(source.id))
  const incomingName = text(source.name)
  const defaultName = byIdentifier ? incomingName || existing?.name : existing?.name || incomingName
  const name = text(edits.name ?? defaultName)
  if (!name) throw new Error("Completá el nombre.")
  const { price, stock } = validateProductNumbers({
    price: importNumber(edits.price ?? (text(source.price) ? source.price : existing?.price)),
    stock: importNumber(edits.stock ?? (text(source.stock) ? source.stock : existing?.stock ?? 0))
  })
  const active = importActive(edits.active ?? (text(source.active) ? source.active : existing?.active !== false))
  const image = text(edits.image ?? (text(source.image) ? source.image : existing?.image))
  const description = text(edits.description ?? (text(source.description) ? source.description : existing?.description))

  const commerce = productCommerceFields({
    name, active,
    oldPrice: importNumber(edits.oldPrice ?? (text(source.oldPrice) ? source.oldPrice : existing?.oldPrice)),
    featured: importActive(edits.featured ?? (text(source.featured) ? source.featured : existing?.featured === true))
  }, price)
  let images = importGallery(source, existing, edits)
  if (image !== text(existing?.image) && !text(source.images) && !Object.hasOwn(edits, "images")) {
    images = [...(image ? [image] : []), ...images.filter(url => url !== existing?.image && url !== image)]
  }
  images = normalizeProductImages([image, ...images])
  const product = { name, category, price, stock, active, image: images[0] || "", images, description, ...commerce }
  if (!existing) return { product, changes: product }

  const before = { ...existing, name: text(existing.name), category: existing.category, price: Number(existing.price),
    stock: Number(existing.stock ?? 0), active: existing.active !== false, image: text(existing.image),
    description: text(existing.description) }
  const defaults = { images: [], featured: false, oldPrice: null }
  const changes = Object.fromEntries(Object.entries(product).filter(([field, value]) =>
    !sameProductValue(value, before[field] ?? defaults[field])))

  return { product, changes }
}

function nameTokens(name) {
  return new Set(searchText(name).match(/[\p{L}\p{N}+#]+/gu) ?? [])
}

function nameSuggestions(name, tokenIndex, tokenCounts) {
  const tokens = nameTokens(name)
  const scores = new Map()
  for (const token of tokens) {
    for (const product of tokenIndex.get(token) ?? []) {
      scores.set(product, (scores.get(product) ?? 0) + 1)
    }
  }
  return [...scores].flatMap(([product, shared]) => {
    const score = (2 * shared) / (tokens.size + tokenCounts.get(product.id))
    return score >= 0.64 ? [{ product, score }] : []
  }).sort((a, b) => b.score - a.score).slice(0, 5)
}

export function buildImportPreview(rows, products, categories, category, rowOptions, saved) {
  const categoryAliases = new Map()
  for (const entry of categories) {
    for (const key of new Set([categoryKey(entry.name), categoryKey(entry.slug)])) {
      if (!key) continue
      if (!categoryAliases.has(key)) categoryAliases.set(key, [])
      categoryAliases.get(key).push(entry.slug)
    }
  }

  const categoriesBySlug = new Map(categories.map(entry => [entry.slug, entry]))
  const all = category === ALL_IMPORT_CATEGORIES
  const productsByCategory = new Map()
  for (const product of products) {
    if (!productsByCategory.has(product.category)) productsByCategory.set(product.category, [])
    productsByCategory.get(product.category).push(product)
  }
  const rowsByCategory = new Map()
  const resolved = new Map(saved)

  for (const row of rows) {
    if (resolved.has(row.number)) continue
    const options = rowOptions[row.number] ?? {}
    const sourceCategory = text(row.source.category)
    const aliases = categoryAliases.get(categoryKey(sourceCategory)) ?? []
    const mapped = categoriesBySlug.has(sourceCategory) ? sourceCategory : aliases.length === 1 ? aliases[0] : ""
    if (!all && mapped && mapped !== category) continue

    const destination = all ? options.category || mapped : mapped || (!sourceCategory || options.useCategory ? category : "")
    const categoryName = categoriesBySlug.get(destination)?.name || destination
    const base = { ...row, options, sourceCategory, category: destination, categoryName, suggestions: [], similarRows: [] }
    if (!destination || !categoriesBySlug.has(destination)) {
      resolved.set(row.number, {
        ...base,
        inScope: false,
        status: "invalid",
        message: sourceCategory
          ? `Revisá la categoría «${sourceCategory}». Elegí un destino existente para esta fila.`
          : "Elegí la categoría de destino para esta fila."
      })
      continue
    }

    if (!rowsByCategory.has(destination)) rowsByCategory.set(destination, [])
    rowsByCategory.get(destination).push({ ...base, inScope: true })
  }

  for (const [slug, group] of rowsByCategory) {
    for (const row of buildCategoryPreview(group, productsByCategory.get(slug) ?? [], slug)) {
      resolved.set(row.number, row)
    }
  }

  return rows.flatMap(row => resolved.has(row.number) ? [resolved.get(row.number)] : [])
}

function buildCategoryPreview(rows, products, category) {
  const byId = new Map(products.map(product => [product.id, product]))
  const byName = new Map()
  const tokenIndex = new Map()
  const tokenCounts = new Map()
  for (const product of products) {
    const key = productKey(product.name)
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key).push(product)
    const tokens = nameTokens(product.name)
    tokenCounts.set(product.id, tokens.size)
    for (const token of tokens) {
      if (!tokenIndex.has(token)) tokenIndex.set(token, [])
      tokenIndex.get(token).push(product)
    }
  }

  const byExcelName = new Map()
  for (const row of rows) {
    const key = productKey(row.source.name)
    if (!byExcelName.has(key)) byExcelName.set(key, [])
    byExcelName.get(key).push(row.number)
  }

  return rows.map(row => {
    const { source, options } = row
    const name = options.edits?.name ?? source.name
    const key = productKey(source.name)
    const id = text(source.id)
    const direct = id ? byId.get(id) : null
    const exact = id ? (direct ? [direct] : []) : (key ? byName.get(key) ?? [] : [])
    const existing = options.target === "new"
      ? undefined
      : options.target ? byId.get(options.target) : exact.length === 1 ? exact[0] : undefined
    const suggestions = exact.length > 1
      ? exact.map(product => ({ product, score: 1 }))
      : existing ? [] : nameSuggestions(name, tokenIndex, tokenCounts)
    const similarRows = key ? byExcelName.get(key).filter(number => number !== row.number) : []
    const matched = { ...row, existing, suggestions, similarRows, exact: exact.length === 1 }

    if (!existing && !options.target && (id || suggestions.length || similarRows.length)) {
      return { ...matched, status: "review", message: id && !direct ? "El ID no está en la categoría. Elegí un producto existente o confirmá el alta." : "Elegí un producto existente o confirmá el alta." }
    }

    try {
      const { product, changes } = productChanges(source, existing, options.edits ?? {}, category)
      const sameName = byName.get(productKey(product.name)) ?? []
      if (
        (!existing || productKey(product.name) !== productKey(existing.name)) &&
        sameName.some(item => item.id !== existing?.id)
      ) {
        throw new Error("Ya existe un producto con ese nombre. Revisá la coincidencia o cambiá el nombre.")
      }

      const priceChanged = Object.hasOwn(changes, "price")
      const detailsChanged = Object.keys(changes).some(field => !["price", "sortPrice", "sortName", "searchPrefixes"].includes(field))
      const status = !existing ? "new"
        : priceChanged && detailsChanged ? "both"
          : priceChanged ? "price"
            : detailsChanged ? "details" : "unchanged"
      return { ...matched, product, changes, status, selectable: status !== "unchanged" }
    } catch (error) {
      return { ...matched, status: "invalid", message: error.message }
    }
  })
}

export function importConflicts(selected) {
  const targets = new Map()
  const names = new Map()
  const conflicts = new Map()
  for (const row of selected) {
    const target = row.existing?.id
    if (target) {
      if (!targets.has(target)) targets.set(target, [])
      targets.get(target).push(row)
    }
    const identity = importIdentity(row.product.category, row.product.name)
    if (!names.has(identity)) names.set(identity, [])
    names.get(identity).push(row)
  }
  for (const group of [...targets.values(), ...names.values()]) {
    if (group.length < 2) continue
    for (const row of group) {
      const others = conflicts.get(row.number) ?? new Set()
      group.forEach(other => {
        if (other.number !== row.number) others.add(other.number)
      })
      conflicts.set(row.number, others)
    }
  }
  return conflicts
}

export function matchesImportSearch(row, terms) {
  const searchable = searchText([
    row.number, ...Object.values(row.source), ...Object.values(row.options.edits ?? {}),
    row.existing?.name, row.existing?.price, row.product?.price, row.product?.stock,
    row.categoryName, row.message, IMPORT_STATUS[row.status]
  ].join(" "))
  return terms.every(term => searchable.includes(term))
}