import "./CommerceAdmin.css"

export default function ProductCommerceFields({ product, onChange }) {
  return (
    <details className="commerce-admin">
      <summary>Oferta y destacados</summary>
      <div className="commerce-admin-grid">
        <label>
          Precio anterior
          <input type="number" min="0" step="0.01" value={product.oldPrice ?? ""}
            onChange={event => onChange("oldPrice", event.target.value)} />
        </label>
        <label className="commerce-admin-check">
          <input type="checkbox" checked={product.featured === true}
            onChange={event => onChange("featured", event.target.checked)} />
          Mostrar en destacados
        </label>
      </div>
      <p className="commerce-admin-small">Para activar una oferta, cargá un precio anterior mayor al precio actual. Para quitarla, dejá el campo vacío.</p>
    </details>
  )
}
