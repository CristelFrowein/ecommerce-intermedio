import { createElement, useState } from "react"
import { FiArrowLeft, FiEdit3, FiFileText, FiGrid, FiImage, FiLogOut, FiPackage } from "react-icons/fi"

import ProductsAdmin from "./ProductsAdmin"
import ProductForm from "./ProductForm"
import ContentAdmin from "./ContentAdmin"
import ProductExcelImport from "./ProductExcelImport"

import "./admin.css"

const sections = [
  {
    id: "products",
    icon: FiPackage,
    title: "Productos",
    description: "Ver y editar"
  },
  {
    id: "create",
    icon: FiEdit3,
    title: "Crear producto",
    description: "Agregar nuevo"
  },
  {
    id: "import",
    icon: FiFileText,
    title: "Importar Excel",
    description: "Comparar y actualizar productos"
  },
  {
    id: "categories",
    icon: FiGrid,
    title: "Categorías",
    description: "Crear, editar y ordenar"
  },
  {
    id: "banners",
    icon: FiImage,
    title: "Banners",
    description: "Administrar el inicio"
  }
]

function AdminPanel({ onSignOut }) {
  const [view, setView] = useState("menu")

  function backToMenu() {
    setView("menu")
  }

  return (
    <div className="admin-container container">
      <header className="admin-header">
        <h1 className="admin-title">Panel de administración</h1>
        <button type="button" className="admin-sign-out" onClick={onSignOut}>
          <FiLogOut aria-hidden="true" /> Cerrar sesión
        </button>
      </header>

      {view === "menu" ? (
        <div className="admin-menu">
          {sections.map(({ id, icon: Icon, title, description }) => (
            <button
              key={id}
              type="button"
              className="admin-card-btn"
              onClick={() => setView(id)}
            >
              <span className="admin-card-icon" aria-hidden="true">{createElement(Icon)}</span>
              <strong>{title}</strong>
              <span className="admin-card-description">{description}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <button
            type="button"
            className="admin-back"
            onClick={backToMenu}
          >
            <FiArrowLeft aria-hidden="true" /> Volver al menú
          </button>

          {view === "products" && (
            <ProductsAdmin />
          )}

          {view === "create" && (
            <ProductForm onBack={backToMenu} />
          )}

          {view === "import" && (
            <ProductExcelImport />
          )}

          {view === "categories" && (
            <ContentAdmin
              key="categories"
              type="categories"
            />
          )}

          {view === "banners" && (
            <ContentAdmin
              key="banners"
              type="banners"
            />
          )}
        </>
      )}
    </div>
  )
}

export default AdminPanel