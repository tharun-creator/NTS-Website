import React, { useEffect, useRef } from 'react'
import { productCollectionItems } from '../../data/siteData'
import { cardColours, thumb } from '../bottles'
import { gsap, SplitText, useGsap } from '../motion'

// Anton letters are about half as wide as they are tall, so this fills the card.
const fit = (text) => `min(${Math.round(190 / text.length)}cqw, 30cqw)`

function Words({ product }) {
  const lines = [
    ['NTS', false],
    [product.brandName, true],
    [product.productText, false],
    ['Bottled in Goa', true],
  ]
  return (
    <span className="xp-card__words" aria-hidden="true">
      {[0, 1, 2, 3].map((copy) => (
        <span key={copy}>
          {lines.map(([text, big]) => (
            <span key={text} style={big ? { fontSize: fit(text) } : undefined}>
              {text}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

export function ProductCard({ product, index }) {
  const ref = useRef(null)
  const { bg, ink } = cardColours(product.slug)
  const set = (on) => {
    ref.current.dataset.on = on
  }

  // Without a mouse, the card passing the middle of the screen opens by itself.
  useEffect(() => {
    if (window.matchMedia('(hover: hover)').matches) return undefined
    const observer = new IntersectionObserver(([entry]) => set(entry.isIntersecting), { rootMargin: '-49% 0px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const follow = (event) => {
    if (event.pointerType !== 'mouse') return
    const box = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--x', `${event.clientX - box.left}px`)
    ref.current.style.setProperty('--y', `${event.clientY - box.top}px`)
  }

  return (
    <a
      ref={ref}
      className="xp-card"
      href={`/preview/products/${product.slug}`}
      aria-label={`${product.name}${product.comingSoon ? ', coming soon' : ''}`}
      style={{ '--bg': bg, '--ink': ink }}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return
        follow(event)
        set(true)
      }}
      onPointerMove={follow}
      onPointerLeave={(event) => event.pointerType === 'mouse' && set(false)}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
    >
      <span className="xp-card__face">
        <Words product={product} />
      </span>
      <span className="xp-card__bottle">
        <span style={{ animationDelay: `${index * -0.6}s` }}>
          <img src={thumb(product)} alt="" loading="lazy" />
        </span>
      </span>
      <span className="xp-card__look" aria-hidden="true">
        Look at
      </span>
      {product.comingSoon && <em>Coming soon</em>}
    </a>
  )
}

export function ProductGrid({ items }) {
  return (
    <ul className="xp-shelf">
      {items.map((product, index) => (
        <li key={product.slug}>
          <ProductCard product={product} index={index} />
        </li>
      ))}
    </ul>
  )
}

// The logo drops out from under the orange band above, then the name rises below it. Plays once.
function BrandMark() {
  const ref = useRef(null)

  useGsap(ref, () => {
    const part = (name) => ref.current.querySelector(`.xp-brandmark__${name}`)
    const name = SplitText.create(part('name'), { type: 'words,chars', mask: 'chars' })
    // Stacked on a narrow screen, a long drop would cross the heading, so it falls a short way.
    const stacked = window.matchMedia('(max-width: 820px)').matches
    gsap
      .timeline({ scrollTrigger: { trigger: ref.current, start: 'top 72%', once: true } })
      .from(part('logo'), { y: stacked ? -70 : -380, autoAlpha: stacked ? 0 : 1, duration: 1.1, ease: 'back.out(1.3)' })
      .fromTo(part('ring'), { scale: 1, autoAlpha: 0.9 }, { scale: 1.55, autoAlpha: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, '-=0.35')
      .from(name.chars, { yPercent: 110, duration: 0.6, ease: 'xpOut', stagger: 0.025 }, '<')
      .from(part('line'), { scaleX: 0, duration: 0.7, ease: 'xpInOut' }, '-=0.4')
  })

  return (
    <div ref={ref} className="xp-brandmark">
      <div className="xp-brandmark__seal">
        <span className="xp-brandmark__ring" aria-hidden="true" />
        <span className="xp-brandmark__logo">
          <img src="/logo.png" alt="" />
        </span>
      </div>
      <p className="xp-brandmark__name">NTS Blenders and Distillers</p>
      <span className="xp-brandmark__line" aria-hidden="true" />
    </div>
  )
}

export default function Products() {
  return (
    <section id="brands" className="xp-products">
      <div className="xp-products__head">
        <h2 data-lines className="xp-display">
          Every bottle we make
        </h2>
        <div className="xp-products__side">
          <BrandMark />
          <p data-lines>Whisky, brandy, rum and vodka from the NTS house portfolio. Pick a bottle to see it up close.</p>
        </div>
      </div>
      <ProductGrid items={productCollectionItems} />
    </section>
  )
}
