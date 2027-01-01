import React, { useEffect, useRef, useState } from 'react'
import { LOADER_PENDING, markLoaderSeen } from '../../components/motion/pageReady'
import { LABEL, Neck, PHOTO } from '../scenes/FillingBottle'

const CAP_MS = 4000

const decode = (src) => {
  const image = new Image()
  image.src = src
  return image.decode().catch(() => {})
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
// Asked for early, so the bottle is there for the first frame.
if (LOADER_PENDING) decode(PHOTO)

const Layer = ({ children }) => (
  <svg viewBox="0 0 368 1000" width="100%" height="100%" overflow="visible">
    {children}
  </svg>
)
const photo = <image href={PHOTO} width="368" height="1000" />

// First visit of a session: the bottle fills while the fonts and hero bottle
// load, is capped once they have, and the screen slides away.
export default function BottleLoader() {
  const [visible, setVisible] = useState(LOADER_PENDING)
  const panel = useRef(null)
  const liquid = useRef(null)
  const stream = useRef(null)
  const cap = useRef(null)

  useEffect(() => {
    if (!LOADER_PENDING) return undefined
    document.body.style.overflow = 'hidden'

    let cancelled = false
    const animations = []
    const run = (element, frames, options) => {
      const animation = element.animate(frames, { fill: 'forwards', ...options })
      animations.push(animation)
      return animation
    }
    // Rises from wherever the first pour has reached to `level`, a share of the photo's height.
    const pour = (level, options) => {
      run(liquid.current, [{ transform: `translateY(${level}%)` }], options)
      run(liquid.current.firstElementChild, [{ transform: `translateY(${-level}%)` }], options)
    }

    const heroReady = window.__xpHeroReady
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener('xp:hero-ready', resolve, { once: true }))
    const work = Promise.all([document.fonts?.ready, heroReady, wait(900)])

    const finish = async () => {
      if (cancelled) return
      pour(23.8, { duration: 900, easing: 'ease-in-out' })
      run(stream.current, { opacity: [1, 0] }, { duration: 200, delay: 800 })
      run(
        cap.current,
        [
          { transform: 'translate(65.2%, 43%) rotate(68deg)' },
          { transform: 'translate(22%, -4%) rotate(22deg)', offset: 0.5 },
          { transform: 'translate(0%, -7%) rotate(0deg)', offset: 0.75 },
          { transform: 'translate(0%, 0%) rotate(0deg)' },
        ],
        { duration: 650, delay: 800, easing: 'ease-in-out' }
      )
      const away = run(
        panel.current,
        { transform: ['translateY(0)', 'translateY(-100%)'] },
        { duration: 650, delay: 1550, easing: 'cubic-bezier(0.76, 0, 0.24, 1)' }
      )
      await wait(1850)
      if (cancelled) return
      markLoaderSeen()
      await away.finished
      if (cancelled) return
      document.body.style.overflow = ''
      setVisible(false)
    }
    // Cancelled animations reject; that only happens on unmount.
    Promise.race([work, wait(CAP_MS)]).then(finish).catch(() => {})

    return () => {
      cancelled = true
      animations.forEach((animation) => animation.cancel())
      document.body.style.overflow = ''
    }
  }, [])

  if (!visible) return null

  return (
    <div ref={panel} className="xp-loader" role="status" aria-label="Loading NTS Distillers">
      <div className="xp-loader__bottle" aria-hidden="true">
        {/* Empty glass: the photo with its colour drained. */}
        <img src={PHOTO} alt="" className="xp-bottle__empty" />
        <div ref={stream} className="xp-loader__stream" />
        <div className="xp-loader__glass">
          <div ref={liquid} className="xp-loader__liquid">
            <img src={PHOTO} alt="" />
            <svg viewBox="0 0 736 12" preserveAspectRatio="none">
              <path
                className="xp-bottle__surface"
                d={`M0 6 ${Array.from({ length: 16 }, (_, i) => `Q${i * 46 + 23} ${i % 2 ? 12 : 0} ${i * 46 + 46} 6`).join(' ')}`}
              />
            </svg>
          </div>
        </div>
        <div>
          <Layer>
            <clipPath id="xp-loader-print">
              <path d={LABEL} />
              <ellipse cx="182" cy="470" rx="66" ry="62" />
              <rect y="68" width="368" height="170" />
            </clipPath>
            <g clipPath="url(#xp-loader-print)">{photo}</g>
            <linearGradient id="xp-loader-neck">
              <stop offset="0" stopColor="#2a1206" stopOpacity="0.75" />
              <stop offset="0.14" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
              <stop offset="0.7" stopColor="#fff" stopOpacity="0.08" />
              <stop offset="0.86" stopColor="#fff" stopOpacity="0.45" />
              <stop offset="1" stopColor="#2a1206" stopOpacity="0.75" />
            </linearGradient>
            <Neck fill="url(#xp-loader-neck)" />
          </Layer>
        </div>
        <div ref={cap} className="xp-loader__cap">
          <Layer>
            <clipPath id="xp-loader-cap">
              <rect width="368" height="68" />
            </clipPath>
            <g clipPath="url(#xp-loader-cap)">{photo}</g>
          </Layer>
        </div>
      </div>
    </div>
  )
}
