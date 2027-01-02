// Five bottles driven by the scroll: one slides in, fills the screen, fans out
// the rest, then all five end up standing on pillars. Every pose is worked out
// from `progress` (0 to 1), so scrolling back plays it in reverse.
import * as THREE from 'three'
import { findBottle } from '../bottles'
import { prefersReducedMotion } from '../motion'
import { createBottle, BOTTLE_HEIGHT } from './bottle'
import { studioEnvironment } from './heroScene'
import { createShadow, makeRenderer } from './stageScene'

const FOV = 24
const CAMERA_Z = 13
const HALF = Math.tan((FOV * Math.PI) / 360) * CAMERA_Z
const ORANGE = '#E9542E'
// A bottle's width when its height is BOTTLE_HEIGHT.
const WIDTH = 2.52
const TAU = Math.PI * 2

// Left to right as they finally stand. The middle one leads the sequence.
const LINEUP = [
  'old-town-indian-blended-malt-whisky',
  'east-coast-premium-malt-whisky',
  'wanted-999-vsop-brandy',
  'east-coast-xxx-rum',
  'east-coast-indian-blended-brandy',
]
const HERO = 2
// Fan angle, how far back, and when each of the others drops onto its pillar.
const OTHERS = {
  1: { angle: 0.27, depth: 1, drop: 0.68 },
  3: { angle: -0.27, depth: 1, drop: 0.73 },
  0: { angle: 0.54, depth: 2, drop: 0.78 },
  4: { angle: -0.54, depth: 2, drop: 0.83 },
}
const DROP = 0.09

const clamp = (value) => Math.min(1, Math.max(0, value))
const ramp = (value, from, to) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t

const canvasTexture = (width, height, draw) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// Cold beads on the glass, which turn with the bottle.
function createBeads(radiusAt, total) {
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0,
    metalness: 0.2,
    clearcoat: 1,
    envMapIntensity: 2.6,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), material, total)
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dummy = new THREE.Object3D()
  for (let i = 0; i < total; i += 1) {
    const t = 0.3 + random() * 0.66
    const angle = random() * TAU
    const radius = radiusAt(t) * 1.012
    const size = 0.008 + random() * random() * 0.022
    dummy.position.set(Math.sin(angle) * radius, BOTTLE_HEIGHT / 2 - t * BOTTLE_HEIGHT, Math.cos(angle) * radius)
    dummy.rotation.set(0, angle, 0)
    dummy.scale.set(size, size * (1 + random() * 0.5), size * 0.55)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  return mesh
}

// A slanted shaft of light that crosses as the pillars come up.
function createBeam() {
  const map = canvasTexture(256, 16, (context) => {
    const fade = context.createLinearGradient(0, 0, 256, 0)
    fade.addColorStop(0, 'rgba(255,255,255,0)')
    fade.addColorStop(0.5, 'rgba(255,255,255,1)')
    fade.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = fade
    context.fillRect(0, 0, 256, 16)
  })
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 16),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })
  )
  mesh.position.z = -4
  mesh.rotation.z = -0.5
  return mesh
}

function createPillars() {
  const side = new THREE.MeshStandardMaterial({ color: '#ec6436', roughness: 0.7, envMapIntensity: 0.35, toneMapped: false })
  const top = new THREE.MeshStandardMaterial({ color: '#ff9a6c', roughness: 0.7, envMapIntensity: 0.3, toneMapped: false })
  const geometry = new THREE.CylinderGeometry(1, 1, 10, 48)
  const contact = canvasTexture(128, 128, (context) => {
    const fade = context.createRadialGradient(64, 64, 6, 64, 64, 64)
    fade.addColorStop(0, 'rgba(3,3,3,0.6)')
    fade.addColorStop(1, 'rgba(3,3,3,0)')
    context.fillStyle = fade
    context.fillRect(0, 0, 128, 128)
  })
  return LINEUP.map(() => {
    const group = new THREE.Group()
    const column = new THREE.Mesh(geometry, [side, top, side])
    column.position.y = -5
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false, toneMapped: false })
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.006
    group.add(column, shadow)
    return { group, column, shadow }
  })
}

export async function createLineup(canvas, { cancelled } = {}) {
  const phone = window.matchMedia('(max-width: 820px)')
  const renderer = makeRenderer(canvas)
  if (phone.matches) renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(ORANGE)
  scene.environment = studioEnvironment(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAMERA_Z
  const key = new THREE.DirectionalLight('#ffffff', 1.4)
  key.position.set(-3, 4, 6)
  scene.add(key)

  const built = await Promise.all(LINEUP.map((slug) => createBottle(findBottle(slug))))
  // A holder tips the bottle; the bottle inside spins on its own axis.
  const holders = built.map((bottle) => {
    const holder = new THREE.Group()
    holder.add(bottle.group)
    scene.add(holder)
    return holder
  })
  built[HERO].group.add(createBeads(built[HERO].radiusAt, phone.matches ? 60 : 160))
  const pillars = createPillars()
  const beam = createBeam()
  const shadow = createShadow()
  scene.add(...pillars.map((pillar) => pillar.group), beam, shadow)

  // Sizes that depend on the canvas.
  let fit = {}
  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    // The cards take the right half of a wide screen, so the scene sits left.
    const centre = phone.matches ? 0.5 : 0.26
    camera.setViewOffset(clientWidth, clientHeight, clientWidth * (0.5 - centre), 0, clientWidth, clientHeight)
    const region = 2 * HALF * camera.aspect * (phone.matches ? 0.97 : 0.5)
    const line = Math.min(region / 10.4, 0.66)
    fit = {
      line,
      stand: Math.min(1, region / 6),
      close: phone.matches ? 1.45 : 2.1,
      // Pillar tops: lowest in the middle.
      floor: -HALF * (phone.matches ? 0.42 : 0.36),
      spots: LINEUP.map((_, index) => ({
        x: (index - HERO) * WIDTH * line * 0.84,
        z: -Math.abs(index - HERO) * WIDTH * line * 0.6,
        step: Math.abs(index - HERO) * line * 0.62,
      })),
    }
  }

  const place = (index, x, y, z, scale, { pitch = 0, roll = 0, spin = 0 } = {}) => {
    const holder = holders[index]
    holder.position.set(x, y, z)
    holder.rotation.set(pitch, 0, roll)
    holder.scale.setScalar(scale)
    built[index].group.rotation.y = spin
    holder.visible = true
    holder.updateMatrixWorld(true)
    built[index].setFill(0.92)
  }

  let shown = null
  const render = (time, delta, target) => {
    const still = prefersReducedMotion()
    // Slightly behind the finger, so the bottles feel heavy. Jumps are not chased.
    if (shown === null || !delta || Math.abs(target - shown) > 0.25) shown = target
    else shown += (target - shown) * Math.min(1, delta * 9)
    const p = shown
    const sway = still ? 0 : Math.sin(time * 0.9) * 0.14
    const { line, stand, close, floor, spots } = fit

    // The leading bottle.
    const enter = ramp(p, 0, 0.15)
    const zoom = ramp(p, 0.14, 0.21)
    const pull = ramp(p, 0.21, 0.36)
    const land = ramp(p, 0.54, 0.66)
    let scale = mix(mix(stand * 1.5, stand * 1.15, enter), close, zoom)
    let x = mix(3.4, 0.15, enter) * (1 - zoom)
    // Centred on the label when close up.
    let y = mix(mix(-4.2, -0.35, enter), 0.88 * close, zoom)
    scale = mix(scale, stand, pull)
    y = mix(y, -0.1, pull)
    const roll = mix(0.9, 0.62, enter) * (1 - zoom)
    const pitch = mix(0.75, 0.4, enter) * (1 - zoom)
    const spin = -TAU * (1 - enter) + TAU * pull + sway * pull
    scale = mix(scale, line, land)
    y = mix(y, floor + (BOTTLE_HEIGHT / 2) * line, land)
    place(HERO, x, y, 0, scale, { pitch, roll, spin })

    // The other four: fanned out behind the leader, then dropping from above.
    const open = ramp(p, 0.37, 0.43) * (1 - ramp(p, 0.49, 0.54))
    Object.entries(OTHERS).forEach(([key_, { angle, depth, drop }]) => {
      const index = Number(key_)
      if (p > 0.36 && p < 0.545) {
        const turn = angle * open
        const z = -depth * 3.2 * stand
        // Further back, so drawn larger to look the same size as the leader.
        const near = (CAMERA_Z - z) / CAMERA_Z
        const half = (BOTTLE_HEIGHT / 2) * stand
        const size = stand * (1 - depth * 0.05)
        const px = -Math.sin(turn) * half * 1.15
        const py = -0.1 - half + Math.cos(turn) * half
        place(index, px * near, py * near, z, size * near, { roll: turn, spin: sway })
        return
      }
      const t = clamp((p - drop) / DROP)
      if (t <= 0) {
        holders[index].visible = false
        return
      }
      const spot = spots[index]
      const rest = floor + spot.step + (BOTTLE_HEIGHT / 2) * line
      const fall = 1 - (1 - t) ** 3
      const settle = Math.sin(clamp((t - 0.75) / 0.25) * Math.PI) * 0.09
      place(index, spot.x, mix(HALF * 1.6, rest, fall) + settle, spot.z, line, {
        spin: TAU * (1 - fall) * (index < HERO ? 1 : -1) + sway * fall,
        roll: (index < HERO ? 0.25 : -0.25) * (1 - fall),
      })
    })

    const rise = ramp(p, 0.55, 0.66)
    pillars.forEach(({ group, shadow: contact }, index) => {
      const spot = spots[index]
      const radius = WIDTH * line * 0.4
      group.visible = rise > 0
      group.position.set(spot.x, floor + spot.step - (1 - rise) * (HALF * 1.4 + spot.step), spot.z)
      group.scale.set(radius, 1, radius)
      contact.visible = holders[index].visible
    })

    const cross = ramp(p, 0.5, 0.72)
    beam.visible = cross > 0 && cross < 1
    beam.position.x = mix(-5, 5, cross)
    beam.material.opacity = Math.sin(cross * Math.PI) * 0.2

    // A soft cast shadow while one bottle is on its own.
    shadow.visible = enter > 0.5 && land < 1
    shadow.material.opacity = 0.7 * (1 - land) * (1 - zoom * (1 - pull))
    shadow.position.set(x + 0.4 * scale, y - 0.3 * scale, -2.4 * scale)
    shadow.scale.setScalar(scale * 1.15)

    renderer.render(scene, camera)
  }

  resize()
  // Builds the shaders off the main thread where the browser can.
  await renderer.compileAsync(scene, camera)
  if (cancelled?.()) {
    renderer.dispose()
    return null
  }

  const dispose = () => {
    scene.traverse((object) => {
      object.geometry?.dispose()
      ;[object.material].flat().forEach((material) => {
        material?.map?.dispose()
        material?.alphaMap?.dispose()
        material?.dispose()
      })
    })
    scene.environment.dispose()
    renderer.dispose()
  }

  return { render, resize, dispose }
}
