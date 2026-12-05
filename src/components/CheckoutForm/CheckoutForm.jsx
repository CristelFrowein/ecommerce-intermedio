import { useEffect, useRef, useState } from "react"
import { FiX } from "react-icons/fi"
import { FaWhatsapp } from "react-icons/fa"
import { formatMoney } from "../../utils/cartUtils"
import { whatsappOrderUrl } from "../../utils/whatsappOrder"
import "./CheckoutForm.css"

export default function CheckoutForm({ cart, total, phone, onClose }) {
  const dialogRef = useRef(null)
  const [delivery, setDelivery] = useState("pickup")
  const [notes, setNotes] = useState("")
  const whatsappUrl = whatsappOrderUrl(phone, cart, { delivery, notes }, total)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={dialogRef} className="whatsapp-checkout" aria-labelledby="whatsapp-checkout-title"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header className="whatsapp-checkout-header">
        <h2 id="whatsapp-checkout-title">Pedido por WhatsApp</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar pedido"><FiX /></button>
      </header>
      <p>El comercio confirma el stock, el pago y la entrega en la conversación.</p>
      <label>
        Entrega
        <select value={delivery} onChange={event => setDelivery(event.target.value)}>
          <option value="pickup">Retiro en el comercio</option>
          <option value="shipping">Envío a coordinar</option>
        </select>
      </label>
      <label>
        Notas opcionales
        <textarea value={notes} onChange={event => setNotes(event.target.value)} rows={3} maxLength={300} />
      </label>
      <p className="whatsapp-checkout-total"><span>Subtotal de productos</span><strong>{formatMoney(total)}</strong></p>
      <a className="cart-primary" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
        <FaWhatsapp aria-hidden="true" /> Abrir WhatsApp
      </a>
    </dialog>
  )
}
