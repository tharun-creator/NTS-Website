import React from 'react'

// Step text matches the operating steps on the current homepage.
const STEPS = [
  ['Prepare', 'Disciplined production flow, quality checks and practical batch control.', '/experience/thumbs/old-town-indian-blended-malt-whisky.webp', -6],
  ['Bottle', 'Rotary washing, vacuum filling, cap sealing, inspection, labelling, printing and packing.', '/experience/thumbs/east-coast-premium-malt-whisky.webp', 1],
  ['Dispatch', 'Bonded warehousing and highway access through Goa.', '/experience/thumbs/wanted-999-vsop-brandy.webp', 6],
]

export default function Process() {
  return (
    <section className="xp-process">
      <h2 data-lines className="xp-display">
        Three steps, one floor
      </h2>
      <ol>
        {STEPS.map(([title, body, image, turn], index) => (
          <li key={title}>
            <p className="xp-bubble" data-pop="0">
              {body}
            </p>
            <figure data-pop={turn}>
              <div className="xp-process__print">
                <img src={image} alt="" loading="lazy" />
              </div>
              <figcaption>
                {title}
                <small>Step {index + 1}</small>
              </figcaption>
            </figure>
          </li>
        ))}
      </ol>
    </section>
  )
}
