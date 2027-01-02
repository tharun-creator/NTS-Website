import React, { useCallback, useEffect, useRef, useState } from 'react'
import AgeGate from '../components/AgeGate'
import Newsletter from '../components/Newsletter'
import BottleLoader from './ui/BottleLoader'
import { cardColours, findBottle } from './bottles'
import { onPageReady } from '../components/motion/pageReady'
import { gsap, prefersReducedMotion, ScrollTrigger, setCovered, useGsap, useReveals, useSmoothScroll, scrollToId, scrollToY } from './motion'
import Contact from './scenes/Contact'
import ContactPage from './scenes/ContactPage'
import Facility from './scenes/Facility'
import Footer from './scenes/Footer'
import Hero from './scenes/Hero'
import History from './scenes/History'
import Line from './scenes/Line'
import Process from './scenes/Process'
import ProductView from './scenes/ProductView'
import Products from './scenes/Products'
import SiteNav from './scenes/SiteNav'
import Story from './scenes/Story'
import Ticker from './scenes/Ticker'
import InfoPanel from './ui/InfoPanel'
import './experience.css'

// Where the old site's addresses now live on this page.
const SECTIONS = { '/': '', '/preview': '', '/products': 'brands', '/about': 'about', '/distillery': 'facility' }
const PANELS = {
  '/achievements': 'achievements',
  '/faq': 'faq',
  '/terms': 'terms',
  '/privacy': 'privacy',
  '/cookie-policy': 'cookies',
  '/responsible-drinking': 'responsible',
}

const slugFromPath = () => {
  const slug = window.location.pathname.split('/preview/products/')[1]
  return slug && findBottle(slug) ? slug : null
}

// The card's colour spreads over the screen while its bottle flies to the middle.
// Only `transform` is animated, so it stays smooth while the page is being built.
function flyFrom(link, slug) {
  const image = link.querySelector('img') ?? document.querySelector(`.xp-range [data-slug="${slug}"] img`)
  if (!image || prefersReducedMotion()) return null
  const from = image.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'xp-fly'
  layer.setAttribute('aria-hidden', 'true')
  const flood = document.createElement('div')
  const bottle = document.createElement('img')
  bottle.src = findBottle(slug).photo

  const x = from.left + from.width / 2
  const y = from.top + from.height / 2
  const width = window.innerWidth
  const screen = window.innerHeight
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, screen - y))
  Object.assign(flood.style, { background: cardColours(slug).bg, left: `${x - reach}px`, top: `${y - reach}px`, width: `${reach * 2}px`, height: `${reach * 2}px` })
  // Matches the bottle's place in the product view (see stageScene and .xp-view__still).
  const hero = Math.max(screen, 520)
  const height = hero * (width < hero * 0.8 ? 0.62 : 0.72)
  Object.assign(bottle.style, { left: `${width / 2}px`, top: `${hero / 2}px`, height: `${height}px` })
  layer.append(flood, bottle)
  document.body.appendChild(layer)

  const timing = { easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'both' }
  const covered = flood.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { ...timing, duration: 450 }).finished
  const landed = bottle.animate(
    [{ transform: `translate(-50%, -50%) translate(${x - width / 2}px, ${y - hero / 2}px) scale(${from.height / height})` }, { transform: 'translate(-50%, -50%)' }],
    { ...timing, duration: 650 }
  ).finished
  return { layer, covered, landed }
}

// Fetch a bottle's photo before it is asked for.
const warm = (event) => {
  const link = event.target.closest?.('a[href^="/preview/products/"]')
  const bottle = link && findBottle(link.getAttribute('href').split('/').pop())
  if (bottle) new Image().src = bottle.photo
}

export default function ExperiencePage() {
  const ref = useRef(null)
  const homeRef = useRef(null)
  const flight = useRef(null)
  const returnTo = useRef(null)
  // Resolves once the bottle has landed, so 3D work never interrupts the flight.
  const arrived = useRef(Promise.resolve())
  const [slug, setSlug] = useState(slugFromPath)
  const [panel, setPanel] = useState(null)
  // Contact is a page of its own; moving to or from it is an ordinary page load.
  const [onContact] = useState(() => window.location.pathname === '/contact')
  const closePanel = useCallback(() => setPanel(null), [])
  useSmoothScroll()
  useReveals(homeRef)

  // Drops a flight in progress.
  const cancel = useCallback(() => {
    flight.current?.layer.remove()
    flight.current = null
  }, [])

  const close = useCallback(() => {
    cancel()
    if (!slugFromPath()) return
    if (window.history.state?.xp) window.history.back()
    else window.history.replaceState(null, '', '/')
    setSlug(null)
  }, [cancel])

  // Every internal link is handled here, so nothing leaves the page.
  const open = (event) => {
    const link = event.target.closest('a[href]')
    if (!link || event.defaultPrevented || link.origin !== window.location.origin) return
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    const path = link.pathname
    if (!path.startsWith('/preview/products/')) {
      if (PANELS[path]) return setPanel(PANELS[path])
      if (path === '/contact') return window.location.assign(path)
      const id = SECTIONS[path] ?? ''
      if (onContact) return window.location.assign(id ? `/#${id}` : '/')
      const wait = slug ? 150 : 0
      close()
      // The product view has to be gone before the page can scroll.
      return setTimeout(() => (id ? scrollToId(id) : scrollToY(0)), wait)
    }
    const next = link.getAttribute('href').split('/').pop()
    if (next === slug) return
    cancel()
    const href = link.href
    const show = () => {
      // Moving between bottles replaces the entry, so Back returns to the grid.
      if (slug) window.history.replaceState(window.history.state, '', href)
      else {
        returnTo.current = link
        window.history.pushState({ xp: true }, '', href)
      }
      setSlug(next)
    }
    const current = flyFrom(link, next)
    flight.current = current
    if (!current) {
      arrived.current = Promise.resolve()
      return show()
    }
    arrived.current = Promise.all([current.landed, current.covered]).then(() => {
      if (flight.current !== current) return
      // The page underneath already shows the bottle in the same place.
      cancel()
    }, () => {})
    current.covered.then(() => flight.current === current && show(), () => {})
  }

  useEffect(() => {
    const pop = () => {
      cancel()
      setSlug(slugFromPath())
    }
    window.addEventListener('popstate', pop)
    return () => {
      window.removeEventListener('popstate', pop)
      cancel()
    }
  }, [cancel])

  useEffect(() => {
    setCovered(Boolean(slug))
    const home = homeRef.current
    home.inert = Boolean(slug)
    if (slug) {
      // Once covered, stop the browser painting the page underneath.
      let current = true
      arrived.current.then(() => {
        if (current) home.style.visibility = 'hidden'
      })
      return () => {
        current = false
      }
    }
    home.style.visibility = ''
    document.title = onContact ? 'Contact NTS Distillers' : 'NTS Distillers'
    returnTo.current?.focus({ preventScroll: true })
    returnTo.current = null
  }, [slug, onContact])

  // Arriving from the contact page with a section in the address.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return undefined
    let timer
    const cancelWait = onPageReady(() => {
      // The pinned scenes have to be measured first.
      timer = setTimeout(() => scrollToId(id), 500)
    })
    return () => {
      cancelWait()
      clearTimeout(timer)
    }
  }, [])

  // Load the 3D code while the browser is quiet.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((run) => setTimeout(run, 1500))
    idle(() => import('./three/stageScene'))
  }, [])

  useGsap(homeRef, () => {
    homeRef.current.querySelectorAll('[data-float]').forEach((element) => {
      const speed = Number(element.dataset.float)
      gsap.fromTo(
        element,
        { y: () => -speed * 4 },
        { y: () => speed * 4, ease: 'none', scrollTrigger: { trigger: element.closest('section, footer'), scrub: true } }
      )
    })
  })

  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'

    // Lazy images change the page height after triggers have been measured.
    let timer
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(), 200)
    })
    observer.observe(homeRef.current)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={ref} className="xp" onClick={open} onPointerOver={warm} onTouchStart={warm}>
      <BottleLoader />
      <AgeGate />
      <SiteNav onLeave={close} />
      <div ref={homeRef}>
      <main>
        {onContact ? (
          <ContactPage />
        ) : (
          <>
            <Hero />
            <Story />
            <Ticker />
            <Products />
            <History />
            <Process />
            <Facility />
            <Line />
            <Contact />
            <Newsletter />
          </>
        )}
      </main>
      <Footer />
      </div>
      {slug && <ProductView key={slug} slug={slug} onClose={close} arrived={arrived.current} />}
      {panel && <InfoPanel page={panel} onClose={closePanel} />}
    </div>
  )
}
