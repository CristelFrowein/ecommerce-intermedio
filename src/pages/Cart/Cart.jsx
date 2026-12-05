import { getProduct } from "../../services/productService"
import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  FiArrowLeft, FiArrowRight, FiImage,
  FiMinus, FiPlus, FiShoppingBag, FiTrash2
} from "react-icons/fi"
import { toast } from "react-toastify"

import { storeConfig } from "../../config/storeConfig"
import { useCart } from "../../hooks/useCart"

import CheckoutForm from "../../components/CheckoutForm/CheckoutForm"

import {
  formatMoney,
  getStock
} from "../../utils/cartUtils"

import "./Cart.css"

function CartThumbnail({ image }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="cart-thumbnail" aria-hidden="true">
      {image && !failed ? (
        <img src={image} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <FiImage />
      )}
    </div>
  )
}

function Cart() {
  const {
    cart,
    removeFromCart,
    clearCart,
    cartTotal,
    updateQuantity,
    refreshProducts
  } = useCart()

  const [showCheckout, setShowCheckout] = useState(false)
  const [checkingCart, setCheckingCart] = useState(false)

  const submittingRef = useRef(false)
  const cartBusy = checkingCart
  const hasProducts = cart.length > 0
  const unitCount = cart.reduce((total, item) => total + item.quantity, 0)

  async function openCheckout() {
    if (submittingRef.current || !cart.length) return
    if (!/^\d{8,15}$/.test(storeConfig.whatsapp)) {
      toast.error("El comercio todavía no configuró su número de WhatsApp.")
      return
    }
    submittingRef.current = true
    setCheckingCart(true)

    try {
      const ids = [...new Set(cart.map(item => item.productId))]
      const products = (await Promise.all(ids.map(id => getProduct(id, { fresh: true })))).filter(Boolean)
      const updatedCart = refreshProducts(products)
      const changed = updatedCart.length !== cart.length || updatedCart.some((item, index) =>
        item.cartItemId !== cart[index].cartItemId ||
        item.price !== cart[index].price ||
        item.quantity !== cart[index].quantity
      )

      if (changed) {
        toast.info(updatedCart.length
          ? "Actualizamos los precios o las cantidades disponibles. Revisá el carrito antes de continuar."
          : "Los productos del carrito ya no están disponibles.")
        return
      }

      setShowCheckout(true)
    } catch {
      toast.error("No pudimos verificar el carrito. Intentá nuevamente.")
    } finally {
      submittingRef.current = false
      setCheckingCart(false)
    }
  }

  function changeQuantity(item, quantity) {
    const result = updateQuantity(
      item.cartItemId,
      quantity
    )

    if (!result.ok) {
      toast.warning(result.message)
    }
  }

  return (
    <div className="cart-page container">
      {hasProducts && (
        <header className="cart-header">
          <div className="cart-heading">
            <span className="cart-heading-icon" aria-hidden="true">
              <FiShoppingBag />
            </span>

            <div>
              <h1>Tu carrito</h1>
              <p>{unitCount} {unitCount === 1 ? "producto" : "productos"}</p>
            </div>
          </div>

          <Link to="/" className="cart-continue">
            <FiArrowLeft aria-hidden="true" />
            Seguir comprando
          </Link>
        </header>
      )}

      {!hasProducts && (
        <section className="cart-empty" aria-labelledby="cart-empty-title">
          <div className="cart-empty-icon" aria-hidden="true">
            <FiShoppingBag />
          </div>

          <h1 id="cart-empty-title">Tu carrito está vacío</h1>
          <p>Explorá el catálogo y agregá los productos que quieras comprar.</p>

          <div className="cart-empty-actions">
            <Link to="/" className="cart-primary">
              Explorar productos
              <FiArrowRight aria-hidden="true" />
            </Link>
            <Link to="/favoritos" className="cart-secondary">Ver favoritos</Link>
          </div>
        </section>
      )}

      {hasProducts && (
        <div className="cart-columns">
          <section className="cart-lines" aria-labelledby="cart-lines-title">
            <div className="cart-lines-header">
              <h2 id="cart-lines-title">Productos</h2>
              <button
                type="button"
                className="clear-cart"
                disabled={cartBusy}
                onClick={clearCart}
              >
                <FiTrash2 aria-hidden="true" />
                Vaciar carrito
              </button>
            </div>

            <ul className="cart-list">
              {cart.map(item => {
                const reachedStock = item.quantity >= getStock(item)

                return (
                  <li key={item.cartItemId} className="cart-item">
                    <CartThumbnail key={item.image} image={item.image} />

                    <div className="cart-info">
                      <h3>{item.name}</h3>

                      <p className="cart-price">{formatMoney(item.price)} por unidad</p>
                    </div>

                    <div className="cart-item-pricing">
                      <div
                        className="cart-quantity"
                        role="group"
                        aria-label={`Cantidad de ${item.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`Reducir cantidad de ${item.name}`}
                          disabled={cartBusy}
                          onClick={() => changeQuantity(item, item.quantity - 1)}
                        >
                          <FiMinus aria-hidden="true" />
                        </button>

                        <span aria-live="polite">{item.quantity}</span>

                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          disabled={cartBusy || reachedStock}
                          title={reachedStock ? "Stock máximo alcanzado" : "Sumar unidad"}
                          onClick={() => changeQuantity(item, item.quantity + 1)}
                        >
                          <FiPlus aria-hidden="true" />
                        </button>
                      </div>

                      <div className="cart-subtotal">
                        <span>Subtotal</span>
                        <strong>{formatMoney(item.price * item.quantity)}</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="remove-item"
                      aria-label={`Quitar ${item.name} del carrito`}
                      disabled={cartBusy}
                      onClick={() => removeFromCart(item.cartItemId)}
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="cart-summary" aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title">Resumen de compra</h2>

            <dl className="cart-totals">
              <div>
                <dt>{unitCount === 1 ? "Producto" : "Productos"}</dt>
                <dd>{unitCount}</dd>
              </div>
              <div className="cart-total">
                <dt>Subtotal</dt>
                <dd aria-live="polite">{formatMoney(cartTotal)}</dd>
              </div>
            </dl>

            <p>El pago y la entrega se coordinan con el comercio por WhatsApp.</p>

            <button
              type="button"
              className="cart-primary"
              disabled={cartBusy}
              onClick={openCheckout}
            >
              {checkingCart ? "Verificando carrito…" : "Preparar pedido por WhatsApp"}
              {!checkingCart && <FiArrowRight aria-hidden="true" />}
            </button>
          </section>
        </div>
      )}

      {showCheckout && (
        <CheckoutForm
          cart={cart}
          total={cartTotal}
          phone={storeConfig.whatsapp}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </div>
  )
}

export default Cart
