import { useEffect, useRef, useState } from 'react'
import { cover, gsap, prefersReducedMotion } from '../motion'

/**
 * Loads a single-bottle 3D stage when its canvas comes near the screen and only
 * renders while it is visible. `progress` is a ref read every frame. `scene`
 * builds something other than the single bottle.
 */
export function useStage(canvasRef, { bottles, background, progress, showcase, wait, scene }) {
  const stage = useRef(null)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // The pager passes its canvas; the showcase passes a holder for the kept one.
    const canvas = canvasRef.current
    if (!canvas) return undefined
    let cancelled = false
    let visible = false
    let loading = false
    const tick = (time, deltaMs) => {
      if (visible && (showcase || !cover.on)) stage.current?.render(time, Math.min(deltaMs / 1000, 0.05), progress?.current ?? 0)
    }
    const resize = () => stage.current?.resize()

    const load = async () => {
      loading = true
      const { createStage, keptRenderer } = await import('./stageScene')
      const build = scene ? await scene() : createStage
      await wait
      if (cancelled) return
      const kept = showcase ? keptRenderer() : null
      const created = await build(kept?.renderer.domElement ?? canvas, { bottles, background, showcase, kept, cancelled: () => cancelled })
      if (!created) return
      if (cancelled) return created.dispose()
      if (kept) canvas.appendChild(kept.renderer.domElement)
      stage.current = created
      if (kept) created.resize()
      // A still frame is enough when motion is reduced.
      created.render(0, 0, showcase ? 0 : prefersReducedMotion() ? 1 : (progress?.current ?? 1))
      setReady(true)
    }

    // Load a little early, but only draw while actually on screen.
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return
        load().catch((error) => {
          console.error('3D bottle unavailable', error)
          setFailed(true)
        })
      },
      { rootMargin: '60% 0px' }
    )
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    loader.observe(canvas)
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    gsap.ticker.add(tick)

    return () => {
      cancelled = true
      observer.disconnect()
      loader.disconnect()
      window.removeEventListener('resize', resize)
      gsap.ticker.remove(tick)
      stage.current?.dispose()
      stage.current = null
    }
  }, [canvasRef, bottles, background, progress, showcase, wait, scene])

  return { stage, failed, ready }
}
