import React, { useEffect, useRef, useState } from 'react'
import { onPageReady } from '../../components/motion/pageReady'
import { BOTTLES } from '../bottles'
import { cover, gsap, ScrollTrigger, prefersReducedMotion, scrollToY } from '../motion'

// The old homepage's line. Wide screens split each line around the bottle, so no word
// hides behind it. Phones stack it above the bottle.
const HEADLINE = { wide: [['NTS', 'BLENDERS'], ['BUILT TO', 'POUR']], tall: ['NTS', 'BLENDERS', 'BUILT TO POUR'] }
const LEAD = BOTTLES[0]

// Tells the loader that the heavy work is over.
const announce = () => {
  window.__xpHeroReady = true
  window.dispatchEvent(new Event('xp:hero-ready'))
}

export default function Hero() {
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)
  const [mode, setMode] = useState(() => (prefersReducedMotion() ? 'static' : 'loading'))

  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    let cancelled = false
    let cleanup = () => {}

    const start = async () => {
      const { createHeroScene } = await import('../three/heroScene')
      const scene = await createHeroScene(canvasRef.current, { spirit: LEAD, headline: HEADLINE })
      if (cancelled) return scene.dispose()

      let target = 0
      let progress = 0
      let visible = true
      let drawn = false
      const intro = { value: 0 }
      const stopWaiting = onPageReady(() => gsap.to(intro, { value: 1, duration: 1.6, ease: 'xpOut' }))
      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          target = self.progress
        },
      })
      target = progress = trigger.progress

      const tick = (time, deltaMs) => {
        if (!visible || cover.on) return
        const delta = Math.min(deltaMs / 1000, 0.05)
        progress += (target - progress) * Math.min(1, delta * 10)
        // The water surface follows the top edge of the section below.
        const next = sectionRef.current.nextElementSibling
        const edge = next ? next.getBoundingClientRect().top - canvasRef.current.getBoundingClientRect().top : Infinity
        scene.render(progress, time, delta, intro.value, edge)
        if (!drawn) {
          drawn = true
          announce()
        }
        sectionRef.current.dataset.started = progress > 0.06 ? 'true' : 'false'
      }
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
      })
      observer.observe(sectionRef.current)
      const move = (event) => {
        scene.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
        scene.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
      }
      window.addEventListener('pointermove', move, { passive: true })
      window.addEventListener('resize', scene.resize)
      gsap.ticker.add(tick)
      setMode('ready')

      cleanup = () => {
        stopWaiting()
        gsap.ticker.remove(tick)
        trigger.kill()
        observer.disconnect()
        window.removeEventListener('pointermove', move)
        window.removeEventListener('resize', scene.resize)
        scene.dispose()
      }
    }

    start().catch((error) => {
      console.error('3D hero unavailable', error)
      setMode('static')
      announce()
    })

    return () => {
      cancelled = true
      cleanup()
    }
  }, [])

  const openBottle = () => {
    const section = sectionRef.current
    scrollToY(section.offsetTop + (section.offsetHeight - window.innerHeight) * 0.42)
  }

  return (
    <section ref={sectionRef} className="xp-hero" data-mode={mode}>
      <div className="xp-hero__stage">
        <h1 className="xp-hero__title">
          {HEADLINE.wide.map((halves) => (
            <span key={halves[0]}>{halves.join(' ')} </span>
          ))}
        </h1>
        <p className="xp-hero__name">
          NTS Blenders and Distillers <span>Since 1980</span>
        </p>
        {mode !== 'static' && <canvas ref={canvasRef} className="xp-hero__canvas" aria-hidden="true" />}
        <img className="xp-hero__still" src={LEAD.photo} alt={`${LEAD.brand} ${LEAD.product} bottle`} />
        {mode === 'ready' && (
          <button type="button" className="xp-hero__tap" onClick={openBottle}>
            Open
          </button>
        )}
      </div>
    </section>
  )
}
