import React, { useRef, useState } from 'react'
import { gsap, ScrollTrigger, DUR, useGsap, scrollToY } from '../motion'

// Width and height of each photo in /experience/history.
const PHOTOS = {
  'range-on-red': [1100, 619],
  'old-town-studio': [879, 1100],
  'range-on-rocks': [1100, 620],
  'brandy-studio': [879, 1100],
  'poolside': [1100, 825],
  'whisky-studio': [825, 1100],
  'shore': [1100, 689],
  'cooler': [874, 1100],
  'beach-hut': [1100, 728],
  'rum-serve': [619, 1100],
  'wanted-studio': [879, 1100],
  'splash': [619, 1100],
}

// Every entry restates something already published on the About or Distillery pages.
const ERAS = [
  ['1980', 'NTS Wines begins', 'NTS Wines begins in Pondicherry under Mr. N.T. Sambath.', 'range-on-red', 'old-town-studio', 22],
  ['UB Group', 'Distribution grows', 'Distribution expands through the CDL and Carew Phipson portfolios, covering rum, gin, vodka, beer and brandy labels.', 'range-on-rocks', 'brandy-studio', 17],
  ['McDowell’s', 'A wider portfolio', 'The portfolio grows with Traveller and Old Cask labels spanning brandy, whisky, gin and rum.', 'poolside', 'whisky-studio', 15.5],
  ['Goa', 'Our own facility', 'NTS establishes its Canacona facility and launches owned semi-premium brands across whisky, brandy and rum.', 'shore', 'cooler', 23.5],
  ['Today', '75,000 cases a month', 'The current setup supports 75,000 cases of monthly production, with a 25,000-case bonded warehouse.', 'beach-hut', 'rum-serve', 19],
  ['Next', '2,50,000 cases', 'The next phase raises planned monthly production toward 2,50,000 cases.', 'wanted-studio', 'splash', 21],
]

export default function History() {
  const ref = useRef(null)
  const tweenRef = useRef(null)
  const [era, setEra] = useState(0)

  useGsap(ref, () => {
    // Phones read it top to bottom; the sideways pin is for wider screens.
    const media = gsap.matchMedia()
    media.add('(min-width: 761px)', () => {
    const section = ref.current
    const track = section.querySelector('[data-track]')
    const bar = section.querySelector('[data-bar]')
    const distance = () => track.scrollWidth - window.innerWidth
    section.classList.add('is-sideways')

    tweenRef.current = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          bar.style.transform = `scaleX(${self.progress})`
          setEra(Math.round(self.progress * (ERAS.length - 1)))
        },
      },
    })

    section.querySelectorAll('[data-piece]').forEach((piece) => {
      const turn = Number(piece.dataset.piece)
      gsap.fromTo(
        piece,
        { autoAlpha: 0, y: 70, rotation: turn * 3 },
        {
          autoAlpha: 1,
          y: 0,
          rotation: turn,
          duration: DUR.reveal,
          ease: 'xpOut',
          // The first chapter is already on screen sideways, so it appears as the section arrives.
          scrollTrigger: piece.closest('article:first-child')
            ? { trigger: section, start: 'top 60%' }
            : { trigger: piece, containerAnimation: tweenRef.current, start: 'left 94%' },
        }
      )
    })
    // Later sections were measured before this one was pinned.
    ScrollTrigger.sort()
    ScrollTrigger.refresh()

    return () => {
      section.classList.remove('is-sideways')
      tweenRef.current = null
    }
    })
    return () => media.revert()
  })

  const step = (by) => {
    const trigger = tweenRef.current?.scrollTrigger
    if (!trigger) return
    const next = Math.min(ERAS.length - 1, Math.max(0, era + by))
    scrollToY(trigger.start + ((trigger.end - trigger.start) * next) / (ERAS.length - 1))
  }

  return (
    <section ref={ref} id="history" className="xp-history" aria-label="NTS history">
      <div data-track className="xp-history__track">
        {ERAS.map(([year, title, body, image, second, size]) => (
          <article key={year}>
            <p className="xp-history__year" style={{ '--year': `${size}vw` }} aria-hidden="true">
              {year}
            </p>
            <h3>
              <span className="sr-only">{year}: </span>
              {title}
            </h3>
            <p data-piece="0" className="xp-history__body">
              {body}
            </p>
            <div className="xp-history__photos">
              {[image, second].map((name, index) => {
                const [width, height] = PHOTOS[name]
                return (
                  <img
                    key={name}
                    data-piece={index ? '5' : '-7'}
                    className={height > width ? 'is-tall' : undefined}
                    src={`/experience/history/${name}.webp`}
                    width={width}
                    height={height}
                    loading="lazy"
                    decoding="async"
                    alt=""
                  />
                )
              })}
            </div>
          </article>
        ))}
      </div>
      <div className="xp-history__bar">
        <strong aria-live="polite">{ERAS[era][0]}</strong>
        <span>
          <i data-bar />
        </span>
        <button type="button" onClick={() => step(-1)} aria-label="Previous chapter" disabled={era === 0}>
          ←
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next chapter" disabled={era === ERAS.length - 1}>
          →
        </button>
      </div>
    </section>
  )
}
