import React, { useEffect, useMemo, useRef, useState } from 'react'
import { productCollectionItems } from '../../data/siteData'
import { cardColours, findBottle } from '../bottles'
import { prefersReducedMotion, useReveals, useViewScroll } from '../motion'
import { PRODUCT_FACTS } from '../productFacts'
import { useStage } from '../three/useStage'
import Footer from './Footer'
import { ProductGrid } from './Products'
import Facts from './product/Facts'
import Range from './product/Range'
import Serves from './product/Serves'

// Everything under the hero. Built after the bottle has landed, so the flight stays smooth.
function Below({ product, index, bg, scroller }) {
  const ref = useRef(null)
  const others = [1, 2, 3, 4].map((step) => productCollectionItems[(index + step) % productCollectionItems.length])
  useReveals(ref, scroller)

  return (
    <div ref={ref}>
      <Serves product={product} bg={bg} scroller={scroller} />
      <Facts product={product} scroller={scroller} />
      <Range scroller={scroller} />

      <section className="xp-view__more">
        <h2 data-lines>More behind the glass</h2>
        <ProductGrid items={others} />
      </section>

      <Footer />
    </div>
  )
}

export default function ProductView({ slug, onClose, arrived }) {
  const viewRef = useRef(null)
  const holderRef = useRef(null)
  const backRef = useRef(null)
  const progress = useRef(0)
  const index = productCollectionItems.findIndex((item) => item.slug === slug)
  const product = productCollectionItems[index]
  const spirit = findBottle(slug)
  const { bg, ink } = cardColours(slug)
  const still = prefersReducedMotion()
  const bottles = useMemo(() => [spirit], [spirit])
  const showcase = useMemo(() => ({ word: product.category, ink }), [product.category, ink])
  const { stage, failed, ready } = useStage(holderRef, { bottles, background: bg, showcase, progress, wait: arrived })
  const [landed, setLanded] = useState(false)
  const flat = still || failed
  const { size } = PRODUCT_FACTS[slug]
  useViewScroll(viewRef)

  useEffect(() => {
    let current = true
    arrived.then(() => current && setLanded(true))
    return () => {
      current = false
    }
  }, [arrived])

  useEffect(() => {
    backRef.current.focus({ preventScroll: true })
    document.title = `${product.name} | NTS preview`
  }, [product])

  useEffect(() => {
    const move = (event) => {
      if (!stage.current) return
      stage.current.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
      stage.current.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [stage])

  return (
    <div
      ref={viewRef}
      className="xp-view"
      style={{ '--bg': bg, '--ink': ink }}
      onScroll={() => {
        progress.current = viewRef.current.scrollTop / viewRef.current.clientHeight
      }}
    >
      <div>
        <section className="xp-view__hero" data-ready={ready}>
          <h1 className="sr-only">{product.name}</h1>
          {!flat && <div ref={holderRef} className="xp-view__stage" role="img" aria-label={`${product.name} bottle in 3D`} />}
          <img className="xp-view__still" src={spirit.photo} alt={flat ? `${product.name} bottle` : ''} data-hidden={ready && !flat} />
          {!flat && <button type="button" className="xp-view__spin" aria-label="Spin the bottle" onClick={() => stage.current?.spin()} />}
          <div className="xp-view__bar">
            <button ref={backRef} type="button" className="xp-view__back" onClick={onClose}>
              ← All bottles
            </button>
            <strong>{[size, product.productText].filter(Boolean).join(' · ')}</strong>
            <span>{product.comingSoon ? 'Coming soon' : flat ? '' : 'Tap the bottle'}</span>
          </div>
        </section>

        {landed && <Below product={product} index={index} bg={bg} scroller={viewRef} />}
      </div>
    </div>
  )
}
