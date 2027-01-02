import React, { useRef } from 'react'
import { companyFacts, facilityStats, machineryList, productCollectionItems } from '../../data/siteData'
import { BOTTLES } from '../bottles'
import { gsap, useBelt, useGsap, ScrollTrigger, prefersReducedMotion } from '../motion'
import { useStage } from '../three/useStage'
import { PillButton } from '../ui/Controls'
import Conveyor from './Conveyor'

const ON_BELT = BOTTLES.map((bottle) => bottle.slug)
const BELT = [...new Set([...ON_BELT, ...productCollectionItems.filter((item) => item.slug.startsWith('zipper')).map((item) => item.slug)])]
// Bonded warehouse and production figures, without the property size.
const CAPACITY = facilityStats.slice(1)
// Where in the scroll each card takes over on phones (see lineupScene).
const CARDS = [0, 0.35, 0.56, 0.9]
const STANDING = ['old-town-indian-blended-malt-whisky', 'east-coast-premium-malt-whisky', 'wanted-999-vsop-brandy', 'east-coast-xxx-rum', 'east-coast-indian-blended-brandy']
const lineup = () => import('../three/lineupScene').then((module) => module.createLineup)

const hop = (event) => {
  if (event.pointerType !== 'mouse') return
  const image = event.currentTarget.firstElementChild
  if (gsap.isTweening(image)) return
  gsap
    .timeline()
    .to(image, { yPercent: -16, rotation: -6, duration: 0.25, ease: 'power2.out' })
    .to(image, { yPercent: 0, rotation: 0, duration: 0.4, ease: 'bounce.out' })
}

export default function Line() {
  const beltRef = useRef(null)
  const fillRef = useRef(null)
  const canvasRef = useRef(null)
  // Reduced motion shows the finished line-up.
  const progress = useRef(prefersReducedMotion() ? 1 : 0)
  const conveyorRef = useRef(null)
  const { failed } = useStage(canvasRef, { scene: lineup, progress })
  useBelt(beltRef, { speed: 60, drag: true, onMove: (distance) => conveyorRef.current.move(distance) })

  useGsap(fillRef, () => {
    const steps = fillRef.current.querySelectorAll('[data-step]')
    const section = fillRef.current
    const cards = section.querySelectorAll('.xp-fill__cards > li')
    // Phones pin the bottle and show one card at a time under it.
    const compact = window.matchMedia('(max-width: 820px)')
    const pin = () => {
      section.toggleAttribute('data-pinned', compact.matches)
      ScrollTrigger.refresh()
    }
    section.toggleAttribute('data-pinned', compact.matches)
    compact.addEventListener('change', pin)
    const tick = () => {
      const box = section.getBoundingClientRect()
      const screen = window.innerHeight
      if (box.top > screen) return (progress.current = 0)
      if (box.bottom < 0) return (progress.current = 1)
      progress.current = Math.min(1, Math.max(0, (screen * 0.7 - box.top) / (box.height - screen * 0.3)))
      const shown = CARDS.filter((from) => progress.current >= from).length - 1
      cards.forEach((card, index) => card.toggleAttribute('data-on', index === shown))
      const lit = Math.floor(((progress.current - 0.36) / 0.17) * steps.length)
      steps.forEach((step, index) => step.toggleAttribute('data-off', index > lit))
    }
    gsap.ticker.add(tick)
    tick()
    return () => {
      gsap.ticker.remove(tick)
      compact.removeEventListener('change', pin)
      section.removeAttribute('data-pinned')
    }
  })

  return (
    <section className="xp-line">
      <div className="xp-line__head">
        <h2 data-lines className="xp-display">
          Bottle by bottle
        </h2>
        <PillButton tone="black" href="/contact">
          Contract bottling
        </PillButton>
      </div>
      <div ref={beltRef} className="xp-belt">
        <div data-track>
          {[0, 1].map((half) => (
            <div key={half} aria-hidden={half === 1}>
              {BELT.map((slug) => (
                <a key={slug} href={`/preview/products/${slug}`} tabIndex={-1} draggable={false} onPointerEnter={hop}>
                  <img src={`/experience/thumbs/${slug}.webp`} alt="" draggable={false} />
                </a>
              ))}
            </div>
          ))}
        </div>
        <Conveyor ref={conveyorRef} />
      </div>
      <div ref={fillRef} className="xp-fill">
        <div className="xp-fill__stage">
        <div className="xp-fill__bottle">
          {failed ? (
            <div className="xp-fill__still">
              {STANDING.map((slug) => (
                <img key={slug} src={`/experience/thumbs/${slug}.webp`} alt="" />
              ))}
            </div>
          ) : (
            <canvas ref={canvasRef} role="img" aria-label="Old Town, East Coast and Wanted 999 bottles coming together in a line" />
          )}
        </div>
        <ol className="xp-fill__cards">
          <li>
            <article>
              <p className="xp-kicker">Private label and contract bottling</p>
              <h3>Your brand, bottled in Goa</h3>
              <p>
                NTS welcomes enquiries for manufacturing tie-ups, private label discussions, distribution and trade
                collaboration.
              </p>
            </article>
          </li>
          <li>
            <article>
              <p className="xp-kicker">Our machinery</p>
              <h3>On our line</h3>
              <ul>
                {machineryList.map((item) => (
                  <li key={item} data-step>
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          </li>
          <li>
            <article>
              <p className="xp-kicker">{companyFacts.facility}</p>
              <h3>Room to grow</h3>
              <dl>
                {CAPACITY.map((stat) => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </li>
          <li>
            <article>
              <p className="xp-kicker">Start a conversation</p>
              <h3>Let&rsquo;s bottle yours</h3>
              <p>Tell us the spirit, the pack and the market you have in mind.</p>
              <PillButton href="/contact">Send an enquiry</PillButton>
              <a href={`mailto:${companyFacts.salesEmail}`}>{companyFacts.salesEmail}</a>
              <a href={`tel:${companyFacts.whatsapp.replace(/\s/g, '')}`}>{companyFacts.whatsapp}</a>
            </article>
          </li>
        </ol>
        </div>
      </div>
    </section>
  )
}
