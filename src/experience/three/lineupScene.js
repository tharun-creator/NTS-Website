// Five bottles driven by the scroll: one slides in at the centre, fills the
// screen, fans out the rest, then all five end up standing on pillars. Every pose is worked out
// from `progress` (0 to 1), so scrolling back plays it in reverse.
import * as THREE from 'three'
import { findBottle } from '../bottles'
import { prefersReducedMotion } from '../motion'
import { createPhotoBottle, BOTTLE_HEIGHT } from './bottle'
import { studioEnvironment } from './heroScene'
import { createShadow } from './stageScene'

const FOV = 24
const CAMERA_Z = 13
const HALF = Math.tan((FOV * Math.PI) / 360) * CAMERA_Z
// A bottle's width when its height is BOTTLE_HEIGHT.
const WIDTH = 1.45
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
  1: { angle: 0.24, depth: 1, drop: 0.7 },
  3: { angle: -0.24, depth: 1, drop: 0.745 },
  0: { angle: 0.48, depth: 2, drop: 0.79 },
  4: { angle: -0.48, depth: 2, drop: 0.835 },
}
const DROP = 0.08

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

// White plinths, shaded round their sides and melting into the floor below.
const plinth = (fade) =>
  new THREE.ShaderMaterial({
    uniforms: { fade },
    transparent: true,
    vertexShader: `
      varying vec3 vNormal;
      varying float vWorld;
      varying float vLocal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vLocal = position.y;
        vWorld = (modelMatrix * vec4(position, 1.0)).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec2 fade;
      varying vec3 vNormal;
      varying float vWorld;
      varying float vLocal;
      void main() {
        vec3 n = normalize(vNormal);
        bool top = vLocal > 4.999 && abs(n.z) < 0.5;
        // Lit from the upper left.
        float lit = clamp(dot(n, normalize(vec3(-0.45, 0.35, 0.82))), 0.0, 1.0);
        vec3 colour = top ? vec3(0.995, 0.993, 0.99) : mix(vec3(0.68, 0.665, 0.655), vec3(0.98, 0.974, 0.968), lit);
        // A soft shade just under the lip.
        if (!top) colour *= 1.0 - 0.07 * smoothstep(4.9, 5.0, vLocal);
        gl_FragColor = vec4(colour, smoothstep(fade.x, fade.y, vWorld));
      }`,
  })

function createPillars(fade) {
  const material = plinth(fade)
  // Its top sits at y = 5, so the shading above can tell the lid apart.
  const geometry = new THREE.CylinderGeometry(1, 1, 10, 64)
  const contact = canvasTexture(128, 128, (context) => {
    const shade = context.createRadialGradient(64, 64, 4, 64, 64, 64)
    shade.addColorStop(0, 'rgba(3,3,3,0.45)')
    shade.addColorStop(0.6, 'rgba(3,3,3,0.16)')
    shade.addColorStop(1, 'rgba(3,3,3,0)')
    context.fillStyle = shade
    context.fillRect(0, 0, 128, 128)
  })
  return LINEUP.map(() => {
    const group = new THREE.Group()
    const column = new THREE.Mesh(geometry, material)
    column.position.y = -5
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false, toneMapped: false })
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.006
    shadow.renderOrder = 1
    group.add(column, shadow)
    return { group, column, shadow }
  })
}

export async function createLineup(canvas, { cancelled } = {}) {
  const phone = window.matchMedia('(max-width: 820px)')
  // See-through: the studio backdrop is painted behind the canvas.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone.matches ? 1.5 : 1.75))

  const scene = new THREE.Scene()
  scene.environment = studioEnvironment(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAMERA_Z
  const key = new THREE.DirectionalLight('#ffffff', 1.4)
  key.position.set(-3, 4, 6)
  scene.add(key)

  const built = await Promise.all(LINEUP.map((slug) => createPhotoBottle(findBottle(slug))))
  // A holder tips the bottle; the bottle inside spins on its own axis.
  const holders = built.map((bottle) => {
    const holder = new THREE.Group()
    holder.add(bottle.group, bottle.mirror)
    scene.add(holder)
    return holder
  })
  built[HERO].group.add(createBeads(built[HERO].radiusAt, phone.matches ? 30 : 70))
  // World heights between which the plinths fade out.
  const fade = { value: new THREE.Vector2(-3, -2) }
  const pillars = createPillars(fade)
  const shadow = createShadow()
  scene.add(...pillars.map((pillar) => pillar.group), shadow)

  // Sizes that depend on the canvas.
  let fit = {}
  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    // World units across the canvas.
    const across = 2 * HALF * camera.aspect
    // Wide screens keep room for a card on either side of the leading bottle.
    const small = phone.matches
    // A phone's five stand closer together, so each can be larger.
    const gap = small ? 1.08 : 1.35
    const line = Math.min((across * (small ? 0.97 : 0.72)) / (WIDTH * (4 * gap + 1)), 0.64)
    fit = {
      line,
      stand: Math.min(0.96, (across * 0.4) / 4.2),
      close: Math.min(1.8, (across * 0.42) / WIDTH),
      // Where the leading bottle rests, and what the close-up centres on.
      mid: -0.1,
      look: 0,
      // The close-up: how far the bottle rises to centre its label.
      lift: 0.88,
      fan: 1,
      fanSize: 1,
      // Pillar tops: lowest in the middle.
      floor: -HALF * 0.3,
      plinth: 0.56,
    }
    let faded = [1.35, 0.35]
    if (small) {
      // Pinned, the canvas is the whole screen: the logo is above the bottle and
      // the details are below it. These match the phone rules in experience.css.
      const pinned = canvas.closest('.xp-fill')?.hasAttribute('data-live')
      const top = pinned ? Math.max(86, clientHeight * 0.165) : clientHeight * 0.06
      const foot = pinned ? Math.max(224, clientHeight * 0.27) : clientHeight * 0.06
      // World height of a point this many pixels down the canvas.
      const at = (y) => HALF * (1 - (2 * y) / clientHeight)
      const upper = at(top)
      const lower = at(clientHeight - foot)
      const mid = (upper + lower) / 2
      // Below a two-line headline, which is sized from the width.
      const under = at(Math.max(86, clientHeight * 0.11) + clientHeight * 0.01 + clientWidth * 0.32 + 10)
      // A short screen has no room for the five at full width.
      fit.line = Math.min(line, (HALF * 0.46) / BOTTLE_HEIGHT)
      const stand = Math.min((upper - lower) / BOTTLE_HEIGHT, (across * 0.8) / WIDTH)
      Object.assign(fit, {
        stand,
        // A gentle push in: any closer and it hides the headline.
        close: stand * 1.12,
        lift: 0,
        mid,
        look: mid,
        fan: 0.7,
        fanSize: 0.86,
        // The five stand under the headline: the tallest tops out at `under`.
        floor: Math.min(lower + 0.7, under - fit.line * (BOTTLE_HEIGHT + 0.9)),
        plinth: 0.5,
      })
      faded = [0.75, 0.1]
    }
    fit.spots = LINEUP.map((_, index) => ({
      x: (index - HERO) * WIDTH * fit.line * gap,
      z: -Math.abs(index - HERO) * WIDTH * fit.line * 0.6,
      step: Math.abs(index - HERO) * fit.line * 0.45,
    }))
    // Gone before the words under the line-up.
    fade.value.set(fit.floor - faded[0], fit.floor - faded[1])
  }

  const place = (index, x, y, z, scale, { pitch = 0, roll = 0, spin = 0 } = {}) => {
    const holder = holders[index]
    holder.position.set(x, y, z)
    holder.rotation.set(pitch, 0, roll)
    holder.scale.setScalar(scale)
    built[index].group.rotation.y = spin
    built[index].mirror.rotation.y = spin
    built[index].mirror.visible = false
    holder.visible = true
  }

  let shown = null
  const render = (time, delta, target) => {
    const still = prefersReducedMotion()
    // Slightly behind the finger, so the bottles feel heavy. Jumps are not chased.
    if (shown === null || !delta || Math.abs(target - shown) > 0.25) shown = target
    else shown += (target - shown) * Math.min(1, delta * 9)
    const p = shown
    const sway = still ? 0 : Math.sin(time * 0.9) * 0.14
    const { line, stand, close, mid, look, floor, spots } = fit

    // The leading bottle.
    const enter = ramp(p, 0, 0.15)
    const zoom = ramp(p, 0.14, 0.21)
    const pull = ramp(p, 0.21, 0.36)
    const land = ramp(p, 0.54, 0.66)
    let scale = mix(mix(stand * 1.5, stand * 1.15, enter), close, zoom)
    let x = mix(3.4, 0, enter)
    // Centred on the label when close up.
    let y = mix(mix(-4.2, mid - 0.25, enter), look + fit.lift * close, zoom)
    scale = mix(scale, stand, pull)
    y = mix(y, mid, pull)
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
        const turn = angle * fit.fan * open
        const z = -depth * 3.2 * stand
        // Further back, so drawn larger to look the same size as the leader.
        const near = (CAMERA_Z - z) / CAMERA_Z
        const half = (BOTTLE_HEIGHT / 2) * stand * fit.fanSize
        const size = stand * fit.fanSize * (1 - depth * 0.05)
        const px = -Math.sin(turn) * half * 1.15
        // Fanned from one point at the leader's base.
        const py = mid - (BOTTLE_HEIGHT / 2) * stand + Math.cos(turn) * half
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
      const radius = WIDTH * line * fit.plinth
      group.visible = rise > 0
      group.position.set(spot.x, floor + spot.step - (1 - rise) * (HALF * 1.4 + spot.step), spot.z)
      group.scale.set(radius, 1, radius)
      contact.visible = holders[index].visible
      contact.material.opacity = ramp(rise, 0.7, 1)
      // A reflection appears once the bottle has come to rest on its plinth.
      const rested = index === HERO ? land : clamp((p - OTHERS[index].drop) / DROP)
      const shine = ramp(rested, 0.85, 1)
      built[index].mirror.visible = holders[index].visible && shine > 0
      built[index].strength.value = 0.2 * shine
    })

    // A soft cast shadow while one bottle is on its own.
    shadow.visible = enter > 0.5 && land < 1
    shadow.material.opacity = 0.32 * ramp(p, 0.13, 0.18) * (1 - land) * (1 - zoom * (1 - pull))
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
