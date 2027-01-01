import React, { useRef } from 'react'
import { useBelt } from '../motion'

const ITEMS = [
  ['Whisky', 'old-town-indian-blended-malt-whisky'],
  ['Brandy', 'wanted-999-vsop-brandy'],
  ['Rum', 'east-coast-xxx-rum'],
  ['Vodka', 'zipper-orange-vodka'],
]

export default function Ticker() {
  const ref = useRef(null)
  useBelt(ref, { speed: 110, pauseOnClick: true })

  return (
    <div ref={ref} className="xp-ticker" aria-label="Whisky, brandy, rum and vodka">
      <div data-track className="xp-ticker__track" aria-hidden="true">
        {[0, 1].map((half) => (
          <div key={half}>
            {[...ITEMS, ...ITEMS].map(([word, image], index) => (
              <span key={index}>
                {word}
                <img src={`/experience/thumbs/${image}.webp`} alt="" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
