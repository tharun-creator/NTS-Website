import React, { forwardRef, useId, useImperativeHandle, useRef } from 'react'

// Wanted 999 poured from its own photo. All numbers are pixels in that image.
export const PHOTO = '/experience/thumbs/wanted-999-vsop-brandy.webp'
const WIDTH = 368
const HEIGHT = 1000
const BASE = 992 // inside bottom of the bottle
const NECK = 238 // where the neck band ends and the glass begins
const CAP = 68 // where the screw cap ends

// The printed parts, which look the same whether the bottle is full or empty.
export const LABEL =
  'M44 598 L62 581 125 573 200 572 260 575 300 582 322 598 322 662 336 670 336 716 320 724 320 808 300 826 240 848 185 852 125 848 65 826 46 808 46 722 33 712 33 672 46 664 Z'

const clamp = (value) => Math.min(1, Math.max(0, value))

// A rippling surface at height `y`, closed along the bottom.
function wave(y, size, time) {
  let path = `M-10 ${HEIGHT + 10}`
  for (let x = -10; x <= WIDTH + 10; x += 12) {
    path += ` L${x} ${(y + size * (Math.sin(x / 28 + time * 5) + 0.5 * Math.sin(x / 13 - time * 8))).toFixed(1)}`
  }
  return `${path} L${WIDTH + 10} ${HEIGHT + 10} Z`
}

// The threaded glass neck under the screw cap. The cap covers it until it lifts.
export function Neck({ fill }) {
  return (
    <g>
      {/* Wall, darkest at the sides where the glass is seen edge on. */}
      <path d="M142 68 V24 Q142 17 150 17 H218 Q226 17 226 24 V68 Z" fill={fill} />
      {/* Screw thread: each turn climbs from left to right. */}
      {[30, 40, 50].map((y) => (
        <g key={y} fill="none" strokeLinecap="round">
          <path d={`M139 ${y + 7} C 160 ${y + 9} 206 ${y + 1} 229 ${y - 3}`} stroke="#2a1206" strokeOpacity="0.6" strokeWidth="6" />
          <path d={`M139 ${y + 4.5} C 160 ${y + 6.5} 206 ${y - 1.5} 229 ${y - 5.5}`} stroke="#fff" strokeOpacity="0.85" strokeWidth="2.6" />
        </g>
      ))}
      {/* Locking ring above the label band. */}
      <rect x="135" y="57" width="98" height="11" rx="5.5" fill={fill} stroke="#2a1206" strokeOpacity="0.65" strokeWidth="1.5" />
      <path d="M141 60.5 H226" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
      {/* Rounded lip and the open mouth. */}
      <rect x="138" y="15" width="92" height="12" rx="6" fill={fill} stroke="#2a1206" strokeOpacity="0.65" strokeWidth="1.5" />
      <ellipse cx="184" cy="19" rx="39" ry="4.5" fill="#2a1206" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" />
      <path d="M150 28 V55 M219 30 V54" stroke="#fff" strokeOpacity="0.75" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  )
}

/** Starts full and capped; `draw(progress, time)` takes it from empty to there. */
const FillingBottle = forwardRef(function FillingBottle(_, ref) {
  const root = useRef(null)
  // The loader and the page each hold a bottle, so their SVG ids must differ.
  const uid = useId().replace(/:/g, '')
  const id = (name) => `${name}-${uid}`
  const url = (name) => `url(#${id(name)})`

  useImperativeHandle(ref, () => ({
    draw(progress, time) {
      const part = (name) => root.current.querySelector(`[data-part='${name}']`)
      const level = clamp((progress - 0.05) / 0.67)
      const y = BASE - level * (BASE - NECK)
      const pouring = clamp(level * 14) * clamp((1 - level) * 14)
      const surface = wave(y, 5 * pouring, time)
      part('liquid').setAttribute('d', surface)
      part('surface').setAttribute('d', surface)
      part('surface').style.opacity = level > 0.01 && level < 0.99 ? 1 : 0
      part('empty').style.display = level < 0.999 ? '' : 'none'

      const stream = part('stream')
      stream.style.opacity = pouring
      const sway = Math.sin(time * 9) * 2.5
      stream.setAttribute('d', `M184 -900 C ${184 + sway} -500 ${184 - sway} ${y * 0.4} 184 ${y + 4}`)
      stream.style.strokeWidth = 13 + Math.sin(time * 13) * 2

      // The cap waits beside the bottle, then arcs over and screws down.
      const capped = clamp((progress - 0.76) / 0.15)
      const away = (1 - capped) ** 2
      const lift = Math.sin(capped * Math.PI) * 130
      part('cap').setAttribute(
        'transform',
        `translate(${240 * away} ${430 * away - lift}) rotate(${away * 68} 184 38)`
      )
    },
  }))

  const photo = <image href={PHOTO} width={WIDTH} height={HEIGHT} />

  return (
    <svg ref={root} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Wanted 999 VSOP Brandy filling, then capped">
      <defs>
        <linearGradient id={id('neck')}>
          <stop offset="0" stopColor="#2a1206" stopOpacity="0.75" />
          <stop offset="0.14" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.86" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#2a1206" stopOpacity="0.75" />
        </linearGradient>
        <clipPath id={id('liquid')}>
          <path data-part="liquid" d={wave(NECK, 0, 0)} />
        </clipPath>
        <clipPath id={id('glass')}>
          <rect y={NECK} width={WIDTH} height={HEIGHT - NECK} />
        </clipPath>
        <clipPath id={id('print')}>
          <path d={LABEL} />
          <ellipse cx="182" cy="470" rx="66" ry="62" />
          <rect y={CAP} width={WIDTH} height={NECK - CAP} />
        </clipPath>
        <clipPath id={id('cap')}>
          <rect width={WIDTH} height={CAP} />
        </clipPath>
        <mask id={id('shape')} style={{ maskType: 'alpha' }}>
          {photo}
        </mask>
      </defs>

      {/* Empty glass: the photo with its colour drained, so the reflections remain. */}
      <g data-part="empty" clipPath={url('glass')} className="xp-bottle__empty" style={{ display: 'none' }}>
        {photo}
      </g>
      <g clipPath={url('liquid')}>
        <g clipPath={url('glass')}>{photo}</g>
      </g>
      <g mask={url('shape')}>
        <path data-part="surface" className="xp-bottle__surface" d="" />
      </g>
      <path data-part="stream" className="xp-bottle__stream" d="" />
      <g clipPath={url('print')}>{photo}</g>
      <Neck fill={url('neck')} />
      <g data-part="cap">
        <g clipPath={url('cap')}>{photo}</g>
      </g>
    </svg>
  )
})

export default FillingBottle
