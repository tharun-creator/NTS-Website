import React, { useRef } from 'react'
import Backdrops from './Backdrops'
import { companyFacts, facilityStats, machineryList, productCollectionItems } from '../../data/siteData'
import { BOTTLES } from '../bottles'
import { gsap, useBelt, useGsap, prefersReducedMotion } from '../motion'
import { useStage } from '../three/useStage'
import { PillButton } from '../ui/Controls'
import Conveyor from './Conveyor'

const ON_BELT = BOTTLES.map((bottle) => bottle.slug)
const BELT = [...new Set([...ON_BELT, ...productCollectionItems.filter((item) => item.slug.startsWith('zipper')).map((item) => item.slug)])]
// Bonded warehouse and production figures, without the property size.
const CAPACITY = facilityStats.slice(1)
// When each card is on screen, as fractions of the scroll (see lineupScene).
// They take turns: left, right, left, then a panel under the line-up.
const CARDS = [[0.12, 0.38], [0.34, 0.56], [0.52, 0.7], [0.88, 2]]
// When each backdrop fades in over the one before.
const SCENES = [0.02, 0.36, 0.54, 0.72]

const clamp = (value) => Math.min(1, Math.max(0, value))
const ease = (t) => t * t * (3 - 2 * t)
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
    const section = fillRef.current
    const steps = section.querySelectorAll('[data-step]')
    const cards = section.querySelectorAll('.xp-fill__cards > li')
    const scenes = section.querySelectorAll('[data-scene]')
    const phone = window.matchMedia('(max-width: 820px)')
    // Pins the scene and stacks the cards over it; without motion they stay in the flow.
    section.setAttribute('data-live', '')

    const tick = () => {
      const box = section.getBoundingClientRect()
      const screen = window.innerHeight
      if (box.top > screen) return (progress.current = 0)
      if (box.bottom < 0) return (progress.current = 1)
      const p = clamp((screen * 0.7 - box.top) / (box.height - screen * 0.3))
      // The belt and filling heads rest while the page scrolls, to keep it smooth.
      section.toggleAttribute('data-moving', Math.abs(p - progress.current) > 0.0002)
      progress.current = p

      cards.forEach((card, index) => {
        const [from, to] = CARDS[index]
        const last = index === cards.length - 1
        const u = clamp((p - from) / (last ? 0.07 : to - from))
        // A phone's card sits under the bottles, so each stays until the next is due.
        const until = phone.matches ? (CARDS[index + 1]?.[0] ?? to) : to - (last ? 0 : 0.02)
        card.toggleAttribute('data-on', p >= from && p < until)
        if (phone.matches) {
          card.style.transform = ''
          return
        }
        // Rises in, drifts while it is read, then carries on up.
        const rise = last ? 1 - ease(u) : u < 0.3 ? 1 - ease(u / 0.3) : u > 0.7 ? -ease((u - 0.7) / 0.3) : 0
        const drift = last ? 0 : (0.5 - u) * 60
        card.style.transform = `translate3d(0, ${rise * screen + drift}px, 0)`
        card.style.visibility = p > from && p < to ? 'visible' : 'hidden'
      })

      scenes.forEach((scene, index) => {
        const shown = ease(clamp((p - SCENES[index]) / 0.07))
        const covered = index < scenes.length - 1 && p > SCENES[index + 1] + 0.07
        scene.style.opacity = shown
        scene.style.visibility = shown > 0 && !covered ? 'visible' : 'hidden'
        scene.style.setProperty('--drift', clamp((p - SCENES[index]) / 0.3).toFixed(3))
      })

      const lit = Math.floor(((p - 0.37) / 0.12) * steps.length)
      steps.forEach((step, index) => step.toggleAttribute('data-off', index > lit))
    }
    gsap.ticker.add(tick)
    tick()
    return () => {
      gsap.ticker.remove(tick)
      section.removeAttribute('data-live')
      section.removeAttribute('data-moving')
      cards.forEach((card) => card.removeAttribute('style'))
      scenes.forEach((scene) => scene.removeAttribute('style'))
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
          <Backdrops />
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
