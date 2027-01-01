import React from 'react'
import { companyFacts } from '../../data/siteData'
import { scrollToId } from '../motion'
import { Floaties, PillButton } from '../ui/Controls'

// kind, left %, top %, size vmin, scroll speed, turn
const FLOATIES = [
  ['ice', 20, 1, 20, -18, 14],
  ['ice', 79, 2, 13, -26, -22],
  ['ice', 58, 44, 24, -14, 26],
  ['ice', -3, 58, 17, -22, -12],
  ['ice', 47, 76, 14, -28, 40],
  ['ice', 87, 68, 21, -12, 18],
]

const WAVE = 'M0,30 C240,12 480,48 720,30 S1200,12 1440,30 S1920,48 2160,30 S2640,12 2880,30'

const RING = 'Four decades in spirits · Since 1980 · Canacona, Goa · '

export default function Story() {
  return (
    <section id="about" className="xp-story">
      {/* The waterline: two identical halves, so it can drift forever. */}
      <svg className="xp-wave" viewBox="0 0 2880 60" preserveAspectRatio="none" aria-hidden="true">
        <path className="xp-wave__body" d={`${WAVE} L2880,60 L0,60 Z`} />
        <path className="xp-wave__rim" d={WAVE} />
      </svg>
      <Floaties items={FLOATIES} />
      <div className="xp-story__text">
        <h2 data-lines className="xp-display">
          From NTS Wines to Goa manufacturing
        </h2>
        <div className="xp-story__row">
          <p data-lines>
            NTS began in {companyFacts.founded} in {companyFacts.origin} as NTS Wines under {companyFacts.founder}. Today the
          business is anchored by a manufacturing unit at {companyFacts.facility}.
        </p>
        <PillButton variant="cap" onClick={() => scrollToId('brands')}>
          See our bottles
          </PillButton>
        </div>
      </div>
      <figure className="xp-ring" data-pop="0">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <defs>
            <path id="xp-ring-path" d="M200,200 m-176,0 a176,176 0 1,1 352,0 a176,176 0 1,1 -352,0" />
          </defs>
          <text>
            <textPath href="#xp-ring-path" textLength="1100">
              {RING + RING}
            </textPath>
          </text>
        </svg>
        <img src="/banner/about-bottle-lineup.webp" alt="Five NTS bottles on a black plinth" loading="lazy" />
      </figure>
    </section>
  )
}
