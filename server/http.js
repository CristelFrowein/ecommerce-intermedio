import process from "node:process"

export function appOrigin() {
  const url = new URL(process.env.APP_URL || "")
  const local = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)
  if (url.protocol !== "https:" && !local) throw new Error("Configurá APP_URL.")
  return url.origin
}
