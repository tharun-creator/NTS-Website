import React, { useEffect, useRef, useState } from 'react'
import { productCollectionItems } from '../../../data/siteData'
import { cardColours, thumb } from '../../bottles'
import { prefersReducedMotion } from '../../motion'
import { PillButton } from '../../ui/Controls'

// From the clearest liquid to the darkest.
const ORDER = [
  'zipper-lychee-vodka',
  'zipper-lemon-lime-vodka',
  'zipper-green-apple-vodka',
  'zipper-orange-vodka',
  'canacona-blast-berry-vodka',
  'canacona-zimmy-pop-kiwi-vodka',
  'canacona-tangy-twist-orange-vodka',
  'east-coast-premium-malt-whisky',
  'old-town-indian-blended-malt-whisky',
  'wanted-999-vsop-brandy',
  'east-coast-indian-blended-brandy',
  'east-coast-xxx-rum',
]
const RANGE = ORDER.map((slug) => productCollectionItems.find((item) => item.slug === slug))
const LAST = RANGE.length - 1

/** The page's scroll carries the bottles past; the slider and a tap move the same scroll. */
export default function Range({ scroller }) {
  const ref = useRef(null)
  const inputRef = useRef(null)
  const apply = useRef(() => {})
  const [active, setActive] = useState(0)
  const still = prefersReducedMotion()
  const product = RANGE[active]
  const { bg, ink } = cardColours(product.slug)

  useEffect(() => {
    const section = ref.current
    const track = section.querySelector('[data-track]')
    const bottles = [...track.children]
    const words = section.querySelectorAll('[data-word]')
    apply.current = (position) => {
      const step = bottles[0].offsetWidth
      track.style.transform = `translate3d(${-(position + 0.5) * step}px, 0, 0)`
      bottles.forEach((bottle, index) => {
        const near = Math.max(0, 1 - Math.abs(index - position))
        bottle.style.scale = 0.62 + near * 0.48
        bottle.style.opacity = 0.75 + near * 0.25
      })
      words.forEach((word, index) => {
        const amount = index ? position / LAST : 1 - position / LAST
        word.style.scale = 0.62 + amount * 0.38
        word.style.opacity = 0.35 + amount * 0.65
      })
      inputRef.current.value = position
      inputRef.current.style.setProperty('--done', `${(position / LAST) * 100}%`)
      setActive(Math.round(position))
    }

    const view = scroller.current
    const fromScroll = () => {
      const travel = section.offsetHeight - view.clientHeight
      const done = view.scrollTop - section.offsetTop
      apply.current(Math.min(1, Math.max(0, done / travel)) * LAST)
    }
    const move = still ? () => apply.current(Number(inputRef.current.value)) : fromScroll
    move()
    if (!still) view.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    return () => {
      view.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
    }
  }, [scroller, still])

  // Put the page where that bottle is in the middle.
  const go = (position, smooth) => {
    if (still) return apply.current(position)
    const view = scroller.current
    const travel = ref.current.offsetHeight - view.clientHeight
    const top = ref.current.offsetTop + (position / LAST) * travel
    view.dispatchEvent(new CustomEvent('xp-scroll-to', { detail: { top, smooth } }))
  }

  return (
    <section ref={ref} className="xp-range" data-still={still} style={{ '--range-bg': bg, '--range-ink': ink }}>
      <div className="xp-range__stage">
        <h2 className="sr-only">Every NTS bottle, from clear to dark</h2>
        <div className="xp-range__words" aria-hidden="true">
          <span data-word>Clear</span>
          <span data-word>Dark</span>
        </div>
        <div className="xp-range__window">
          <div data-track className="xp-range__track">
            {RANGE.map((item, index) => (
              <button key={item.slug} type="button" data-slug={item.slug} tabIndex={-1} aria-label={`Show ${item.name}`} onClick={() => go(index, true)}>
                <img src={thumb(item)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
        <div className="xp-range__info">
          <div aria-live="polite">
            <h3>{product.brandName}</h3>
            <p>{product.productText}</p>
          </div>
          <PillButton tone="black" href={`/preview/products/${product.slug}`}>
            See bottle
          </PillButton>
        </div>
        <input
          ref={inputRef}
          className="xp-range__slider"
          type="range"
          min="0"
          max={LAST}
          step="0.01"
          defaultValue="0"
          aria-label="Choose a bottle"
          aria-valuetext={product.name}
          onInput={(event) => go(Number(event.target.value), false)}
        />
      </div>
    </section>
  )
}
