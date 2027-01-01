import React, { useRef, useState } from 'react'
import { BOTTLES } from '../bottles'
import { useStage } from '../three/useStage'
import { PillButton } from '../ui/Controls'

export default function Selector() {
  const [index, setIndex] = useState(0)
  const canvasRef = useRef(null)
  const { stage, failed } = useStage(canvasRef, { bottles: BOTTLES, background: '#E9542E' })
  const bottle = BOTTLES[index]

  const step = (by) => {
    const next = (index + by + BOTTLES.length) % BOTTLES.length
    setIndex(next)
    stage.current?.show(next, by)
  }

  return (
    <section className="xp-selector" aria-label="Browse our bottles">
      <div className="xp-selector__text" aria-live="polite">
        <h2 key={bottle.slug} className="xp-display">
          {bottle.brand}
        </h2>
        <p>{bottle.product}</p>
        <PillButton tone="black" variant="cap" href={`/preview/products/${bottle.slug}`}>
          See the bottle
        </PillButton>
      </div>
      <div className="xp-selector__stage">
        {failed ? (
          <img src={bottle.photo} alt={`${bottle.brand} ${bottle.product} bottle`} />
        ) : (
          <canvas ref={canvasRef} role="img" aria-label={`${bottle.brand} ${bottle.product} bottle in 3D`} />
        )}
      </div>
      <div className="xp-selector__nav">
        <PillButton tone="black" icon="←" onClick={() => step(-1)}>
          Previous
        </PillButton>
        <strong>
          {index + 1} / {BOTTLES.length}
        </strong>
        <PillButton tone="black" onClick={() => step(1)}>
          Next
        </PillButton>
      </div>
    </section>
  )
}
