import { test } from "node:test"
import assert from "node:assert/strict"
import { renderProductPage } from "../api/product-page.js"
import { offerInfo } from "../src/utils/commerce.js"
import { productCommerceFields } from "../src/utils/productCommerce.js"
import { buildImportPreview, parseProductSheet } from "../src/utils/productExcelImport.js"
import { productMatchesAdminFilters } from "../src/utils/productAdminFilters.js"
import { whatsappOrderUrl } from "../src/utils/whatsappOrder.js"

test("las ofertas son manuales y el índice se genera por nombre", () => {
  const product = { name: "Lámpara LED", price: 3500, oldPrice: 5000, featured: true, sku: "sku123" }
  const commerce = productCommerceFields(product, product.price)
  assert.deepEqual(offerInfo({ ...product, ...commerce }), { price: 3500, oldPrice: 5000, discount: 30 })
  assert.ok(commerce.searchPrefixes.includes("lamp"))
  assert.ok(!commerce.searchPrefixes.includes("sku"))
  assert.deepEqual(offerInfo({ ...product, ...productCommerceFields({ ...product, oldPrice: "" }, product.price) }),
    { price: 3500, oldPrice: null, discount: 0 })
  assert.throws(() => productCommerceFields({ ...product, oldPrice: 3000 }, product.price))
})

test("el Excel básico crea productos simples con fotos por URL y oferta manual", () => {
  const rows = parseProductSheet([
    ["nombre", "precio", "stock", "imagen", "precio anterior", "destacado", "sku", "variantes"],
    ["Lámpara", "3.500", 12, "https://example.com/lampara.png", "5.000", "sí", "L-1", "irrelevante"]
  ])
  const [row] = buildImportPreview(rows, [], [{ name: "Iluminación", slug: "iluminacion" }],
    "iluminacion", {}, new Map())
  assert.equal(row.status, "new")
  assert.equal(row.product.price, 3500)
  assert.equal(row.product.oldPrice, 5000)
  assert.equal(row.product.stock, 12)
  assert.equal(row.product.image, "https://example.com/lampara.png")
  assert.equal(row.product.featured, true)
  assert.ok(!Object.hasOwn(row.product, "variants"))
  assert.ok(!Object.hasOwn(row.product, "sku"))
})

test("el panel busca por nombre o ID y conserva el filtro de destacados", () => {
  const product = { id: "lampara-01", name: "Lámpara LED", featured: true, stock: 2 }
  assert.ok(productMatchesAdminFilters(product, { search: "LED", features: "featured" }))
  assert.ok(!productMatchesAdminFilters(product, { search: "LED", stock: "unavailable" }))
})

test("WhatsApp recibe el subtotal de productos y la modalidad de entrega", () => {
  const cart = [{ name: "Taza & plato", price: 1250.50, quantity: 2 }]
  const result = new URL(whatsappOrderUrl("5491100000000", cart, { delivery: "shipping", notes: "  Azul  " }, 2501))
  assert.equal(result.hostname, "wa.me")
  assert.equal(result.pathname, "/5491100000000")
  const message = result.searchParams.get("text")
  assert.match(message, /Taza & plato × 2/)
  assert.match(message, /Subtotal de productos:.*2\.501,00/)
  assert.match(message, /Entrega: Envío a coordinar/)
  assert.match(message, /Notas: Azul/)
  assert.equal(whatsappOrderUrl("inválido", cart, { delivery: "pickup", notes: "" }, 2501), "")
  assert.equal(whatsappOrderUrl("5491100000000", [], { delivery: "pickup", notes: "" }, 0), "")
})

test("la ficha conserva título, imagen para compartir y stock general", () => {
  const html = renderProductPage("<head><title>Demo</title></head>",
    { name: "<Taza>", description: "</script>", price: 3500, stock: 2, image: "/foto.png" },
    "taza-1", "https://example.com", "Demo Store")
  assert.match(html, /&lt;Taza&gt; \| Demo Store/)
  assert.match(html, /https:\/\/example.com\/foto.png/)
  assert.match(html, /schema.org\/InStock/)
  assert.ok(!html.includes('"description":"</script>"'))
})
