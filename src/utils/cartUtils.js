import { availableStock } from "./commerce"
import { storeConfig } from "../config/storeConfig"

const moneyFormatter = new Intl.NumberFormat(
  storeConfig.locale || "es-AR",
  {
    style: "currency",
    currency: storeConfig.currencyCode || "ARS",

    minimumFractionDigits:
      storeConfig.prices?.minimumFractionDigits ?? 2,

    maximumFractionDigits:
      storeConfig.prices?.maximumFractionDigits ?? 2
  }
)

export function getStock(product) {
  return availableStock(product)
}

export function formatMoney(value) {
  const amount = Number(value)

  return moneyFormatter.format(
    Number.isFinite(amount) ? amount : 0
  )
}
