import { offerInfo } from "../../utils/commerce"
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { FiHeart, FiMaximize2, FiShare2, FiShoppingBag } from "react-icons/fi"

import { toast } from "react-toastify"

import { getProduct } from "../../services/productService"
import { useCart } from "../../hooks/useCart"
import { useFavorites } from "../../hooks/useFavorites"

import PageLoader from "../../components/PageLoader/PageLoader"
import ProductImageModal from "../../components/ProductImageModal/ProductImageModal"

import {
  formatMoney,
  getStock
} from "../../utils/cartUtils"

import "./ProductDetail.css"
import "./ProductPurchase.css"

// ==============================
// IMAGEN CON REEMPLAZO
// ==============================

function GalleryImage({
  src,
  alt,
  variant = "main",
  onOpen
}) {
  const [failed, setFailed] = useState(false)
  const thumbnail = variant === "thumbnail"

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={`Imagen no disponible de ${alt}`}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: thumbnail ? 0 : 12,
          width: "100%",
          height: "100%",
          minHeight: thumbnail ? 0 : 160,
          padding: thumbnail ? 4 : 24,
          boxSizing: "border-box",
          borderRadius: thumbnail ? 4 : 12,
          background: "#f3f3ef",
          color: "#62665b",
          textAlign: "center"
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{
            display: "block",
            flexShrink: 0,
            width: thumbnail ? 24 : 48,
            height: thumbnail ? 24 : 48
          }}
        >
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="3"
          />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m3 16 5-5 5 5 3-3 5 5" />
        </svg>

        {!thumbnail && (
          <span style={{ fontSize: 14, lineHeight: 1.5 }}>
            Imagen no disponible
          </span>
        )}
      </span>
    )
  }

  const image = (
    <img
      src={src}
      alt={alt}
      className={thumbnail ? undefined : "product-gallery-main-image"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  )

  if (!onOpen) return image

  return (
    <button
      type="button"
      className="product-gallery-trigger"
      aria-label={`Ampliar imagen de ${alt}`}
      onClick={onOpen}
    >
      {image}
      <span className="product-gallery-zoom" aria-hidden="true">
        <FiMaximize2 />
      </span>
    </button>
  )
}

// ==============================
// HELPERS
// ==============================

function getImages(product) {
  const gallery = Array.isArray(product?.images) ? product.images : []
  return [...new Set([product?.image, ...gallery]
    .filter(image => typeof image === "string" && image.trim())
    .map(image => image.trim()))]
}

function getDescription(description) {
  if (Array.isArray(description)) {
    return description
      .map(String)
      .map(text => text.trim())
      .filter(Boolean)
  }

  if (typeof description !== "string") return []

  const text = description.trim()
  if (!text) return []

  try {
    const parsed = JSON.parse(text)

    if (Array.isArray(parsed)) {
      return parsed
        .map(String)
        .map(item => item.trim())
        .filter(Boolean)
    }
  } catch {
    // La descripción también puede ser texto normal.
  }

  return text
    .split(/\.(?=\s|$)/)
    .map(item => item.trim())
    .filter(Boolean)
}

// ==============================
// CONTROL DE CANTIDAD
// ==============================

function QuantityControl({
  value,
  onChange,
  available,
  total,
  label
}) {
  const remaining = Math.max(0, available - total)

  return (
    <div
      className="purchase-quantity-control"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label={`Reducir ${label}`}
        disabled={value <= 0}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>

      <input
        type="number"
        inputMode="numeric"
        min="0"
        max={value + remaining}
        step="1"
        value={value}
        aria-label={label}
        onChange={event =>
          onChange(Number(event.target.value))
        }
      />

      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        disabled={remaining <= 0}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

// ==============================
// DETALLE
// ==============================

function ProductDetail() {
  const { id } = useParams()

  return <ProductDetailContent key={id} id={id} />
}

function ProductDetailContent({ id }) {
  const { cart, addToCart } = useCart()
  const { isFavorite, toggleFavorite } = useFavorites()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [selectedImage, setSelectedImage] = useState(0)
  const [openModal, setOpenModal] = useState(false)

  const [quantity, setQuantity] = useState(1)

  // CARGA DEL PRODUCTO

  useEffect(() => {
    let cancelled = false

    async function loadProduct() {
      try {
        const data = await getProduct(id)
        if (cancelled || !data) return

        setProduct(data)
      } catch (loadError) {
        console.error(
          "Error al cargar producto:",
          loadError
        )

        if (!cancelled) {
          setError(
            "No pudimos cargar el producto. Intentá nuevamente."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProduct()

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!product?.name) return
    const storedTitle = document.title
    const description = document.querySelector('meta[name="description"]')
    const storedDescription = description?.content
    const store = import.meta.env.VITE_STORE_NAME || "Demo Store"
    document.title = `${product.name} | ${store}`
    if (description) description.content = String(product.description || `Conocé ${product.name} en ${store}.`).slice(0, 190)
    return () => {
      document.title = storedTitle.startsWith(`${product.name} |`) ? `${store} | Tienda online` : storedTitle
      if (description) description.content = import.meta.env.VITE_STORE_DESCRIPTION || storedDescription || ""
    }
  }, [product])

  const images = getImages(product)
  const offer = offerInfo(product)
  const alreadyInCart = cart.find(item => item.productId === product?.id)?.quantity || 0
  const available = Math.max(0, getStock(product) - alreadyInCart)
  const totalQuantity = Math.min(quantity, available)
  const subtotal = (offer.price || 0) * totalQuantity

  function changeQuantity(next) {
    if (Number.isSafeInteger(next) && next >= 0 && next <= available) setQuantity(next)
  }

  function handleAdd() {
    if (!product || totalQuantity < 1) return
    const result = addToCart(product, totalQuantity)
    if (!result.ok) {
      toast.warning(result.message)
      return
    }
    toast.success(`${totalQuantity} ${totalQuantity === 1 ? "unidad agregada" : "unidades agregadas"} al carrito 🛒`)
    setQuantity(1)
  }

  // ESTADOS DE CARGA

  if (loading) {
    return <PageLoader label="Cargando producto" />
  }

  if (error || !product) {
    return (
      <div className="product-detail-empty container">
        <span>📦</span>
        <h2>{error || "Producto no encontrado"}</h2>
        <Link to="/">Volver al inicio</Link>
      </div>
    )
  }

  // DATOS PARA LA VISTA

  const stock = getStock(product)

  const isAvailable =
    product.active !== false && stock > 0

  const favorite = isFavorite(product.id)

  const descriptionList = getDescription(
    product.description
  )

  const currentImage =
    images[selectedImage] || images[0] || ""

  const canAdd =
    isAvailable &&
    available > 0 &&
    totalQuantity > 0 &&
    totalQuantity <= available

  const productUrl = `${window.location.origin}/producto/${encodeURIComponent(product.id)}`
  const shareMessage = `Mirá este producto: ${product.name}\n${productUrl}`
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`

  return (
    <main className="product-detail container">
      <nav
        className="product-breadcrumb"
        aria-label="Navegación"
      >
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">›</span>

        {product.category && (
          <>
            <Link to={`/categoria/${product.category}`}>
              {product.category}
            </Link>
            <span aria-hidden="true">›</span>
          </>
        )}

        <strong aria-current="page">{product.name}</strong>
      </nav>

      <section className="product-detail-card">
        {/* GALERÍA */}
        <div className="product-gallery">
          <div className="product-gallery-main">
            <GalleryImage
              key={currentImage}
              src={currentImage}
              alt={product.name}
              onOpen={
                currentImage
                  ? () => setOpenModal(true)
                  : undefined
              }
            />

            {images.length > 1 && (
              <div className="product-gallery-counter">
                {selectedImage + 1} / {images.length}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="product-gallery-thumbnails">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`product-gallery-thumbnail ${
                    selectedImage === index ? "active" : ""
                  }`}
                  onClick={() => setSelectedImage(index)}
                  aria-label={`Ver imagen ${index + 1}`}
                  aria-pressed={selectedImage === index}
                >
                  <GalleryImage
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    variant="thumbnail"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* INFORMACIÓN */}
        <div className="product-detail-info">
          {product.category && (
            <span className="product-detail-category">
              {product.category}
            </span>
          )}

          <div className="product-detail-heading">
            <h1>{product.name}</h1>

            <div className="product-detail-actions">
              <button
                type="button"
                className="product-detail-favorite"
                aria-label={`Favorito: ${product.name}`}
                aria-pressed={favorite}
                title={favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
                onClick={() => {
                  const result = toggleFavorite(product.id)
                  if (!result.ok) toast.warning(result.message)
                }}
              >
                <FiHeart aria-hidden="true" />
              </button>

              <a
                className="product-detail-share"
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Compartir producto por WhatsApp, se abre en otra pestaña"
                title="Compartir por WhatsApp"
              >
                <FiShare2 aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="product-price-block">
            {offer.oldPrice > 0 && <del>{formatMoney(offer.oldPrice)}</del>}
            <div className="product-current-price">
              <span className="product-detail-price">{formatMoney(offer.price)}</span>
              {offer.discount > 0 && (
                <span className="product-detail-discount">-{offer.discount}%</span>
              )}
            </div>
          </div>

          {descriptionList.length > 0 && (
            <div className="product-detail-description">
              <h2>Descripción</h2>

              <div className="description-content">
                {descriptionList.map((text, index) => (
                  <p key={index}>{text}</p>
                ))}
              </div>
            </div>
          )}

          {/* SELECTOR DE COMPRA */}
          <section
            className="purchase-builder"
            aria-labelledby="purchase-title"
          >
            <div className="purchase-heading">
              <h2 id="purchase-title">Elegí la cantidad</h2>
            </div>

            <div className="purchase-simple-row">
              <span>Cantidad</span>
              <QuantityControl value={totalQuantity} available={available} total={totalQuantity}
                label="Cantidad del producto" onChange={changeQuantity} />
            </div>

            {/* INFORMACIÓN DEL CARRITO */}
            {alreadyInCart > 0 && (
              <p className="purchase-help">
                Ya tenés {alreadyInCart}{" "}
                {alreadyInCart === 1
                  ? "unidad"
                  : "unidades"}{" "}
                de este producto en el carrito.
              </p>
            )}

            {available > 0 && (
              <p className="purchase-help">
                Podés agregar hasta {available}{" "}
                {available === 1
                  ? "unidad más"
                  : "unidades más"}.
              </p>
            )}

            {/* TOTAL AUTOMÁTICO */}
            <div
              className="purchase-summary"
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="purchase-summary-quantity">
                <span>Cantidad total</span>

                <strong>
                  {totalQuantity}{" "}
                  {totalQuantity === 1
                    ? "unidad"
                    : "unidades"}
                </strong>
              </div>

              <div className="purchase-subtotal">
                <span>Subtotal</span>
                <strong>{formatMoney(subtotal)}</strong>
              </div>
            </div>

            <div className="purchase-action">
              <div
                className={`product-detail-stock ${
                  isAvailable ? "available" : "unavailable"
                }`}
              >
                <span className="stock-dot" />

                <span>
                  {!isAvailable
                    ? "Sin stock"
                    : available <= 0
                      ? "Ya agregaste todo el stock disponible"
                      : `Disponible${
                          stock <= 5
                            ? ` · Últimas ${stock} unidades`
                            : ""
                        }`}
                </span>
              </div>

              <button
                type="button"
                className="product-detail-add-button"
                disabled={!canAdd}
                onClick={handleAdd}
              >
                {!isAvailable
                  ? "Producto sin stock"
                  : available <= 0
                    ? "Stock máximo en el carrito"
                    : totalQuantity <= 0
                      ? "Elegí una cantidad"
                      : totalQuantity > available
                        ? "Revisá las cantidades"
                        : `Agregar ${totalQuantity} ${
                            totalQuantity === 1
                              ? "unidad"
                              : "unidades"
                          } al carrito`}
                <FiShoppingBag aria-hidden="true" />
              </button>

              {isAvailable && (
                <p>El comercio confirma la disponibilidad por WhatsApp.</p>
              )}
            </div>
          </section>
        </div>
      </section>

      {/* GALERÍA AMPLIADA */}
      {openModal && (
        <ProductImageModal
          images={images}
          selectedImage={selectedImage}
          productName={product.name}
          onSelect={setSelectedImage}
          onClose={setOpenModal}
        />
      )}
    </main>
  )
}

export default ProductDetail
