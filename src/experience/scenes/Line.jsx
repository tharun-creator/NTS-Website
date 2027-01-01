import React, { useRef } from 'react'
import { companyFacts, facilityStats, machineryList, productCollectionItems } from '../../data/siteData'
import { BOTTLES } from '../bottles'
import { gsap, useBelt, useGsap, ScrollTrigger } from '../motion'
import { PillButton } from '../ui/Controls'
import Conveyor from './Conveyor'
import FillingBottle from './FillingBottle'

const ON_BELT = BOTTLES.map((bottle) => bottle.slug)
const BELT = [...new Set([...ON_BELT, ...productCollectionItems.filter((item) => item.slug.startsWith('zipper')).map((item) => item.slug)])]
// Bonded warehouse and production figures, without the property size.
const CAPACITY = facilityStats.slice(1)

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
  const bottleRef = useRef(null)
  const conveyorRef = useRef(null)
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
    let progress = 0
    const trigger = ScrollTrigger.create({
      trigger: fillRef.current,
      start: 'top 60%',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress = self.progress
      },
    })
    progress = trigger.progress
    // The liquid keeps rippling while the section is on screen.
    const tick = (time) => {
      const box = fillRef.current.getBoundingClientRect()
      if (box.bottom < 0 || box.top > window.innerHeight) return
      bottleRef.current.draw(progress, time)
      const through = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)))
      const shown = Math.min(cards.length - 1, Math.floor(through * cards.length))
      cards.forEach((card, index) => card.toggleAttribute('data-on', index === shown))
      const lit = compact.matches
        ? Math.floor(((through - 0.27) / 0.16) * steps.length)
        : Math.floor(((progress - 0.17) / 0.26) * steps.length)
      steps.forEach((step, index) => step.toggleAttribute('data-off', index > lit))
    }
    gsap.ticker.add(tick)
    bottleRef.current.draw(progress, 0)
    tick(0)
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
          <FillingBottle ref={bottleRef} />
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
