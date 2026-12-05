import ProductCommerceFields from "./ProductCommerceFields"
import { productCommerceFields } from "../../utils/productCommerce"
import { useState } from "react"
import { FiArrowLeft, FiImage, FiPlus, FiX } from "react-icons/fi"

import {
  writeBatch,
  doc,
  collection
} from "firebase/firestore"

import { db } from "../../services/firebase"

import {
  useProductCategories
} from "../../hooks/useProductCategories"

import {
  normalizeProductImages, validateProductNumbers
} from "../../utils/productValidation"

import ProductCategorySelect from "./ProductCategorySelect"

import "./ProductForm.css"

function PrimaryImagePreview({ url, name }) {
  const [failed, setFailed] = useState(false)
  let previewUrl = ""

  try {
    previewUrl = normalizeProductImages([url])[0] || ""
  } catch {
    // Wait until the URL is complete before requesting a preview.
  }

  if (previewUrl && !failed) {
    return (
      <div className="product-create-preview">
        <img src={previewUrl} alt={name || "Imagen principal del producto"} onError={() => setFailed(true)} />
      </div>
    )
  }

  return (
    <div className="product-create-preview product-create-preview-empty">
      <FiImage aria-hidden="true" />
      <p>{failed ? "No se pudo cargar la imagen. Revisá el enlace." : "Pegá el enlace para ver la imagen."}</p>
    </div>
  )
}

function ProductForm({ onBack }) {
  const emptyProduct = {
    name: "",
    price: "",
    image: "",
    images: [],
    category: "",
    description: "",
    stock: 0,
    active: true,

  }

  const [products, setProducts] = useState([
    { ...emptyProduct }
  ])

  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(false)

  const categoryState = useProductCategories()

  // ==============================
  // PRODUCTOS
  // ==============================

  function handleChange(index, field, value) {
    setProducts(previous =>
      previous.map((product, i) =>
        i === index
          ? { ...product, [field]: value }
          : product
      )
    )

    setUploaded(false)
  }

  function handleAddProduct() {
    setProducts(previous => [
      ...previous,
      {
        ...emptyProduct,
        images: [],

      }
    ])

    setUploaded(false)
  }

  function handleRemoveProduct(index) {
    if (products.length === 1) return

    setProducts(previous =>
      previous.filter((_, i) => i !== index)
    )

    setUploaded(false)
  }

  // ==============================
  // IMÁGENES
  // ==============================

  function handleAddImage(index) {
    setProducts(previous =>
      previous.map((product, i) =>
        i === index
          ? {
              ...product,
              images: [...product.images, ""]
            }
          : product
      )
    )

    setUploaded(false)
  }

  function handleImageChange(
    productIndex,
    imageIndex,
    value
  ) {
    setProducts(previous =>
      previous.map((product, i) => {
        if (i !== productIndex) return product

        const images = [...product.images]
        images[imageIndex] = value

        return { ...product, images }
      })
    )

    setUploaded(false)
  }

  function handleRemoveImage(
    productIndex,
    imageIndex
  ) {
    setProducts(previous =>
      previous.map((product, i) =>
        i === productIndex
          ? {
              ...product,
              images: product.images.filter(
                (_, index) => index !== imageIndex
              )
            }
          : product
      )
    )

    setUploaded(false)
  }

  // ==============================
  // CARACTERÍSTICAS
  // ==============================

  async function handleSubmit(event) {
    event.preventDefault()

    if (uploading) return

    const invalidProduct = products.some(
      product =>
        !product.name.trim() ||
        !product.category.trim()
    )

    if (invalidProduct) {
      alert(
        "Completá nombre y categoría en todos los productos."
      )
      return
    }

    let documents

    try {
      if (products.length > 400) throw new Error("Creá hasta 400 productos por tanda.")
      documents = products.map((product, index) => {
        try {
          const { price, stock } = validateProductNumbers(product)
          const category = categoryState.validateCategory(product.category)
          const images = normalizeProductImages([product.image, ...product.images])


          return {
            name: product.name.trim(),
            price,
            image: images[0] || "",
            images,
            category,
            description: product.description.trim(),
            stock,
            active: product.active !== false,

            ...productCommerceFields(product, price)
          }
        } catch (error) {
          throw new Error(`Producto ${index + 1}: ${error.message}`)
        }
      })
    } catch (error) {
      alert(error.message)
      return
    }

    setUploading(true)
    setUploaded(false)

    try {
      const batch = writeBatch(db)
      for (const data of documents) batch.set(doc(collection(db, "products")), data)
      await batch.commit()

      setUploaded(true)

      setTimeout(() => {
        onBack()
      }, 1200)
    } catch (error) {
      console.error(
        "Error al crear productos:",
        error
      )

      alert(
        error.message || "Ocurrió un error al subir los productos."
      )
    } finally {
      setUploading(false)
    }
  }

  // ==============================
  // VISTA
  // ==============================

  return (
    <div className="product-form-page">
      <header className="product-form-header">
        <div>
          <h2>Agregar productos</h2>
          <p>Creá uno o varios productos para tu catálogo.</p>
        </div>

        <button type="button" className="product-form-back" onClick={onBack} disabled={uploading}>
          <FiArrowLeft aria-hidden="true" />
          Volver
        </button>
      </header>

      <form className="products-create-form" onSubmit={handleSubmit}>
        <div className="products-create-list">
          {products.map((product, index) => (
            <article key={index} className="product-create-card">
              <header className="product-create-header">
                <h3>{products.length === 1 ? "Nuevo producto" : `Producto ${index + 1}`}</h3>
                {products.length > 1 && (
                  <button type="button" className="product-form-remove" disabled={uploading}
                    aria-label={`Quitar producto ${index + 1}`} onClick={() => handleRemoveProduct(index)}>
                    <FiX aria-hidden="true" />
                    Quitar
                  </button>
                )}
              </header>

              <div className="product-create-layout">
                <div className="product-create-details">
                  <div className="product-create-field">
                    <label htmlFor={`product-name-${index}`}>Nombre</label>
                    <input id={`product-name-${index}`} type="text" value={product.name}
                      placeholder="Ej. Set de marcadores pastel"
                      onChange={event => handleChange(index, "name", event.target.value)} />
                  </div>

                  <div className="product-create-numbers">
                    <div className="product-create-field">
                      <label htmlFor={`product-price-${index}`}>Precio</label>
                      <input id={`product-price-${index}`} type="number" min="0" step="0.01" inputMode="decimal"
                        value={product.price} placeholder="Ej. 14900"
                        onChange={event => handleChange(index, "price", event.target.value)} />
                    </div>

                    <div className="product-create-field">
                      <label htmlFor={`product-stock-${index}`}>Stock</label>
                      <input id={`product-stock-${index}`} type="number" min="0" step="1" inputMode="numeric"
                        value={product.stock} placeholder="0"
                        onChange={event => handleChange(index, "stock", event.target.value)} />
                    </div>
                  </div>

                  <div className="product-create-field">
                    <label htmlFor={`create-category-${index}`}>Categoría</label>
                    <ProductCategorySelect searchable={categoryState.categories.length > 8}
                      id={`create-category-${index}`} value={product.category} categoryState={categoryState}
                      disabled={uploading} onChange={value => handleChange(index, "category", value)} />
                  </div>

                  <div className="product-create-field">
                    <label htmlFor={`product-description-${index}`}>Descripción</label>
                    <textarea id={`product-description-${index}`} rows="3" value={product.description}
                      placeholder="Contá qué incluye el producto."
                      onChange={event => handleChange(index, "description", event.target.value)} />
                  </div>
                </div>

                <section className="product-create-images" aria-labelledby={`product-images-${index}`}>
                  <h4 id={`product-images-${index}`}>Imágenes</h4>
                  <div className="product-create-field">
                    <label htmlFor={`primary-image-${index}`}>URL de imagen principal</label>
                    <input type="url" id={`primary-image-${index}`} value={product.image} placeholder="https://..."
                      autoCapitalize="none" spellCheck={false}
                      onChange={event => handleChange(index, "image", event.target.value)} />
                  </div>

                  <PrimaryImagePreview key={product.image.trim()} url={product.image} name={product.name} />

                  {product.images.map((image, imageIndex) => (
                    <div className="product-create-field" key={imageIndex}>
                      <label htmlFor={`product-image-${index}-${imageIndex}`}>Imagen adicional {imageIndex + 1}</label>
                      <div className="product-create-image-row">
                        <input id={`product-image-${index}-${imageIndex}`} type="url" value={image}
                          placeholder="https://..." autoCapitalize="none" spellCheck={false}
                          onChange={event => handleImageChange(index, imageIndex, event.target.value)} />
                        <button type="button" className="product-form-remove"
                          aria-label={`Quitar imagen adicional ${imageIndex + 1}`}
                          onClick={() => handleRemoveImage(index, imageIndex)}>
                          <FiX aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button type="button" className="product-form-secondary" onClick={() => handleAddImage(index)}>
                    <FiPlus aria-hidden="true" />
                    Agregar otra imagen
                  </button>
                </section>
              </div>

              <div className="product-create-settings">
                <label className="product-create-visibility">
                  <input type="checkbox" checked={product.active !== false}
                    onChange={event => handleChange(index, "active", event.target.checked)} />
                  <span>Visible en el catálogo</span>
                </label>

                <ProductCommerceFields product={product}
                  onChange={(field, value) => handleChange(index, field, value)} />
              </div>
            </article>
          ))}
        </div>

        <div className="products-create-actions">
          <button type="button" className="product-form-secondary" onClick={handleAddProduct} disabled={uploading}>
            <FiPlus aria-hidden="true" />
            Crear otro producto
          </button>

          <button type="submit" className={`product-form-submit ${uploaded ? "product-form-saved" : ""}`}
            disabled={uploading || uploaded || categoryState.loading ||
              Boolean(categoryState.error) || categoryState.categories.length === 0}>
            {uploading
              ? "Guardando…"
              : uploaded
                ? "Productos guardados"
                : products.length === 1 ? "Guardar producto" : `Guardar ${products.length} productos`}
          </button>
        </div>
      </form>
    </div>
  )
}

export default ProductForm
