import React, { forwardRef, useImperativeHandle, useRef } from 'react'

// The conveyor photo, with moving slats drawn over its still ones.
// All numbers are pixels in that image.
const WIDTH = 2128
const HEIGHT = 526
const TOP = 146 // back edge of the slats
const BOTTOM = 182 // front edge
const PITCH = 46
const FACE = 37
const LEAN = 0.056 // the slats point at a vanishing point above the middle

const back = (x) => x + (WIDTH / 2 - x) * LEAN
const point = (x, y) => `${x.toFixed(1)} ${y}`

function slats(shift) {
  let faces = ''
  let lips = ''
  for (let x = (shift % PITCH) - PITCH * 2; x < WIDTH + PITCH; x += PITCH) {
    faces += `M${point(back(x), TOP)} L${point(back(x + FACE), TOP)} L${point(x + FACE, BOTTOM)} L${point(x, BOTTOM)}Z`
    lips += `M${point(x + 1, BOTTOM - 1)} H${(x + FACE - 1).toFixed(1)}`
  }
  return { faces, lips }
}

/** `move(distance)` rolls the belt by that many screen pixels. */
const Conveyor = forwardRef(function Conveyor(_, ref) {
  const root = useRef(null)
  const faces = useRef(null)
  const lips = useRef(null)
  const still = slats(0)

  useImperativeHandle(ref, () => ({
    move(distance) {
      const width = root.current.clientWidth
      if (!width) return
      const next = slats((distance * WIDTH) / width)
      faces.current.setAttribute('d', next.faces)
      lips.current.setAttribute('d', next.lips)
    },
  }))

  return (
    <div ref={root} className="xp-conveyor" aria-hidden="true">
      <img src="/experience/conveyor.webp" alt="" width={WIDTH} height={HEIGHT} />
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <defs>
          <linearGradient id="xp-slat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a4e55" />
            <stop offset="1" stopColor="#646a73" />
          </linearGradient>
          <clipPath id="xp-slats">
            <path d={`M187 ${TOP} H1947 L1993 ${BOTTOM + 2} H143 Z`} />
          </clipPath>
        </defs>
        <g clipPath="url(#xp-slats)">
          <rect y={TOP} width={WIDTH} height={BOTTOM - TOP + 2} fill="#14161a" />
          <path ref={faces} d={still.faces} fill="url(#xp-slat)" />
          <path ref={lips} d={still.lips} stroke="#9aa0a8" strokeWidth="2" fill="none" />
        </g>
      </svg>
    </div>
  )
})

export default Conveyor
