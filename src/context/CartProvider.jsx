import { useEffect, useRef, useState } from "react"
import { offerInfo } from "../utils/commerce"
import { getStock } from "../utils/cartUtils"
import { CartContext } from "./CartContext"

const storageKey = "ecommerce-intermedio-cart"
const stockMessage = "La cantidad supera el stock disponible."

function readSavedCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]")
    if (!Array.isArray(saved)) return []
    const items = new Map()
    for (const item of saved) {
      const id = item?.productId
      if (typeof id !== "string" || !id || !Number.isSafeInteger(item.quantity) || item.quantity <= 0) continue
      if (!Number.isFinite(item.price) || item.price < 0) continue
      items.set(id, { ...item, cartItemId: id })
    }
    return [...items.values()]
  } catch {
    return []
  }
}

function productLine(product, quantity) {
  return {
    cartItemId: product.id,
    productId: product.id,
    name: product.name,
    image: product.image || product.images?.[0] || "",
    price: offerInfo(product).price,
    stock: getStock(product),
    quantity
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readSavedCart)
  const cartRef = useRef(cart)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart))
    } catch (error) {
      console.error("No se pudo guardar el carrito:", error)
    }
  }, [cart])

  function commit(next) {
    cartRef.current = next
    setCart(next)
  }

  function addToCart(product, quantity = 1) {
    if (!product?.id || product.active === false || !Number.isSafeInteger(quantity) || quantity < 1) {
      return { ok: false, message: "Elegí un producto y una cantidad válida." }
    }
    const current = cartRef.current.find(item => item.productId === product.id)
    const line = productLine(product, (current?.quantity || 0) + quantity)
    if (line.quantity > line.stock) return { ok: false, message: stockMessage }
    if (!Number.isFinite(line.price) || line.price < 0) return { ok: false, message: "El precio del producto no está disponible." }
    commit(current ? cartRef.current.map(item => item === current ? line : item) : [...cartRef.current, line])
    return { ok: true }
  }

  function removeFromCart(id) {
    commit(cartRef.current.filter(item => item.cartItemId !== id))
  }

  function updateQuantity(id, quantity) {
    const current = cartRef.current.find(item => item.cartItemId === id)
    if (!current || !Number.isSafeInteger(quantity) || quantity < 0) return { ok: false, message: "Ingresá una cantidad válida." }
    if (quantity > current.stock) return { ok: false, message: stockMessage }
    if (!quantity) removeFromCart(id)
    else commit(cartRef.current.map(item => item === current ? { ...item, quantity } : item))
    return { ok: true }
  }

  function refreshProducts(products) {
    const byId = new Map(products.map(product => [product.id, product]))
    const next = cartRef.current.flatMap(item => {
      const product = byId.get(item.productId)
      if (!product) return []
      const quantity = Math.min(item.quantity, getStock(product))
      if (!quantity) return []
      const line = productLine(product, quantity)
      return Number.isFinite(line.price) && line.price >= 0 ? [line] : []
    })
    commit(next)
    return next
  }

  return (
    <CartContext.Provider value={{
      cart, addToCart, removeFromCart, updateQuantity, refreshProducts,
      clearCart: () => commit([]),
      cartTotal: cart.reduce((total, item) => total + item.price * item.quantity, 0)
    }}>
      {children}
    </CartContext.Provider>
  )
}
