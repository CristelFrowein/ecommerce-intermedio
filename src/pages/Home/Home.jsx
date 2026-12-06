import { useCallback, useEffect, useRef, useState } from "react"
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from "react-icons/fi"

import { getHomeProducts } from "../../services/productService"
import { subscribeContent } from "../../services/contentService"

import CategoryCard from "../../components/CategoryCard/CategoryCard"
import ProductCard from "../../components/ProductCard/ProductCard"
import Hero from "../../components/Hero/Hero"
import PageLoader from "../../components/PageLoader/PageLoader"

import "./Home.css"

function moveCardImage(event) {
  if (event.pointerType !== "mouse" || !window.matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
  ).matches) return

  const card = event.currentTarget
  const { left, top, width, height } = card.getBoundingClientRect()
  const x = (event.clientX - left) / width - .5
  const y = (event.clientY - top) / height - .5

  card.style.setProperty("--home-image-x", `${x * 12}px`)
  card.style.setProperty("--home-image-y", `${y * 9}px`)
}

function resetCardImage(event) {
  event.currentTarget.style.removeProperty("--home-image-x")
  event.currentTarget.style.removeProperty("--home-image-y")
}

function HomeCard({ children, reveal = true, categorySlug }) {
  return (
    <div
      className="home-card"
      data-category={categorySlug}
      data-home-reveal={reveal ? "card" : undefined}
      onPointerMove={moveCardImage}
      onPointerLeave={resetCardImage}
    >
      {children}
    </div>
  )
}

const FEATURED_MOBILE = "(max-width: 599px)"
const FEATURED_TABLET = "(max-width: 1023px)"

function getFeaturedGroupSize() {
  if (window.matchMedia(FEATURED_MOBILE).matches) return 2
  if (window.matchMedia(FEATURED_TABLET).matches) return 3
  return 6
}
const FEATURED_INTERVAL = 8500
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function FeaturedProducts({ products }) {
  const grid = useRef(null)
  const canObserve = typeof IntersectionObserver !== "undefined"
  const [hasEntered, setHasEntered] = useState(!canObserve)
  const [inView, setInView] = useState(!canObserve)
  const [groupSize, setGroupSize] = useState(getFeaturedGroupSize)
  const [{ start, direction }, setGroup] = useState({ start: 0, direction: "right" })
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document === "undefined" || !document.hidden
  )
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches
  )

  const pageCount = Math.ceil(products.length / groupSize)
  const activePage = Math.min(Math.floor(start / groupSize), pageCount - 1)
  const autoplay = pageCount > 1 && !paused && !reducedMotion

  useEffect(() => {
    if (!canObserve) return

    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= .08
      setInView(visible)
      if (visible) setHasEntered(true)
    }, { threshold: .08 })

    observer.observe(grid.current)
    return () => observer.disconnect()
  }, [canObserve])

  useEffect(() => {
    const mobile = window.matchMedia(FEATURED_MOBILE)
    const tablet = window.matchMedia(FEATURED_TABLET)
    const motion = window.matchMedia(REDUCED_MOTION)
    const updateGroupSize = () => setGroupSize(getFeaturedGroupSize())
    const updateMotion = event => setReducedMotion(event.matches)
    const updateVisibility = () => setPageVisible(!document.hidden)

    mobile.addEventListener("change", updateGroupSize)
    tablet.addEventListener("change", updateGroupSize)
    motion.addEventListener("change", updateMotion)
    updateGroupSize()
    document.addEventListener("visibilitychange", updateVisibility)

    return () => {
      mobile.removeEventListener("change", updateGroupSize)
      tablet.removeEventListener("change", updateGroupSize)
      motion.removeEventListener("change", updateMotion)
      document.removeEventListener("visibilitychange", updateVisibility)
    }
  }, [])

  const advance = useCallback(step => {
    setGroup(current => {
      const currentPage = Math.min(Math.floor(current.start / groupSize), pageCount - 1)
      const nextPage = (currentPage + step + pageCount) % pageCount
      return {
        start: nextPage * groupSize,
        direction: current.direction === "right" ? "left" : "right"
      }
    })
  }, [groupSize, pageCount])

  useEffect(() => {
    if (!autoplay || !inView || !pageVisible || hovered) return

    const timer = window.setTimeout(() => advance(1), FEATURED_INTERVAL)
    return () => window.clearTimeout(timer)
  }, [activePage, advance, autoplay, hovered, inView, pageVisible])

  function changePage(step) {
    setPaused(true)
    advance(step)
  }

  return (
    <div className="home-featured">
      <div
        ref={grid}
        className="home-featured-deck"
        data-entered={hasEntered}
        data-direction={direction}
        style={{ "--featured-columns": groupSize }}
        onPointerEnter={event => {
          if (event.pointerType === "mouse") setHovered(true)
        }}
        onPointerLeave={event => {
          if (event.pointerType === "mouse") setHovered(false)
        }}
        onPointerDownCapture={() => setPaused(true)}
        onFocusCapture={() => setPaused(true)}
      >
        {Array.from({ length: pageCount }, (_, index) => {
          const groupStart = index * groupSize
          const active = index === activePage

          return (
            <div
              key={groupStart}
              className="products-grid home-featured-group"
              data-active={active}
              aria-hidden={active ? undefined : true}
              inert={!active}
            >
              {products.slice(groupStart, groupStart + groupSize).map(product => (
                <HomeCard key={product.id} reveal={false}>
                  <ProductCard product={product} />
                </HomeCard>
              ))}
            </div>
          )
        })}
      </div>

      {pageCount > 1 && (
        <div className="home-featured-controls" role="group" aria-label="Controles de productos destacados">
          <button type="button" onClick={() => changePage(-1)} aria-label="Grupo anterior">
            <FiChevronLeft aria-hidden="true" />
          </button>

          <span className="home-featured-count" aria-live={autoplay ? "off" : "polite"}>
            {activePage + 1} de {pageCount}
          </span>

          <button type="button" onClick={() => changePage(1)} aria-label="Grupo siguiente">
            <FiChevronRight aria-hidden="true" />
          </button>

          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setPaused(previous => !previous)}
              aria-label={paused ? "Reanudar rotación" : "Pausar rotación"}
              title={paused ? "Reanudar rotación" : "Pausar rotación"}
            >
              {paused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const HOME_LOADING_LIMIT = 1500

function Home() {
  const sections = useRef(null)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [offers, setOffers] = useState([])

  const [loading, setLoading] = useState(true)
  const [categoriesReady, setCategoriesReady] = useState(false)
  const [heroReady, setHeroReady] = useState(false)
  const [loadingLimitReached, setLoadingLimitReached] = useState(false)
  const [productsError, setProductsError] = useState("")
  const [categoriesError, setCategoriesError] = useState("")

  const markHeroReady = useCallback(() => setHeroReady(true), [])
  const dataPending = !categoriesReady || !heroReady
  const initialLoading = dataPending && !loadingLimitReached

  useEffect(() => {
    if (!initialLoading) return

    const timer = window.setTimeout(() => setLoadingLimitReached(true), HOME_LOADING_LIMIT)
    return () => window.clearTimeout(timer)
  }, [initialLoading])

  useEffect(() => {
    return subscribeContent(
      "categories",
      state => {
        setCategories(
          state.items.filter(category => category.slug)
        )

        setCategoriesError("")
        setCategoriesReady(true)
      },
      error => {
        console.error(
          "Error al cargar categorías:",
          error
        )

        setCategoriesError(
          "No pudimos cargar las categorías."
        )
        setCategoriesReady(true)
      }
    )
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadProducts() {
      try {
        const data = await getHomeProducts()
        if (cancelled) return
        setProducts(data.featured)
        setOffers(data.offers)
      } catch (error) {
        console.error(
          "Error al cargar productos:",
          error
        )

        if (!cancelled) {
          setProductsError(
            "No pudimos cargar los productos. Intentá nuevamente."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProducts()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (initialLoading || !("IntersectionObserver" in window)) return

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)")
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (!isIntersecting || intersectionRatio < .06) continue
        if (motion.matches || target.hasAttribute("data-offer-pending")) {
          target.dataset.homeEntered = "true"
        }
        target.removeAttribute("data-offer-pending")
        observer.unobserve(target)
      }
    }, { rootMargin: "0px 0px -6% 0px", threshold: .06 })

    for (const element of sections.current.querySelectorAll("[data-home-reveal]:not([data-home-entered])")) {
      if (element.matches(".home-offers .home-card")) {
        element.setAttribute("data-offer-pending", "")
      }
      observer.observe(element)
    }

    return () => observer.disconnect()
  }, [categories, products, offers, initialLoading])

  return (
    <>
      {initialLoading && <PageLoader label="Cargando inicio" />}
      <div className="home-page" hidden={initialLoading}>
        <Hero onReady={markHeroReady} categories={categories} />

        <div className="container" ref={sections}>
          {categoriesError && (
            <p role="alert">{categoriesError}</p>
          )}

          {categories.length > 0 && (
            <section id="categorias" className="home-section" tabIndex={-1} aria-labelledby="home-categories-title">
              <h2 id="home-categories-title" className="section-title" data-home-reveal="heading">
                Explorá por categoría
              </h2>

              <div className="categories-grid">
                {categories.map(category => (
                  <HomeCard key={category.id} categorySlug={category.slug}>
                    <CategoryCard category={category} />
                  </HomeCard>
                ))}
              </div>
            </section>
          )}

          <section
            id="productos"
            className="home-section"
            tabIndex={-1}
            aria-labelledby="home-featured-title"
          >
            <h2 id="home-featured-title" className="section-title" data-home-reveal="heading">
              Productos destacados
            </h2>

            {loading && (
              <PageLoader compact label="Cargando productos destacados" />
            )}

            {productsError && (
              <p role="alert">{productsError}</p>
            )}

            {!loading &&
              !productsError &&
              products.length === 0 && (
                <p>
                  No hay productos disponibles por el momento.
                </p>
              )}

            {products.length > 0 && (
              <FeaturedProducts products={products} />
            )}
          </section>

          {offers.length > 0 && (
            <section className="home-section home-offers" aria-labelledby="home-offers-title">
              <h2 id="home-offers-title" className="section-title" data-home-reveal="heading">
                Ofertas
              </h2>

              <div className="products-grid">
                {offers.map(product => (
                  <HomeCard key={product.id}>
                    <ProductCard product={product} />
                  </HomeCard>
                ))}
              </div>
            </section>
          )}

        </div>
      </div>
    </>
  )
}

export default Home
