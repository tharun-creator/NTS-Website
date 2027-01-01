import React from 'react'
import { companyFacts, facilityStats, machineryList } from '../../data/siteData'
import { Floaties, PillButton } from '../ui/Controls'

const FLOATIES = [
  ['ice', 62, 6, 9, -35, 18],
  ['ice', 92, 58, 12, -25, -16],
]

// kind, left %, top %, size px, turn
const CLUSTER = [
  ['ice', 2, 8, 110, -10],
  ['ice', 66, 0, 90, 18],
  ['ice', 16, 62, 80, 24],
]

export default function Facility() {
  return (
    <section id="facility" className="xp-facility">
      <Floaties items={FLOATIES} />
      <h2 data-lines className="xp-display">
        Made in Canacona
      </h2>
      <div className="xp-facility__grid">
        <figure data-pop="0">
          <video src="/videos/operating-proof-bottle.mp4" autoPlay muted loop playsInline preload="metadata" aria-label="NTS bottle product video" />
        </figure>
        <div>
          <div className="xp-facility__cluster" aria-hidden="true">
            {CLUSTER.map(([kind, left, top, size, turn], index) => (
              <i key={index} data-pop={turn} style={{ left: `${left}%`, top: `${top}%`, width: size }}>
                <b className={`xp-float xp-float--${kind}`} style={{ '--turn': `${turn}deg` }} />
              </i>
            ))}
          </div>
          <h3 data-lines>Built for clean, controlled production</h3>
          <p data-lines>
            NTS operates from a three-acre facility in {companyFacts.facility}, with road access through a state highway
            connected to NH 66.
          </p>
          <PillButton variant="pour" tone="black" href="/distillery">
            View distillery
          </PillButton>
        </div>
      </div>
          <dl>
            {facilityStats.map((stat) => (
              <div key={stat.label} data-pop="0">
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
          <ul aria-label="Machinery">
            {machineryList.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
    </section>
  )
}
