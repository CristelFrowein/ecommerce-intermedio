import { useEffect, useState } from "react"
import { FiArrowDownRight } from "react-icons/fi"

import { subscribeContent } from "../../services/contentService"

import "./Hero.css"

const featuredCategoryPairs = [
  ["vuelta-a-clases", "papeleria", "libreria", "libros-escolares", "libros"],
  ["jugueteria", "regaleria"]
]

function selectCoverPhotos(categories) {
  const photos = categories.filter(category => category.image)
  const covers = []

  for (const slugs of featuredCategoryPairs) {
    const photo = slugs.map(slug => photos.find(category => category.slug === slug)).find(Boolean)
    if (photo) covers.push(photo)
  }

  for (const photo of photos) {
    if (covers.length === 2) break
    if (!covers.includes(photo)) covers.push(photo)
  }

  return covers
}

function Hero({ onReady, categories }) {
  const [banner, setBanner] = useState(null)
  const [failedBannerImage, setFailedBannerImage] = useState("")

  useEffect(() => {
    return subscribeContent(
      "banners",
      state => {
        const selected = state.items.find(item => item.id === state.activeBannerId)
        setBanner(selected?.image ? selected : null)
        onReady()
      },
      error => {
        console.error("Error al cargar banner:", error)
        setBanner(null)
        onReady()
      }
    )
  }, [onReady])

  const hasBannerImage = banner?.image && banner.image !== failedBannerImage
  const covers = hasBannerImage ? [] : selectCoverPhotos(categories)
  const hasMedia = hasBannerImage || covers.length > 0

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

      {hasMedia && (
        <div className="hero-media" aria-hidden="true" data-layout={hasBannerImage ? "banner" : "categories"}
          data-count={hasBannerImage ? 1 : covers.length}>
          {hasBannerImage ? (
            <img key={banner.image} src={banner.image} alt="" fetchPriority="high"
              onError={() => setFailedBannerImage(banner.image)} />
          ) : (
            covers.map((category, index) => (
              <div key={category.slug} className="hero-photo">
                <img src={category.image} alt="" fetchPriority={index === 0 ? "high" : "auto"} decoding="async" />
              </div>
            ))
          )}
        </div>
      )}
    </section>
  )
}

export default Hero
