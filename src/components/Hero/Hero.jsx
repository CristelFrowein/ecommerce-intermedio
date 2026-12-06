import { useEffect, useState } from "react"
import { FiArrowDownRight } from "react-icons/fi"

import { subscribeContent } from "../../services/contentService"

import "./Hero.css"

const defaultPhotos = ["/hero/utiles-escolares.webp", "/hero/juguetes.webp"]

function HeroPhoto({ url, fallback, priority }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="hero-photo">
      <img
        src={failed ? fallback : url}
        alt=""
        fetchPriority={priority}
        decoding="async"
        onError={url !== fallback ? () => setFailed(true) : undefined}
      />
    </div>
  )
}

function Hero({ onReady, categories }) {
  const [banner, setBanner] = useState(null)
  const [failedBannerImage, setFailedBannerImage] = useState("")

  useEffect(() => {
    return subscribeContent(
      "banners",
      state => {
        const selected = state.items.find(item => item.id === state.activeBannerId)
        setBanner(selected ?? null)
        onReady()
      },
      error => {
        console.error("Error al cargar banner:", error)
        setBanner(null)
        onReady()
      }
    )
  }, [onReady])

  const customPhotos = Array.isArray(banner?.heroImages) ? banner.heroImages : []
  const hasCustomPhotos = customPhotos.slice(0, 2).some(Boolean)
  const hasBannerImage = !hasCustomPhotos && banner?.image && banner.image !== failedBannerImage
  const photos = defaultPhotos.map((fallback, index) => customPhotos[index] || fallback)

  function scrollToCatalog() {
    const target = !banner && categories.length > 0 ? "categorias" : "productos"
    const section = document.getElementById(target)
    if (!section) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    section.focus({ preventScroll: true })
    section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" })
  }

  return (
    <section className="hero" aria-labelledby="home-hero-title">
      <div className="hero-content">
        <h1 id="home-hero-title">
          {banner?.title || <>Todo para aprender, <span>jugar y regalar.</span></>}
        </h1>

        {banner?.subtitle && <p>{banner.subtitle}</p>}

        {(!banner || banner.buttonText) && (
          <button type="button" className="hero-btn" onClick={scrollToCatalog}>
            {banner?.buttonText || (categories.length > 0 ? "Explorar categorías" : "Ver productos")}
            <FiArrowDownRight aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="hero-media" aria-hidden="true" data-layout={hasBannerImage ? "banner" : "photos"}
        data-count={hasBannerImage ? 1 : photos.length}>
        {hasBannerImage ? (
          <img key={banner.image} src={banner.image} alt="" fetchPriority="high"
            onError={() => setFailedBannerImage(banner.image)} />
        ) : (
          photos.map((url, index) => (
            <HeroPhoto key={`${index}:${url}`} url={url} fallback={defaultPhotos[index]}
              priority={index === 0 ? "high" : "auto"} />
          ))
        )}
      </div>
    </section>
  )
}

export default Hero
