import React, { useRef, useState } from 'react'
import { gsap, useGsap } from '../../motion'
import { PRODUCT_FACTS } from '../../productFacts'
import { PillButton } from '../../ui/Controls'

function Disc({ label, value, back }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <li data-roll>
      <button type="button" className="xp-disc" aria-pressed={flipped} aria-label={`${label}: ${value}. ${back}`} onClick={() => setFlipped((turned) => !turned)}>
        <span data-rim className="xp-disc__rim" aria-hidden="true" />
        <span className="xp-disc__flip" aria-hidden="true">
          <span className="xp-disc__face">
            <small>{label}</small>
            <strong data-long={value.length > 9}>{value}</strong>
          </span>
          <span className="xp-disc__face xp-disc__face--back">
            <strong>{back}</strong>
          </span>
        </span>
      </button>
    </li>
  )
}

export default function Facts({ product, scroller }) {
  const ref = useRef(null)
  const facts = PRODUCT_FACTS[product.slug]
  const inside = [
    ['Ingredients', facts.ingredients.join(', ')],
    ['Strength', facts.abv],
    ['Tasting notes', facts.tastingNotes],
  ].filter(([, value]) => value)
  const discs = [
    ['Spirit', product.category, 'From the NTS house portfolio.'],
    [...facts.detail, `The ${product.brandName} range.`],
    facts.size ? ['Size', facts.size, 'As printed on the label.'] : ['Made in', 'Goa', 'At Canacona, Goa.'],
    ['NTS since', '1980', 'Begun in Pondicherry as NTS Wines.'],
  ]

  useGsap(ref, () => {
    const list = ref.current.querySelector('ul')
    const scrollTrigger = { trigger: list, scroller: scroller.current, start: 'top 85%' }
    gsap.from(list.querySelectorAll('[data-roll]'), { x: () => -window.innerWidth * 0.6, rotation: -300, autoAlpha: 0, duration: 1.4, ease: 'xpOut', stagger: 0.1, scrollTrigger })
    gsap.to(list.querySelectorAll('[data-rim]'), { rotation: 120, ease: 'none', scrollTrigger: { trigger: list, scroller: scroller.current, scrub: true } })
  })

  return (
    <section ref={ref} className="xp-facts">
      <div className="xp-facts__head">
        <h2 data-lines className="xp-display">
          {product.productText}
        </h2>
        <div>
          <p data-lines>{product.profile}</p>
          <p data-lines>{product.tastingNotes}</p>
          <PillButton tone="black" href="/contact">
            Request trade details
          </PillButton>
        </div>
      </div>
      <ul>
        {discs.map(([label, value, back]) => (
          <Disc key={label} label={label} value={value} back={back} />
        ))}
      </ul>
      <p className="xp-facts__hint">Tap a disc to turn it over.</p>
      {inside.length > 0 && (
        <dl className="xp-facts__inside">
          {inside.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
