const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" })
const deliveryLabels = new Map([
  ["pickup", "Retiro en el comercio"],
  ["shipping", "Envío a coordinar"]
])

export function whatsappOrderUrl(phone, cart, { delivery, notes }, total) {
  if (!/^\d{8,15}$/.test(phone) || !cart.length || !deliveryLabels.has(delivery)) return ""

  const lines = [
    "¡Hola! Quiero coordinar este pedido:",
    "",
    ...cart.map(item => `• ${item.name} × ${item.quantity} · ${money.format(item.price * item.quantity)}`),
    "",
    `Subtotal de productos: ${money.format(total)}`,
    `Entrega: ${deliveryLabels.get(delivery)}`,
    ...(notes.trim() ? [`Notas: ${notes.trim()}`] : [])
  ]

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`
}
