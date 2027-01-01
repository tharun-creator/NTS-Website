import React, { useRef, useState } from 'react'
import { findBottle } from '../../bottles'
import { gsap, useGsap } from '../../motion'

// [name, tip, glass]. `mix` is how much of the drink is mixer.
const SERVES = {
  Whisky: [
    ['Neat', 'Nothing added. Give it a minute in the glass.', { fill: 0.3 }],
    ['On the rocks', 'Big ice melts slowly and keeps it cool.', { fill: 0.45, ice: 2 }],
    ['With water', 'A small splash opens it up.', { fill: 0.5, mix: 0.4 }],
    ['With soda', 'Tall glass, plenty of ice, soda to the top.', { tall: true, fill: 0.8, ice: 4, mix: 0.6, bubbles: true }],
  ],
  Brandy: [
    ['Neat', 'Warm the glass in your hand.', { fill: 0.3 }],
    ['On ice', 'One large cube, no rush.', { fill: 0.4, ice: 1 }],
    ['Warm water', 'A gentle top-up for cool evenings.', { fill: 0.6, mix: 0.5 }],
    ['With soda', 'Tall glass, ice, soda to the top.', { tall: true, fill: 0.8, ice: 4, mix: 0.6, bubbles: true }],
  ],
  Rum: [
    ['With cola', 'Ice first, rum next, cola last.', { tall: true, fill: 0.82, ice: 4, mix: 0.25, bubbles: true, garnish: '#c9d63a' }],
    ['Lime and soda', 'Squeeze the lime in before the soda.', { tall: true, fill: 0.8, ice: 3, mix: 0.6, bubbles: true, garnish: '#8fbf2f' }],
    ['On ice', 'Short glass, two cubes.', { fill: 0.45, ice: 2 }],
    ['Neat', 'Nothing added.', { fill: 0.3 }],
  ],
  Vodka: [
    ['Chilled', 'Straight from the freezer into a cold glass.', { fill: 0.35 }],
    ['Soda and lime', 'Ice, vodka, soda and a wedge of lime.', { tall: true, fill: 0.8, ice: 4, mix: 0.6, bubbles: true, garnish: '#8fbf2f' }],
    ['With lemonade', 'Tall, cold and easy.', { tall: true, fill: 0.82, ice: 3, mix: 0.5, bubbles: true, garnish: '#f4d22e' }],
    ['Crushed ice', 'Pack the glass, then pour over.', { fill: 0.6, ice: 6, garnish: '#f59a1e' }],
  ],
}

const ICE = [[62, 140, -12], [108, 126, 14], [84, 104, 8], [104, 160, -8], [66, 170, 16], [88, 146, -4]]

function Glass({ glass, liquid }) {
  const { tall, fill, ice = 0, mix = 0, bubbles, garnish } = glass
  const top = tall ? 36 : 92
  const level = 214 - (214 - top) * fill
  const wall = `M42 ${top} L52 214 Q53 222 62 222 H118 Q127 222 128 214 L138 ${top}`
  const clip = `M46 ${level} H134 L126 214 Q125 218 119 218 H61 Q55 218 54 214 Z`
  return (
    <svg viewBox="0 0 180 250" aria-hidden="true">
      <ellipse cx="90" cy="230" rx="62" ry="8" fill="#000" opacity="0.18" />
      <path d={clip} fill={liquid} opacity={1 - mix * 0.55} />
      <ellipse cx="90" cy={level} rx={45 - ((level - top) / (214 - top)) * 9} ry="5" fill="#fff" opacity="0.35" />
      {ICE.slice(0, ice).map(([x, y, turn], index) => (
        <rect key={index} x={x - 16} y={Math.max(level - 8, y) - 16} width="32" height="32" rx="7" fill="#fff" fillOpacity="0.32" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" transform={`rotate(${turn} ${x} ${Math.max(level - 8, y)})`} />
      ))}
      {bubbles && [[70, 190], [96, 172], [112, 196], [82, 128], [104, 96], [74, 84]].map(([x, y]) => (y > level + 8 ? <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#fff" opacity="0.65" /> : null))}
      <path d={wall} fill="#fff" fillOpacity="0.14" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="90" cy={top} rx="48" ry="7" fill="none" stroke="#fff" strokeWidth="3" />
      <path d={`M56 ${top + 16} L63 200`} stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      {garnish && (
        <g transform={`translate(132 ${top}) rotate(18)`}>
          <circle r="19" fill={garnish} stroke="#fff" strokeWidth="3" />
          {[0, 60, 120].map((turn) => (
            <path key={turn} d="M-15 0 H15" stroke="#fff" strokeWidth="2" transform={`rotate(${turn})`} />
          ))}
        </g>
      )}
    </svg>
  )
}

export default function Serves({ product, bg, scroller }) {
  const ref = useRef(null)
  const [on, setOn] = useState(null)
  const liquid = findBottle(product.slug).stream ?? findBottle(product.slug).color
  const clear = findBottle(product.slug).clear
  const cards = SERVES[product.category]
  const colours = ['#f3ead8', '#e9542e', bg, '#a7a7a7']

  useGsap(ref, () => {
    ref.current.querySelectorAll('[data-card]').forEach((card, index) => {
      const scrollTrigger = { trigger: card, scroller: scroller.current, start: 'top 88%' }
      gsap.fromTo(card.querySelector('[data-window]'), { clipPath: 'inset(100% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% round 28px)', duration: 1.1, ease: 'xpInOut', delay: index * 0.08, scrollTrigger })
      gsap.from(card.querySelector('[data-art]'), { scale: 1.4, duration: 1.6, ease: 'xpOut', delay: index * 0.08, scrollTrigger })
      gsap.from(card.querySelector('[data-cap]'), { yPercent: 110, duration: 0.9, ease: 'xpOut', delay: 0.4 + index * 0.08, scrollTrigger })
    })
    // Every other column drifts the opposite way as the page moves.
    ref.current.querySelectorAll('li').forEach((item, index) => {
      const way = index % 2 ? 1 : -1
      gsap.fromTo(item, { yPercent: -way * 5 }, { yPercent: way * 5, ease: 'none', scrollTrigger: { trigger: ref.current, scroller: scroller.current, scrub: true } })
    })
  })

  return (
    <section ref={ref} className="xp-serves">
      <div className="xp-serves__head">
        <h2 data-lines className="xp-display">
          How to pour it
        </h2>
        <p data-lines>Four easy ways with {product.brandName} {product.productText}. Drink responsibly.</p>
      </div>
      <ul>
        {cards.map(([name, tip, glass], index) => (
          <li key={name}>
            <button
              data-card
              type="button"
              className="xp-serve"
              data-on={on === name}
              aria-label={`${name}: ${tip}`}
              onClick={() => setOn((value) => (value === name ? null : name))}
            >
              <span data-window className="xp-serve__window" style={{ background: colours[index] }}>
                <span data-art className="xp-serve__art">
                  {/* A clear spirit needs a darker card to be seen. */}
                  <Glass glass={glass} liquid={clear && index === 0 ? '#9fc4cc' : liquid} />
                </span>
                <span className="xp-serve__tip" aria-hidden="true">
                  {tip}
                </span>
              </span>
              <span className="xp-serve__cap" aria-hidden="true">
                <span data-cap>{name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
