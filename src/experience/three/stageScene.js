import * as THREE from 'three'
import { gsap, prefersReducedMotion } from '../motion'
import { createBottle, BOTTLE_HEIGHT } from './bottle'
import { studioEnvironment } from './heroScene'

const FOV = 24
const CAMERA_Z = 13
const HALF = Math.tan((FOV * Math.PI) / 360) * CAMERA_Z

// A soft silhouette offset behind the bottle, standing in for a cast shadow.
export function createShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')
  const fade = context.createRadialGradient(128, 128, 20, 128, 128, 128)
  fade.addColorStop(0, 'rgba(3,3,3,0.45)')
  fade.addColorStop(1, 'rgba(3,3,3,0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 256, 256)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 5.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false, dithering: true })
  )
  mesh.position.set(0.35, -0.25, -1.6)
  return mesh
}

// A giant word standing behind the bottle, inside the scene so the glass bends it.
function createWord(text, ink) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const context = canvas.getContext('2d')
  const word = text.toUpperCase()
  context.font = '400 100px Anton, Impact, sans-serif'
  const size = Math.min((100 * canvas.width * 0.96) / context.measureText(word).width, canvas.height * 0.86)
  context.font = `400 ${size}px Anton, Impact, sans-serif`
  // Drawn as a white-on-black mask: a coloured canvas leaves dark hairlines round the letters.
  context.fillStyle = '#000'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#fff'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(word, canvas.width / 2, canvas.height / 2 + size * 0.05)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 1),
    new THREE.MeshBasicMaterial({ color: ink, alphaMap: new THREE.CanvasTexture(canvas), alphaTest: 0.5, toneMapped: false })
  )
  mesh.position.z = -2.2
  return mesh
}

export function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  // What shows through the glass is soft anyway, so render that pass smaller.
  renderer.transmissionResolutionScale = 0.5
  return renderer
}

// The product view reuses one renderer and its built bottles: a new WebGL
// context and fresh shaders for every product froze the screen.
let kept = null
export function keptRenderer() {
  if (!kept) {
    const renderer = makeRenderer(document.createElement('canvas'))
    kept = { renderer, environment: studioEnvironment(renderer), bottles: new Map() }
  }
  return kept
}

const keptBottle = (spirit) => {
  if (!kept.bottles.has(spirit.photo)) {
    const building = createBottle(spirit)
    building.catch(() => kept?.bottles.delete(spirit.photo))
    kept.bottles.set(spirit.photo, building)
  }
  return kept.bottles.get(spirit.photo)
}

/** One bottle on a flat colour: a pager (`show`) or a `showcase`. */
export async function createStage(canvas, { bottles, background, showcase, kept: reuse, cancelled }) {
  const renderer = reuse?.renderer ?? makeRenderer(canvas)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(background)
  scene.environment = reuse?.environment ?? studioEnvironment(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAMERA_Z
  const key = new THREE.DirectionalLight('#ffffff', 1.4)
  key.position.set(-3, 4, 6)
  const rig = new THREE.Group()
  const shadow = createShadow()
  if (showcase) {
    // Softer here, and without the dither that shows as stripes over the big word.
    shadow.material.dithering = false
    shadow.material.opacity = 0.65
  }
  scene.add(key, rig, shadow)

  const built = await Promise.all(bottles.map(reuse ? keptBottle : createBottle))
  // Left the page while loading: the kept renderer is someone else's now.
  if (cancelled?.() && reuse) return null
  built.forEach((bottle, index) => {
    bottle.group.visible = index === 0
    rig.add(bottle.group)
  })
  let current = built[0]
  await document.fonts.load('100px Anton').catch(() => {})
  const word = showcase ? createWord(showcase.word, showcase.ink) : null
  if (word) scene.add(word)
  // The bottle starts facing front, then turns once as the page opens.
  const turn = { intro: showcase ? -Math.PI * 2 : 0, tap: 0 }
  if (showcase && !prefersReducedMotion()) gsap.to(turn, { intro: 0, duration: 2, delay: 0.25, ease: 'power3.inOut' })
  const pointer = new THREE.Vector2()
  const eased = new THREE.Vector2()

  const swap = { spin: 0, scale: 1 }
  let size = 1
  let lift = 0
  let shown = 0

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    size = Math.min((HALF * 1.7) / BOTTLE_HEIGHT, (HALF * camera.aspect * 1.7) / 1.8)
    if (showcase) {
      // Tall screens get a smaller bottle, with the word lifted above its shoulders.
      const tall = camera.aspect < 0.8
      size = (HALF * 2 * (tall ? 0.62 : 0.72)) / BOTTLE_HEIGHT
      lift = tall ? HALF * 0.52 : 0
      // Wide enough to fill the screen at the word's depth.
      const half = HALF * ((CAMERA_Z + 2.2) / CAMERA_Z) * camera.aspect
      word.scale.setScalar(half * 0.95)
    }
    renderer.render(scene, camera)
  }

  const spin = () => {
    gsap.to(turn, { tap: turn.tap + Math.PI * 2, duration: 1.3, ease: 'power3.inOut', overwrite: true })
  }

  const show = (index, direction) => {
    const still = prefersReducedMotion()
    gsap.killTweensOf(swap)
    const change = () => {
      built[shown].group.visible = false
      shown = index
      current = built[index]
      current.group.visible = true
      if (still) renderer.render(scene, camera)
    }
    if (still) return change()
    gsap
      .timeline()
      .to(swap, { spin: Math.PI * direction, scale: 0.6, duration: 0.3, ease: 'power2.in' })
      .call(change)
      .set(swap, { spin: -Math.PI * direction })
      .to(swap, { spin: 0, scale: 1, duration: 0.9, ease: 'xpOut' })
  }

  const render = (time, delta, progress) => {
    const still = prefersReducedMotion()
    rig.scale.setScalar(size * swap.scale)
    rig.position.y = still ? 0 : Math.sin(time * 1.1) * 0.08
    rig.rotation.z = still ? 0 : Math.sin(time * 0.7) * 0.04
    current.group.rotation.y = swap.spin + (still ? 0 : Math.sin(time * 0.6) * 0.5)
    current.setFill(0.92)

    if (showcase) {
      eased.lerp(pointer, Math.min(1, delta * 4))
      rig.position.y = still ? 0 : Math.sin(time * 1.1) * 0.06
      rig.rotation.x = eased.y * 0.07
      rig.rotation.z = eased.x * -0.05
      current.group.rotation.y = turn.intro + turn.tap + eased.x * 0.5 + (still ? 0 : progress * Math.PI * 2)
      word.position.x = eased.x * -0.25
      word.position.y = lift + progress * 2.2
    }
    renderer.render(scene, camera)
  }

  // Builds the shaders off the main thread where the browser can.
  await renderer.compileAsync(scene, camera)
  if (cancelled?.() && reuse) return null
  // A kept canvas is not on the page yet; the caller sizes it once it is.
  if (canvas.clientWidth) resize()

  const dispose = () => {
    gsap.killTweensOf(swap)
    gsap.killTweensOf(turn)
    // Kept bottles and the renderer live on for the next product.
    if (reuse) rig.clear()
    scene.traverse((object) => {
      object.geometry?.dispose()
      ;[object.material].flat().forEach((material) => {
        material?.map?.dispose()
        material?.alphaMap?.dispose()
        material?.dispose()
      })
    })
    if (reuse) return
    scene.environment.dispose()
    renderer.dispose()
  }

  return { render, resize, show, spin, pointer, dispose }
}
