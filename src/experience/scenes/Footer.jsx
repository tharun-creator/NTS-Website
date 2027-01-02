import React, { useRef } from 'react'
import { companyFacts } from '../../data/siteData'
import { gsap, prefersReducedMotion, useGsap } from '../motion'
import { RollText } from '../ui/Controls'

const PAGES = [
  ['Home', '/'],
  ['Brands', '/products'],
  ['About', '/about'],
  ['Distillery', '/distillery'],
  ['Achievements', '/achievements'],
  ['Contact', '/contact'],
]

const BRANDS = [
  ['Old Town', 'old-town-indian-blended-malt-whisky'],
  ['East Coast', 'east-coast-premium-malt-whisky'],
  ['Wanted 999', 'wanted-999-vsop-brandy'],
  ['Zipper', 'zipper-orange-vodka'],
  ['Canacona', 'canacona-blast-berry-vodka'],
]

const LEGAL = [
  ['Privacy', '/privacy'],
  ['Terms', '/terms'],
  ['Cookies', '/cookie-policy'],
  ['Responsible drinking', '/responsible-drinking'],
  ['FAQ', '/faq'],
]

// Each line is drawn as wide as its box, so it fits any screen exactly. The
// numbers are Anton's own width and cap height at a size of 1000. The last line
// stops short of its baseline, so the panel's edge trims it.
function GiantName() {
  const ref = useRef(null)

  useGsap(ref, () => {
    if (prefersReducedMotion()) return undefined
    const name = ref.current
    const rise = gsap.from(name.querySelectorAll('text'), { y: 900, duration: 1.2, ease: 'xpOut', stagger: 0.12, paused: true })
    // Watches the screen, so it works in whichever box is scrolling.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        rise.play()
      },
      { threshold: 0.25 }
    )
    observer.observe(name)
    return () => observer.disconnect()
  })

  return (
    <div ref={ref} className="xp-footer__word" aria-hidden="true">
      <svg viewBox="0 0 1355 900">
        <text x="0" y="880" fontSize="1000" textLength="1355" lengthAdjust="spacingAndGlyphs">
          NTS
        </text>
      </svg>
      <svg viewBox="0 0 9521 800">
        <text x="0" y="875" fontSize="1000" textLength="9521" lengthAdjust="spacingAndGlyphs">
          BLENDERS AND DISTILLERS
        </text>
      </svg>
    </div>
  )
}

const reopenAgeGate = () => {
  localStorage.removeItem('nts_jd_age_verified')
  sessionStorage.removeItem('nts_jd_age_verified')
  localStorage.removeItem('nts_distillers_age_verified')
  window.dispatchEvent(new Event('reopen-age-gate'))
}

export default function Footer() {
  return (
    <footer className="xp-footer">
      <div className="xp-footer__panel">
        <div className="xp-footer__grid">
          <img className="xp-footer__logo" src="/logo.png" alt="NTS Blenders and Distillers" />
          <nav aria-label="Pages">
            <p className="xp-kicker">Pages</p>
            {PAGES.map(([label, href]) => (
              <a key={label} href={href} className="xp-footer__big">
                <RollText>{label}</RollText>
              </a>
            ))}
          </nav>
          <nav aria-label="Brands">
            <p className="xp-kicker">Brands</p>
            {BRANDS.map(([label, slug]) => (
              <a key={label} href={`/preview/products/${slug}`} className="xp-footer__mid">
                <RollText>{label}</RollText>
              </a>
            ))}
          </nav>
          <address>
            <p className="xp-kicker">Say hello</p>
            <a href={`mailto:${companyFacts.email}`}>{companyFacts.email}</a>
            <a href={`mailto:${companyFacts.salesEmail}`}>{companyFacts.salesEmail}</a>
            <a href={`tel:${companyFacts.whatsapp.replace(/\s/g, '')}`}>{companyFacts.whatsapp}</a>
            <a href={`tel:${companyFacts.exportWhatsapp.replace(/\s/g, '')}`}>{companyFacts.exportWhatsapp}</a>
            <a href={companyFacts.instagramUrl} target="_blank" rel="noreferrer">
              {companyFacts.instagram}
            </a>
          </address>
        </div>
        <GiantName />
      </div>
      <div className="xp-footer__legal">
        <p>{companyFacts.facility}</p>
        <div>
          {LEGAL.map(([label, href]) => (
            <a key={label} href={href}>
              {label}
            </a>
          ))}
          <button type="button" onClick={reopenAgeGate}>
            Age check
          </button>
        </div>
        <p>
          © {new Date().getFullYear()} {companyFacts.legalName} Drink responsibly. For legal drinking age only.
        </p>
      </div>
    </footer>
  )
}
