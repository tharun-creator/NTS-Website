import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

const PRODUCTS = [
  { brand: 'OLD TOWN', product: 'Indian Blended Malt Whisky', name: 'OLD TOWN Indian Blended Malt Whisky', category: 'Whisky', style: 'Malt Blended', ghost: 'MALT WHISKY', origin: 'Canacona, Goa, India', image: '/bottles/old-town.webp', accent: '#e9a355', tagline: 'A malt blended whisky, built to lead the shelf.', description: 'Old Town Indian Blended Malt Whisky leads the NTS semi-premium portfolio with a label-forward malt blended whisky presence.' },
  { brand: 'EAST COAST', product: 'Premium Malt Whisky', name: 'EAST COAST Premium Malt Whisky', category: 'Whisky', style: 'Premium Malt', ghost: 'PREMIUM MALT', origin: 'Canacona, Goa, India', image: '/bottles/east-coast-premium-malt-whisky.webp', accent: '#7fd1e6', tagline: 'Premium malt, poured for the everyday table.', description: 'EAST COAST Premium Malt Whisky is part of the NTS semi-premium portfolio with a premium malt whisky identity.' },
  { brand: 'EAST COAST', product: 'xxx Rum', name: 'EAST COAST xxx Rum', category: 'Rum', style: 'XXX Rum', ghost: 'XXX RUM', origin: 'Canacona, Goa, India', image: '/bottles/east-coast-xxx-rum.webp', accent: '#e2833f', tagline: 'Bold rum character, off the Goa line.', description: 'EAST COAST xxx Rum brings a bold rum expression to the NTS portfolio with strong shelf recognition.' },
  { brand: 'EAST COAST', product: 'Indian Blended Brandy', name: 'EAST COAST Indian Blended Brandy', category: 'Brandy', style: 'Blended Brandy', ghost: 'INDIAN BRANDY', origin: 'Canacona, Goa, India', image: '/bottles/east-coast-indian-blended-brandy.webp', accent: '#d9799b', tagline: 'A smooth blended brandy, East Coast style.', description: 'EAST COAST Indian Blended Brandy carries the East Coast range with a smooth blended brandy identity.' },
  { brand: 'WANTED 999', product: 'Vsop Brandy', name: 'WANTED 999 Vsop Brandy', category: 'Brandy', style: 'VSOP Brandy', ghost: 'VSOP BRANDY', origin: 'Canacona, Goa, India', image: '/bottles/wanted-999-vsop-brandy.webp', accent: '#c9a13b', tagline: 'Rich VSOP brandy, built for recognition.', description: 'WANTED 999 Vsop Brandy is part of the NTS house portfolio, built around a rich VSOP brandy profile and strong shelf recognition.' },
]

// Positions are offsets from the spot where the hero bottle stands. x and y use the
// stage's own size (cqw, cqh). A negative y is further back on the counter.
const DESKTOP_POSITIONS = {
  hero: { x: '0cqw', y: '0cqh', scale: 1, opacity: 1, blur: 0, z: 20 },
  next: { x: '18cqw', y: '-6cqh', scale: 0.5, opacity: 0.75, blur: 1.5, z: 8 },
  prev: { x: '-18cqw', y: '-6cqh', scale: 0.5, opacity: 0.75, blur: 1.5, z: 8 },
  hiddenRight: { x: '60cqw', y: '-9cqh', scale: 0.35, opacity: 0, blur: 4, z: 2 },
  hiddenLeft: { x: '-60cqw', y: '-9cqh', scale: 0.35, opacity: 0, blur: 4, z: 2 },
}

const MOBILE_POSITIONS = {
  hero: { x: '0cqw', y: '0cqh', scale: 1, opacity: 1, blur: 0, z: 20 },
  next: { x: '34cqw', y: '-4cqh', scale: 0.55, opacity: 0.72, blur: 1, z: 8 },
  prev: { x: '-34cqw', y: '-4cqh', scale: 0.55, opacity: 0.72, blur: 1, z: 8 },
  hiddenRight: { x: '66cqw', y: '-6cqh', scale: 0.4, opacity: 0, blur: 3, z: 2 },
  hiddenLeft: { x: '-66cqw', y: '-6cqh', scale: 0.4, opacity: 0, blur: 3, z: 2 },
}

const TITLE_OPACITY = 0.6
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const wrap = (n) => (n + PRODUCTS.length) % PRODUCTS.length

// Bottle images have 3.8% empty space under the base, so the pivot and offset
// below put the base itself on --floor (set per layout in the styles).
const bottleStyle = {
  position: 'absolute', left: '50%', bottom: 'calc(var(--floor) - var(--h) * .038)', height: 'var(--h)',
  transform: 'translateX(-50%) translate3d(calc(var(--x, 0cqw) + var(--px, 0px)), var(--y, 0cqh), 0) scale(var(--scale, 1))',
  transformOrigin: '50% 96.2%', willChange: 'transform, opacity, filter', userSelect: 'none', pointerEvents: 'none',
}

const contactShadow = {
  position: 'absolute', left: '50%', bottom: '1.6%', width: 'calc(var(--h) * .42)', height: '4.4%', transform: 'translateX(-50%)',
  borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,.8), rgba(0,0,0,.45) 55%, transparent)',
}

const positionVars = (pos) => ({ '--x': pos.x, '--y': pos.y, '--scale': pos.scale, opacity: pos.opacity, filter: `blur(${pos.blur}px)`, zIndex: pos.z })

function applyPosition(node, pos) {
  if (node) gsap.set(node, { ...positionVars(pos), '--px': '0px' })
}

function moveTo(timeline, node, pos, duration) {
  if (node) timeline.to(node, { ...positionVars(pos), duration }, 0)
}

const arrowButton = { width: 46, height: 46, borderRadius: '50%', border: '1px solid rgba(255,255,255,.28)', background: 'rgba(0,0,0,.18)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', transition: 'background .2s ease, border-color .2s ease, transform .2s ease', flexShrink: 0 }

export default function SpiritCarousel() {
  const [active, setActive] = useState(0)
  const [detailOpen, setDetailOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 700)
  const activeRef = useRef(0), lockedRef = useRef(false), stageRef = useRef(null), bottleRefs = useRef([]), titleRef = useRef(null), infoRef = useRef(null), controlsRef = useRef(null), actionRef = useRef(null), detailRef = useRef(null), detailInfoRef = useRef(null)
  const dragRef = useRef({ id: null, x: 0, y: 0, active: false, moved: false })
  const current = PRODUCTS[active]
  const POSITIONS = isMobile ? MOBILE_POSITIONS : DESKTOP_POSITIONS

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 700)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useLayoutEffect(() => {
    bottleRefs.current.forEach((node, index) => {
      if (!node) return
      const a = activeRef.current
      const position = index === a ? POSITIONS.hero : index === wrap(a + 1) ? POSITIONS.next : index === wrap(a - 1) ? POSITIONS.prev : POSITIONS.hiddenRight
      applyPosition(node, position)
    })
    if (stageRef.current) gsap.set(stageRef.current, { '--accent': PRODUCTS[activeRef.current].accent })
  }, [isMobile])

  useEffect(() => {
    const preloaded = PRODUCTS.map((product) => { const image = new Image(); image.src = product.image; return image })
    return () => preloaded.forEach((image) => { image.src = '' })
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (detailOpen) { if (event.key === 'Escape') closeDetail(); return }
      if (event.key === 'ArrowRight') changeProduct(1)
      if (event.key === 'ArrowLeft') changeProduct(-1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [detailOpen])

  function resetParallax(animated = false) {
    const targets = [titleRef.current, ...bottleRefs.current].filter(Boolean)
    const vars = { '--px': '0px', duration: animated ? 0.45 : 0, ease: 'power3.out', overwrite: 'auto' }
    targets.forEach((node) => animated ? gsap.to(node, vars) : gsap.set(node, vars))
  }

  function changeProduct(direction) {
    if (lockedRef.current || detailOpen) return
    lockedRef.current = true
    const old = activeRef.current, next = wrap(old + direction), oldHero = bottleRefs.current[old], incoming = bottleRefs.current[next], entering = bottleRefs.current[wrap(old + direction * 2)], exiting = bottleRefs.current[wrap(old - direction)]
    applyPosition(entering, direction > 0 ? POSITIONS.hiddenRight : POSITIONS.hiddenLeft)
    gsap.killTweensOf([oldHero, incoming, entering, exiting, titleRef.current, infoRef.current, controlsRef.current, actionRef.current])
    // One duration and ease for all four bottles, so they read as one row sliding along the counter.
    const slide = isMobile ? 0.7 : 0.9
    const timeline = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: () => { activeRef.current = next; setActive(next); resetParallax(); lockedRef.current = false } })
    timeline.to(stageRef.current, { '--accent': PRODUCTS[next].accent, duration: slide }, 0)
    moveTo(timeline, oldHero, direction > 0 ? POSITIONS.prev : POSITIONS.next, slide)
    moveTo(timeline, incoming, POSITIONS.hero, slide)
    moveTo(timeline, entering, direction > 0 ? POSITIONS.next : POSITIONS.prev, slide)
    moveTo(timeline, exiting, direction > 0 ? POSITIONS.hiddenLeft : POSITIONS.hiddenRight, slide)
    timeline.to([titleRef.current, infoRef.current, controlsRef.current, actionRef.current], { opacity: 0, y: -12, filter: 'blur(5px)', duration: 0.28, stagger: 0.025 }, 0)
      .call(() => { activeRef.current = next; setActive(next) }, [], isMobile ? 0.3 : 0.38)
      .fromTo([infoRef.current, controlsRef.current, actionRef.current], { opacity: 0, y: 15, filter: 'blur(5px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.42, stagger: 0.04, ease: 'power3.out' }, isMobile ? 0.38 : 0.5)
      .fromTo(titleRef.current, { opacity: 0, y: 15, filter: 'blur(5px)' }, { opacity: TITLE_OPACITY, y: 0, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out' }, isMobile ? 0.38 : 0.5)
    if (reducedMotion()) timeline.progress(1)
  }

  function onPointerMove(event) {
    if (isMobile || !stageRef.current || lockedRef.current || dragRef.current.active || reducedMotion()) return
    const rect = stageRef.current.getBoundingClientRect(), x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
    if (titleRef.current) gsap.to(titleRef.current, { '--px': `${x * 8}px`, duration: 0.6, overwrite: 'auto' })
    const hero = bottleRefs.current[activeRef.current]
    if (hero) gsap.to(hero, { '--px': `${x * 4}px`, duration: 0.6, overwrite: 'auto' })
  }

  function onPointerDown(event) {
    if (lockedRef.current || detailOpen) return
    if (event.target.closest?.('button')) {
      dragRef.current.active = false
      return
    }
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: true, moved: false }
  }

  function onPointerUp(event) {
    const gesture = dragRef.current
    if (!gesture.active || gesture.id !== event.pointerId) return
    gesture.active = false
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) gesture.moved = true
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.15) changeProduct(dx < 0 ? 1 : -1)
    window.setTimeout(() => { gesture.moved = false }, 80)
  }

  function onPointerCancel(event) {
    if (dragRef.current.id === event.pointerId) {
      dragRef.current = { id: null, x: 0, y: 0, active: false, moved: false }
    }
  }

  const sideBottles = () => [-1, 1].map((step) => bottleRefs.current[wrap(activeRef.current + step)])

  function openDetail(force = false) {
    if (lockedRef.current || detailOpen || (!force && dragRef.current.moved)) return
    setDetailOpen(true)
    requestAnimationFrame(() => {
      const hero = bottleRefs.current[activeRef.current]
      gsap.killTweensOf([hero, titleRef.current, infoRef.current, controlsRef.current, actionRef.current])
      const timeline = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
        .set(hero, { zIndex: 45 }, 0)
        .to([titleRef.current, infoRef.current, controlsRef.current, actionRef.current], { opacity: 0, y: -24, filter: 'blur(8px)', duration: 0.4, stagger: 0.025 }, 0)
        .to(hero, { ...(isMobile ? { '--x': '0cqw', '--y': '-27cqh', '--scale': 0.75 } : { '--x': '-22cqw', '--y': '0cqh', '--scale': 1 }), filter: 'brightness(1.15)', duration: isMobile ? 0.65 : 0.85 }, 0.08)
        .fromTo(detailRef.current, { opacity: 0, yPercent: 7 }, { opacity: 1, yPercent: 0, duration: isMobile ? 0.55 : 0.8 }, 0.2)
        .fromTo(detailInfoRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.55 }, 0.4)
      // Side bottles would show through the light overlay, behind the text.
      timeline.to(sideBottles(), { opacity: 0, duration: 0.4 }, 0)
      if (reducedMotion()) timeline.progress(1)
    })
  }

  function closeDetail() {
    if (!detailOpen) return
    const hero = bottleRefs.current[activeRef.current]
    const timeline = gsap.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: () => { setDetailOpen(false); gsap.set(hero, { zIndex: POSITIONS.hero.z }); resetParallax() } })
      .to(detailInfoRef.current, { opacity: 0, y: 25, duration: 0.3 }, 0)
      .to(sideBottles(), { opacity: (i) => POSITIONS[i ? 'next' : 'prev'].opacity, duration: 0.45 }, isMobile ? 0.32 : 0.42)
      .to(detailRef.current, { opacity: 0, yPercent: 7, duration: isMobile ? 0.4 : 0.55 }, 0)
      .to(hero, { ...positionVars(POSITIONS.hero), zIndex: 45, filter: 'brightness(1) blur(0px)', duration: isMobile ? 0.6 : 0.8 }, 0.05)
      .to([infoRef.current, controlsRef.current, actionRef.current], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, stagger: 0.04 }, isMobile ? 0.32 : 0.42)
      .to(titleRef.current, { opacity: TITLE_OPACITY, y: 0, filter: 'blur(0px)', duration: 0.45 }, isMobile ? 0.32 : 0.42)
    if (reducedMotion()) timeline.progress(1)
  }

  return (
    <>
      <style>{`
        .nts-spirit-stage{font-synthesis:none;-webkit-tap-highlight-color:transparent}
        .nts-spirit-stage{background:linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),url('/banner/spirit-bar-bg.webp') center bottom/cover no-repeat #120803}
        @media (min-width:701px) and (orientation:portrait){.nts-spirit-stage{background:linear-gradient(180deg,rgba(0,0,0,.28) 0%,rgba(0,0,0,.2) 72%,#120803 86%),url('/banner/spirit-bar-bg.webp') center top/auto 86% no-repeat #120803}}
        .nts-spirit-stage{container-type:size;height:calc(100vh - 110px);min-height:560px}
        .nts-spirit-bottle{touch-action:pan-y;--floor:calc(max(100cqh, 52.1cqw) * .11);--h:min(72cqh, 80cqw)}
        .nts-spirit-bottle img{display:block;position:relative;height:100%;width:auto;max-width:none;touch-action:pan-y}
        @media (min-width:701px) and (orientation:portrait){.nts-spirit-bottle{--floor:26cqh;--h:min(44cqh, 90cqw)}}
        .nts-spirit-detail{scrollbar-width:thin}
        .nts-spirit-detail>.nts-spirit-detail-close{display:none!important}
        @media (max-width:760px){
          .nts-spirit-stage{height:calc(100svh - 121px)}
          .nts-spirit-ghost{top:39%!important;font-size:clamp(54px,17vw,76px)!important;opacity:.18!important}
          .nts-spirit-info{bottom:84px!important}
          .nts-spirit-controls{bottom:14px!important}
          .nts-spirit-action{right:14px!important;bottom:14px!important;height:38px}
          .nts-spirit-detail{padding:64px 18px 32px!important}
          .nts-spirit-detail-info{padding-top:34vh!important}
        }
        @media (max-width:700px){
          .nts-spirit-bottle{--floor:39cqh;--h:36cqh}
          .nts-spirit-stage{background:linear-gradient(180deg,rgba(0,0,0,.3) 0%,rgba(0,0,0,.2) 55%,#120803 70%),url('/banner/spirit-bar-bg.webp') center top/auto 70% no-repeat #120803}
          .nts-spirit-top-label{top:24px!important;left:16px!important}
          .nts-spirit-top-label>div{font-size:9px!important;letter-spacing:.17em!important;gap:7px!important}
          .nts-spirit-top-label span{width:20px!important}
          .nts-spirit-info{left:16px!important;right:16px!important;width:auto!important;max-width:none!important}
          .nts-spirit-info>div:first-child{font-size:8px!important;letter-spacing:.2em!important;margin-bottom:11px!important}
          .nts-spirit-info h2{font-size:clamp(26px,8vw,32px)!important;line-height:.92!important}
          .nts-spirit-info>div:nth-child(3){font-size:14px!important;margin-top:9px!important}
          .nts-spirit-info p{font-size:10.5px!important;line-height:1.45!important;margin-top:8px!important;max-width:355px!important}
          .nts-spirit-controls{left:16px!important;gap:6px!important}
          .nts-spirit-arrow{width:38px!important;height:38px!important}
          .nts-spirit-progress{margin-left:3px!important;gap:6px!important}
          .nts-spirit-progress-line{width:32px!important}
          .nts-spirit-action{font-size:clamp(14px,4.2vw,16.5px)!important;letter-spacing:-.04em!important;gap:3px!important;max-width:none!important;white-space:nowrap!important;line-height:1!important}
          .nts-spirit-action svg{width:18px!important;height:18px!important;flex-shrink:0}
          .nts-spirit-detail>.nts-spirit-detail-close{position:absolute!important;top:16px!important;right:16px!important;margin:0!important;width:42px!important;height:42px!important}
          .nts-spirit-stage>.nts-spirit-detail-close{top:16px!important;right:16px!important;width:42px!important;height:42px!important}
          .nts-spirit-detail-info{margin-left:0!important;max-width:none!important;padding-bottom:0!important}
          .nts-spirit-detail-info h2{font-size:clamp(42px,15vw,62px)!important}
          .nts-spirit-detail-info>p{font-size:18px!important;line-height:1.15!important}
          .nts-spirit-detail-stats{grid-template-columns:1fr!important;gap:0!important;margin:20px 0!important;padding:0!important}
          .nts-spirit-detail-stats>div{padding:12px 0;border-bottom:1px solid rgba(255,255,255,.14)}
          .nts-spirit-detail-stats>div:last-child{border-bottom:0}
          .nts-spirit-detail-section h3{font-size:clamp(28px,9vw,40px)!important;line-height:.94!important}
          .nts-spirit-detail-section p{font-size:14px!important;line-height:1.65!important}
          .nts-spirit-detail-end{min-height:20vh!important;margin-top:28px!important}
        }
        @media (max-width:420px){
          .nts-spirit-info{left:14px!important;right:14px!important}
          .nts-spirit-action{right:12px!important;font-size:14px!important}
        }
        @media (max-width:360px){
          .nts-spirit-info p{font-size:9.5px!important;line-height:1.4!important}
          .nts-spirit-action{font-size:14px!important;right:10px!important}
          .nts-spirit-controls{left:12px!important;gap:5px!important}
          .nts-spirit-arrow{width:36px!important;height:36px!important}
          .nts-spirit-progress{gap:5px!important;margin-left:2px!important}
          .nts-spirit-progress-line{width:26px!important}
        }
      `}</style>
      <section
        id="flavors"
        data-od-id="spirit-carousel"
        ref={stageRef}
        className="nts-spirit-stage"
        onPointerMove={onPointerMove}
        onPointerLeave={() => resetParallax(true)}
        onPointerDownCapture={onPointerDown}
        onPointerUpCapture={onPointerUp}
        onPointerCancelCapture={onPointerCancel}
        style={{
          position: 'relative',
          overflow: 'hidden',
          isolation: 'isolate',
          color: '#fff',
          touchAction: 'pan-y'
        }}
      >
        <div style={{ position: 'absolute', inset: 0, zIndex: -1, background: 'linear-gradient(90deg, rgba(0,0,0,.24), transparent 45%, rgba(0,0,0,.34))' }} />
        <div style={{ position: 'absolute', inset: 0, zIndex: -1, opacity: 0.06, backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%274%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 fill=%27%23000%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")', pointerEvents: 'none' }} />
        <div className="nts-spirit-top-label" style={{ position: 'absolute', top: 'clamp(24px, 4vh, 48px)', left: 'clamp(28px, 3.5vw, 60px)', zIndex: 30, pointerEvents: 'none' }}><div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'monospace', fontSize: 10, letterSpacing: '.22em', color: 'rgba(255,255,255,.7)', fontWeight: 700 }}><span style={{ width: 28, height: 1, background: 'var(--accent,#fff)', display: 'block' }} />OUR SPIRITS</div></div>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', zIndex: 2 }}><div ref={titleRef} className="nts-spirit-ghost" style={{ color: 'rgba(255,255,255,.27)', fontFamily: 'var(--font-jd-display, Arial Black, sans-serif)', fontSize: 'clamp(72px, 13.5vw, 215px)', lineHeight: 0.78, letterSpacing: '-.045em', whiteSpace: 'nowrap', transform: 'translate3d(var(--px,0px),0,0)', opacity: TITLE_OPACITY, userSelect: 'none', textShadow: '0 0 32px rgba(255,255,255,.035)' }}>{current.ghost}</div></div>
        {PRODUCTS.map((product, index) => (
          <div
            key={product.name}
            ref={(node) => { bottleRefs.current[index] = node }}
            className="nts-spirit-bottle"
            style={bottleStyle}
          >
            <span aria-hidden="true" style={contactShadow} />
            <img
              src={product.image}
              alt={product.name}
              draggable="false"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation()
                if (detailOpen) closeDetail()
                else if (!dragRef.current.moved) openDetail(true)
              }}
              style={{ cursor: 'pointer', pointerEvents: index === active ? 'auto' : 'none' }}
            />
          </div>
        ))}
        <div ref={infoRef} className="nts-spirit-info" style={{ position: 'absolute', left: 'clamp(28px, 3.5vw, 60px)', bottom: 'clamp(112px, 14vh, 152px)', width: 'min(390px, 34vw)', maxWidth: 'calc(100vw - 56px)', zIndex: 30 }}><div style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '.22em', color: 'rgba(255,255,255,.58)', marginBottom: 13 }}>PROPRIETARY DISTILLATION</div><h2 style={{ margin: 0, fontFamily: 'var(--font-jd-display, Arial Black, sans-serif)', fontSize: 'clamp(28px, 2.5vw, 40px)', lineHeight: 0.92, fontWeight: 900, letterSpacing: '-.02em' }}>{current.brand}</h2><div style={{ marginTop: 12, fontSize: 'clamp(14px, 1.05vw, 17px)', lineHeight: 1.25, fontWeight: 700 }}>{current.product}</div><p style={{ margin: '12px 0 0', color: 'rgba(255,255,255,.72)', fontSize: 12, lineHeight: 1.55, maxWidth: 350 }}>{current.description}</p></div>
        <div ref={controlsRef} className="nts-spirit-controls" style={{ position: 'absolute', left: 'clamp(28px, 3.5vw, 60px)', bottom: 'clamp(24px, 3.5vh, 42px)', display: 'flex', alignItems: 'center', gap: 10, zIndex: 40 }}><button className="nts-spirit-arrow" type="button" aria-label="Previous product" onPointerDown={(event) => event.stopPropagation()} onClick={() => changeProduct(-1)} style={arrowButton}><ArrowLeft size={18} /></button><button className="nts-spirit-arrow" type="button" aria-label="Next product" onPointerDown={(event) => event.stopPropagation()} onClick={() => changeProduct(1)} style={arrowButton}><ArrowRight size={18} /></button><div className="nts-spirit-progress" style={{ marginLeft: 6, display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '.18em', color: 'rgba(255,255,255,.8)' }}>{String(active + 1).padStart(2, '0')}</span><span className="nts-spirit-progress-line" style={{ width: 'clamp(54px, 6vw, 86px)', height: 1, background: 'rgba(255,255,255,.25)', position: 'relative', overflow: 'hidden' }}><span style={{ position: 'absolute', inset: 0, width: `${((active + 1) / PRODUCTS.length) * 100}%`, background: 'var(--accent,#fff)', transition: 'width .45s ease' }} /></span><span style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '.18em', color: 'rgba(255,255,255,.48)' }}>{String(PRODUCTS.length).padStart(2, '0')}</span></div></div>
        <button ref={actionRef} className="nts-spirit-action" type="button" onPointerDown={(event) => event.stopPropagation()} onClick={openDetail} style={{ position: 'absolute', right: 'clamp(28px, 3.5vw, 60px)', bottom: 'clamp(24px, 3.5vh, 42px)', height: 46, zIndex: 40, border: 0, background: 'none', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-jd-display, Arial Black, sans-serif)', fontSize: 'clamp(22px, 2.1vw, 34px)', fontWeight: 900, letterSpacing: '-.035em', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>EXPLORE {current.category.toUpperCase()} <ArrowRight size={25} strokeWidth={2.5} /></button>
        <div ref={detailRef} className="nts-spirit-detail" style={{ position: 'absolute', inset: 0, zIndex: 35, overflowY: 'auto', opacity: 0, pointerEvents: detailOpen ? 'auto' : 'none', background: 'radial-gradient(circle at 24% 46%, rgba(0,0,0,0) 0%, rgba(0,0,0,.02) 24%, rgba(0,0,0,.12) 34%, rgba(0,0,0,.4) 52%), linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.35) 45%, rgba(5,5,5,.65))', padding: '12vh clamp(28px, 7vw, 120px) 12vh' }}><button type="button" onClick={closeDetail} aria-label="Close details" className="nts-spirit-detail-close" style={{ position: 'fixed', top: 28, right: 32, zIndex: 50, width: 48, height: 48, borderRadius: '50%', border: '1px solid rgba(255,255,255,.25)', background: 'rgba(0,0,0,.3)', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><X size={20} /></button><div ref={detailInfoRef} className="nts-spirit-detail-info" style={{ marginLeft: '48%', maxWidth: 620, paddingTop: '10vh', paddingBottom: '10vh' }}><div style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '.22em', color: 'rgba(255,255,255,.5)' }}>PRODUCT {String(active + 1).padStart(2, '0')}</div><h2 style={{ margin: '12px 0 10px', fontFamily: 'Arial Black, sans-serif', fontSize: 'clamp(42px, 7vw, 92px)', lineHeight: .82, letterSpacing: '-.05em' }}>{current.brand}</h2><p style={{ margin: 0, fontSize: 'clamp(20px, 2vw, 30px)', fontWeight: 700 }}>{current.product}</p><div className="nts-spirit-detail-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, margin: '50px 0', padding: '24px 0', borderTop: '1px solid rgba(255,255,255,.18)', borderBottom: '1px solid rgba(255,255,255,.18)' }}><div><span style={{ display: 'block', color: 'rgba(255,255,255,.42)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.15em' }}>STYLE</span><strong style={{ display: 'block', marginTop: 8 }}>{current.style}</strong></div><div><span style={{ display: 'block', color: 'rgba(255,255,255,.42)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.15em' }}>CATEGORY</span><strong style={{ display: 'block', marginTop: 8 }}>{current.category}</strong></div><div><span style={{ display: 'block', color: 'rgba(255,255,255,.42)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.15em' }}>ORIGIN</span><strong style={{ display: 'block', marginTop: 8 }}>{current.origin}</strong></div></div><div className="nts-spirit-detail-section" style={{ borderTop: '1px solid rgba(255,255,255,.16)', paddingTop: 28 }}><div style={{ color: 'rgba(255,255,255,.45)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.18em' }}>01 / THE STORY</div><h3 style={{ margin: '12px 0', fontSize: 'clamp(28px, 4vw, 58px)', lineHeight: .92 }}>{current.tagline}</h3><p style={{ color: 'rgba(255,255,255,.68)', lineHeight: 1.7, maxWidth: 600 }}>{current.description}</p></div><div className="nts-spirit-detail-section" style={{ borderTop: '1px solid rgba(255,255,255,.16)', marginTop: 42, paddingTop: 28 }}><div style={{ color: 'rgba(255,255,255,.45)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.18em' }}>02 / HERITAGE</div><h3 style={{ margin: '12px 0', fontSize: 'clamp(28px, 4vw, 58px)', lineHeight: .92 }}>Built in Goa, rooted in 1980.</h3><p style={{ color: 'rgba(255,255,255,.68)', lineHeight: 1.7, maxWidth: 600 }}>NTS began in 1980 in Pondicherry and grew into a spirits operation anchored by its production facility in Canacona Industrial Estate, Goa.</p></div><div className="nts-spirit-detail-end" style={{ marginTop: 60, minHeight: '30vh', display: 'grid', placeItems: 'center', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,.16)' }}><div><div style={{ color: 'rgba(255,255,255,.45)', fontFamily: 'monospace', fontSize: 10, letterSpacing: '.18em' }}>END OF EDITION</div><h3 style={{ margin: '12px 0', fontSize: 'clamp(30px, 5vw, 70px)', lineHeight: .9 }}>{current.name}</h3></div></div></div></div>
        {detailOpen && <button type="button" onClick={closeDetail} aria-label="Close details" className="nts-spirit-detail-close" style={{ position: 'absolute', top: 28, right: 32, zIndex: 60, width: 48, height: 48, borderRadius: '50%', border: '1px solid rgba(255,255,255,.25)', background: 'rgba(0,0,0,.3)', color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><X size={20} /></button>}
      </section>
    </>
  )
}
