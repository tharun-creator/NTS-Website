import { useEffect } from 'react'
import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { prefersReducedMotion } from '../components/motion/pageReady'

gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText)
CustomEase.create('xpOut', '0.16, 1, 0.3, 1')
CustomEase.create('xpInOut', '0.76, 0, 0.24, 1')
CustomEase.create('xpSoft', '0.33, 1, 0.68, 1')

export const DUR = { micro: 0.35, base: 0.8, reveal: 1.2 }
export { gsap, ScrollTrigger, SplitText, prefersReducedMotion }

let lenis = null

// True while the product view lies over the home page.
export const cover = { on: false }
export function setCovered(on) {
  cover.on = on
  if (on) lenis?.stop()
  else lenis?.start()
}

// One owner for scrolling: Lenis, driven by the GSAP ticker.
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    lenis = new Lenis({
      lerp: 0.085,
      // The age gate and the menu keep their own native scrolling.
      prevent: (node) => Boolean(node.closest?.('.overflow-y-auto, .xp-menu, .xp-view')),
    })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)

    const lock = () => {
      if (cover.on || document.body.classList.contains('age-gate-open') || document.body.style.overflow === 'hidden') lenis.stop()
      else lenis.start()
    }
    const observer = new MutationObserver(lock)
    observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] })
    lock()

    return () => {
      observer.disconnect()
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenis = null
    }
  }, [])
}

export function scrollToY(target) {
  if (lenis) lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - (1 - t) ** 4 })
  else window.scrollTo({ top: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

export const scrollToId = (id) => {
  const element = document.getElementById(id)
  if (element) scrollToY(element.getBoundingClientRect().top + window.scrollY)
}

/** Smooth scrolling for the product view, which scrolls inside itself. */
export function useViewScroll(ref) {
  useEffect(() => {
    const view = ref.current
    const smooth = prefersReducedMotion() ? null : new Lenis({ wrapper: view, content: view.firstElementChild, lerp: 0.085 })
    const tick = (time) => smooth?.raf(time * 1000)
    smooth?.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    const to = ({ detail }) => {
      if (smooth) smooth.scrollTo(detail.top, { immediate: !detail.smooth, duration: 1 })
      else view.scrollTop = detail.top
    }
    view.addEventListener('xp-scroll-to', to)
    return () => {
      view.removeEventListener('xp-scroll-to', to)
      gsap.ticker.remove(tick)
      smooth?.destroy()
    }
  }, [ref])
}

/** Runs `build` in a gsap.context on `ref`; skipped under reduced motion. */
export function useGsap(ref, build) {
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return undefined
    let cleanup
    const context = gsap.context(() => {
      cleanup = build()
    }, ref)
    return () => {
      cleanup?.()
      context.revert()
    }
  }, [ref])
}

// `data-lines` text rises line by line, `data-pop` elements spring into place.
export function useReveals(ref, scrollerRef) {
  useGsap(ref, () => {
    const root = ref.current
    const scroller = scrollerRef?.current
    const splits = []
    let cancelled = false
    const context = gsap.context(() => {}, root)

    document.fonts.ready.then(() => {
      if (cancelled) return
      context.add(() => {
        root.querySelectorAll('[data-lines]').forEach((element) => {
          splits.push(
            SplitText.create(element, {
              type: 'lines',
              mask: 'lines',
              linesClass: 'xp-splitline',
              autoSplit: true,
              onSplit: (split) =>
                gsap.from(split.lines, {
                  yPercent: 110,
                  duration: DUR.reveal,
                  ease: 'xpOut',
                  stagger: 0.09,
                  scrollTrigger: { trigger: element, scroller, start: 'top 88%' },
                }),
            })
          )
        })
        root.querySelectorAll('[data-pop]').forEach((element) => {
          const turn = Number(element.dataset.pop) || 0
          gsap.fromTo(
            element,
            { autoAlpha: 0, scale: 0.82, rotation: turn + 9, y: 60 },
            {
              autoAlpha: 1,
              scale: 1,
              rotation: turn,
              y: 0,
              duration: DUR.reveal,
              ease: 'xpOut',
              scrollTrigger: { trigger: element, scroller, start: 'top 92%' },
            }
          )
        })
      })
    })

    return () => {
      cancelled = true
      splits.forEach((split) => split.revert())
      context.revert()
    }
  })
}

/**
 * A strip that drifts by itself, speeds up with the scroll and follows its
 * direction. `track` holds two identical halves so it can loop.
 */
export function useBelt(sectionRef, { speed = 70, pauseOnClick = false, drag = false, onMove } = {}) {
  useGsap(sectionRef, () => {
    const section = sectionRef.current
    const track = section.querySelector('[data-track]')
    let x = 0
    let travelled = 0
    let boost = 0
    let direction = 1
    let rate = 1
    let hovered = false
    let paused = false
    let pointer = null
    let moved = false
    let fling = 0

    const move = (by) => {
      const half = track.scrollWidth / 2
      travelled += by
      onMove?.(travelled)
      x = gsap.utils.wrap(-half, 0, x + by)
      track.style.transform = `translate3d(${x}px, 0, 0)`
    }

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        boost = Math.min(Math.abs(self.getVelocity()) / 260, 9)
        direction = self.direction
      },
    })
    const tick = (_, deltaMs) => {
      if (cover.on || !trigger.isActive) return
      // A finger holds the strip; after a flick it glides, then drifts again.
      if (pointer?.dragging) return
      fling *= 0.94
      const gliding = Math.abs(fling) > 0.4
      rate += ((paused || gliding ? 0 : hovered ? 0.25 : 1) - rate) * 0.08
      boost *= 0.92
      const step = ((rate + (paused ? 0 : boost)) * speed * direction * deltaMs) / 1000
      move((gliding ? fling : 0) - step)
    }

    const down = (event) => {
      if (event.button !== 0) return
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX, dragging: false }
      moved = false
      fling = 0
    }
    const slide = (event) => {
      if (pointer?.id !== event.pointerId) return
      if (!pointer.dragging) {
        const across = Math.abs(event.clientX - pointer.x)
        if (across < 6 || across < Math.abs(event.clientY - pointer.y)) return
        pointer.dragging = moved = true
        pointer.last = event.clientX
        section.setPointerCapture(event.pointerId)
      }
      fling = event.clientX - pointer.last
      pointer.last = event.clientX
      move(fling)
    }
    const up = () => {
      pointer = null
    }
    // A drag must not also open the bottle under the finger.
    const swallow = (event) => {
      if (!moved) return
      event.preventDefault()
      event.stopPropagation()
      moved = false
    }
    const drags = [['pointerdown', down], ['pointermove', slide], ['pointerup', up], ['pointercancel', up], ['click', swallow, true]]
    if (drag) drags.forEach(([name, run, capture]) => section.addEventListener(name, run, capture))
    gsap.ticker.add(tick)

    const enter = () => (hovered = true)
    const leave = () => (hovered = false)
    const click = () => {
      paused = !paused
    }
    section.addEventListener('pointerenter', enter)
    section.addEventListener('pointerleave', leave)
    if (pauseOnClick) section.addEventListener('click', click)

    return () => {
      gsap.ticker.remove(tick)
      section.removeEventListener('pointerenter', enter)
      section.removeEventListener('pointerleave', leave)
      section.removeEventListener('click', click)
      drags.forEach(([name, run, capture]) => section.removeEventListener(name, run, capture))
    }
  })
}
