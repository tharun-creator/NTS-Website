import React, { useRef } from 'react'
import { companyFacts } from '../../data/siteData'
import { gsap, useGsap } from '../motion'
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

// The left half of the bottle arc, from the outer top round to the middle; the
// right half mirrors it. Per place: [x %, base, height] on wide screens (units of
// --u), then on phones (vw).
const PLACES = [
  { at: [5.5, 29, 13], phone: [9, 52, 36] },
  { at: [8, 13, 14.5], phone: [25, 49, 38] },
  { at: [15, 5.5, 13], phone: [41, 47, 40] },
  { at: [25, 2.5, 14], phone: [9, 8, 40] },
  { at: [35, 1, 15], phone: [25, 5, 42] },
  { at: [45, 0, 16], phone: [41, 3, 44] },
]
const LEFT = ['zipper-lemon-lime-vodka', 'zipper-green-apple-vodka', 'canacona-tangy-twist-orange-vodka', 'east-coast-xxx-rum', 'east-coast-premium-malt-whisky', 'old-town-indian-blended-malt-whisky']
const RIGHT = ['zipper-orange-vodka', 'zipper-guava-vodka', 'canacona-zimmy-pop-kiwi-vodka', 'canacona-blast-berry-vodka', 'east-coast-indian-blended-brandy', 'wanted-999-vsop-brandy']
// Ice rests in mirrored pairs at the bottles' feet: [x %, base, size], then phones.
const ICE = [
  { at: [20, 1.5, 4.2], phone: [17, 0, 9] },
  { at: [40.5, -0.6, 3.2], phone: [33, -1, 7] },
]

const place = ({ at, phone }, mirrored) => ({
  '--x': `${mirrored ? 100 - at[0] : at[0]}%`,
  '--base': at[1],
  '--size': at[2],
  '--px': `${mirrored ? 100 - phone[0] : phone[0]}%`,
  '--pbase': phone[1],
  '--psize': phone[2],
})

// All the bottles, standing round the footer's links.
function Shelf() {
  const ref = useRef(null)

  useGsap(ref, () => {
    const shelf = ref.current
    const rise = gsap.from(shelf.querySelectorAll('.xp-shelf__item'), {
      y: 60,
      autoAlpha: 0,
      duration: 1.1,
      ease: 'xpOut',
      // Outer bottles first, both sides together.
      delay: (index, item) => Number(item.dataset.order) * 0.09,
      paused: true,
    })
    // Watches the screen, so it works in whichever box is scrolling.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        rise.play()
      },
      { threshold: 0.2 }
    )
    observer.observe(shelf)
    return () => observer.disconnect()
  })

  return (
    <div ref={ref} className="xp-shelf" aria-hidden="true">
      {[LEFT, RIGHT].map((slugs, side) =>
        slugs.map((slug, index) => {
          const image = `/experience/thumbs/${slug}.webp`
          return (
            <span key={slug} className="xp-shelf__item" data-order={index} style={place(PLACES[index], side === 1)}>
              <span className="xp-shelf__bottle">
                <img src={image} alt="" loading="lazy" />
                <img className="xp-shelf__reflection" src={image} alt="" loading="lazy" />
              </span>
            </span>
          )
        })
      )}
      {[0, 1].map((side) =>
        ICE.map((ice, index) => (
          <span key={`${side}-${index}`} className="xp-shelf__item xp-shelf__ice" data-order={3 + index * 2} style={place(ice, side === 1)}>
            <i />
          </span>
        ))
      )}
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
      <div className="xp-footer__stage">
      <Shelf />
      <div className="xp-footer__grid">
        <div className="xp-footer__mark">
          <img src="/logo.png" alt="" />
          <p>NTS Blenders and Distillers</p>
        </div>
        <nav aria-label="Pages">
          <p className="xp-kicker">Pages</p>
          {PAGES.map(([label, href]) => (
            <a key={label} href={href} className="xp-footer__big">
              <RollText>{label}</RollText>
            </a>
          ))}
        </nav>
        <div>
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
      </div>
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
