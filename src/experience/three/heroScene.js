import * as THREE from 'three'
import { createBottle, BOTTLE_HEIGHT } from './bottle'
import { createDroplets, createRibbon, createStream, createWater } from './liquid'
import { createIngredients } from './ingredients'

const ORANGE = '#E9542E'
const BLACK = '#030303'
const FOV = 24
const CAMERA_Z = 13
const HEADLINE_Z = -2.2
// The water stands in front of the bottle, so the bottle is seen through it.
const WATER_Z = 1.5

const clamp = (value) => Math.min(1, Math.max(0, value))
const ramp = (value, from, to) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

// Studio softboxes give the glass its long vertical highlights.
export function studioEnvironment(renderer) {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color('#4a2013')
  const panel = (x, y, z, width, height, strength) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(strength, strength, strength), side: THREE.DoubleSide })
    )
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  panel(-5, 0, 3, 1.2, 9, 4)
  panel(5, 1, 2, 0.7, 9, 2.5)
  panel(0, 6, 1, 7, 2, 2)
  panel(2, -1, -6, 3, 8, 1.2)
  const generator = new THREE.PMREMGenerator(renderer)
  const texture = generator.fromScene(studio, 0.02).texture
  generator.dispose()
  return texture
}

// The headline lives inside the scene so the glass can refract it.
function createHeadline(headline) {
  const canvas = document.createElement('canvas')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.02, toneMapped: false })
  )
  mesh.position.z = HEADLINE_Z

  const draw = (width, height) => {
    const portrait = width < height * 0.8
    canvas.width = 2048
    canvas.height = Math.round(2048 * (height / width))
    const context = canvas.getContext('2d')
    context.fillStyle = BLACK
    context.textBaseline = 'alphabetic'
    const font = (size) => `400 ${size}px Anton, Impact, sans-serif`
    context.font = font(100)
    // The font size at which `text` is `room` pixels wide.
    const fill = (text, room) => (100 * room) / context.measureText(text).width
    const middle = canvas.width / 2

    if (portrait) {
      // Every line spans the screen, except that none is taller than the longest word's.
      const most = fill('BLENDERS', canvas.width * 0.9)
      const sizes = headline.tall.map((line) => Math.min(most, fill(line, canvas.width * 0.9)))
      context.textAlign = 'center'
      let y = canvas.height * 0.11
      headline.tall.forEach((line, index) => {
        context.font = font(sizes[index])
        context.fillText(line, middle, y + sizes[index] * 0.88)
        y += sizes[index] * 0.98
      })
    } else {
      const gap = canvas.width * 0.075
      const room = middle - gap - canvas.width * 0.025
      let size = Math.min(...headline.wide.flat().map((half) => fill(half, room)))
      size = Math.min(size, canvas.height * 0.34)
      let y = (canvas.height - size * 1.8) / 2
      context.font = font(size)
      headline.wide.forEach(([left, right]) => {
        context.textAlign = 'right'
        context.fillText(left, middle - gap, y + size * 0.88)
        context.textAlign = 'left'
        context.fillText(right, middle + gap, y + size * 0.88)
        y += size * 0.9
      })
    }
    texture.dispose()
    texture.needsUpdate = true
    mesh.scale.set(width, height, 1)
  }

  return { mesh, draw }
}

// A soft light behind the headline. It ends in the page's orange, so there is no seam below.
function createGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const context = canvas.getContext('2d')
  context.fillStyle = ORANGE
  context.fillRect(0, 0, 512, 512)
  const light = context.createRadialGradient(256, 236, 0, 256, 236, 230)
  light.addColorStop(0, '#ff9a52')
  light.addColorStop(0.45, '#f5733c')
  light.addColorStop(1, ORANGE)
  context.fillStyle = light
  context.fillRect(0, 0, 512, 512)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  // Opaque, so the glass refracts it like the rest of the backdrop.
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
  mesh.position.z = HEADLINE_Z - 0.1
  return mesh
}

export async function createHeroScene(canvas, { spirit, headline }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.transmissionResolutionScale = 0.5

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(ORANGE)
  scene.environment = studioEnvironment(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAMERA_Z
  const key = new THREE.DirectionalLight('#ffffff', 1.4)
  key.position.set(-3, 4, 6)
  scene.add(key)

  await document.fonts.load('400 100px Anton')
  const title = createHeadline(headline)
  const bottle = await createBottle(spirit)
  const stream = createStream()
  const small = canvas.clientWidth < 700
  const ingredients = await createIngredients({ small })
  const ribbon = createRibbon()
  const glow = createGlow()
  // Backdrop first, so the soft edges of the cut-out photos blend over it.
  glow.renderOrder = -2
  title.mesh.renderOrder = -1
  const water = createWater({ segments: small ? 80 : 160 })
  water.mesh.position.z = WATER_Z
  const droplets = createDroplets(small ? 14 : 28)
  const rig = new THREE.Group()
  rig.add(bottle.group, ribbon.mesh)
  scene.add(glow, title.mesh, rig, ingredients.group, stream.mesh, water.mesh, droplets.mesh)

  const halfHeightAt = (z) => Math.tan((FOV * Math.PI) / 360) * (CAMERA_Z - z)
  let halfHeight = halfHeightAt(0)
  let halfWidth = halfHeight
  const pointer = { x: 0, y: 0 }
  const mouth = new THREE.Vector3()
  const axis = new THREE.Vector3()

  let screen = 1
  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    screen = clientHeight
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    halfHeight = halfHeightAt(0)
    halfWidth = halfHeight * camera.aspect
    const back = halfHeightAt(HEADLINE_Z)
    title.draw(back * camera.aspect * 2, back * 2)
    const far = halfHeightAt(glow.position.z)
    glow.scale.set(far * camera.aspect * 2, far * 2, 1)
  }

  // `progress` runs 0 to 1 across the pinned hero. `edge` is the top of the
  // next section in canvas pixels; the water surface rides on it.
  const render = (progress, time, delta, intro = 1, edge = Infinity) => {
    const open = ramp(progress, 0.1, 0.24)
    const burst = ramp(progress, 0.14, 0.46)
    const tilt = ramp(progress, 0.32, 0.52)
    const drain = ramp(progress, 0.5, 0.8)
    const leave = ramp(progress, 0.7, 0.92)

    // A tipped bottle is wider than a phone screen, so it shrinks more there.
    const narrow = camera.aspect < 0.8
    rig.position.set(
      -tilt * (narrow ? halfWidth * 0.18 : Math.min(1.1, halfWidth * 0.4)),
      (Math.sin(time * 1.1) * 0.05 - (narrow ? halfHeight * 0.32 : 0)) * (1 - tilt) + tilt * 0.85 + (1 - intro) * halfHeight * 2.2,
      0
    )
    rig.rotation.set(
      pointer.y * 0.06 * (1 - tilt),
      0,
      -tilt * 1.85 + Math.sin(time * 0.7) * 0.015 * (1 - tilt)
    )
    const size = Math.min(1.08, (halfHeight * (narrow ? 1.18 : 1.5)) / BOTTLE_HEIGHT) * (1 - tilt * (narrow ? 0.48 : 0.14))
    rig.scale.setScalar(size)
    bottle.group.rotation.y = (1 - intro) * 5 + pointer.x * 0.35 * (1 - tilt) + Math.sin(time * 0.5) * 0.12 * (1 - tilt)

    bottle.cap.position.set(-open * 1.9, open * 1.1 - open * open * 0.4 + leave * 6, open * 0.6)
    bottle.cap.rotation.set(open * 1.4, open * 11, open * 0.9)
    bottle.setFill(1 - drain * 0.93)

    rig.updateMatrixWorld(true)
    mouth.copy(bottle.mouth).applyMatrix4(bottle.group.matrixWorld)
    axis.set(0, 1, 0).applyQuaternion(rig.quaternion)
    const pouring = ramp(progress, 0.47, 0.54) * (1 - ramp(progress, 0.76, 0.82))

    // The liquid rises to meet the pour, then follows the next section up.
    // Phones get a deeper pool.
    const rising = screen * (1.06 - (narrow ? 0.46 : 0.26) * ramp(progress, 0.47, 0.6))
    const target = Math.min(rising, edge + screen * 0.035)
    const level = progress > 0.46 ? water.settle(target, screen, delta) : water.settle(screen * 1.2, screen, delta)
    water.mesh.visible = level < screen * 1.04
    const surface = 1 - (2 * level) / screen
    const waterHalf = halfHeightAt(WATER_Z)
    // The same screen height, measured where the stream falls.
    const floor = water.mesh.visible ? surface * halfHeight - 0.1 : -halfHeight - 0.5
    const landing = stream.update(mouth, axis, floor, pouring, time)
    const hit = water.mesh.visible && landing ? pouring : 0
    water.splash.strength = hit
    if (landing) water.splash.x = (landing.x * waterHalf) / halfHeight
    if (water.mesh.visible) water.update(surface * waterHalf, waterHalf * camera.aspect, waterHalf, time)
    droplets.update(water.splash.x, surface * waterHalf, WATER_Z + 0.05, hit, time)
    ribbon.update(ramp(progress, 0.11, 0.25), ramp(progress, 0.25, 0.38), time)
    ingredients.update({ intro, burst, halfWidth, halfHeight, time, pointer })
    ingredients.group.position.y = -ramp(progress, 0.6, 0.95) * halfHeight * 0.35

    renderer.render(scene, camera)
  }

  resize()
  // Compiles shaders without freezing the page, so the loader keeps moving.
  await renderer.compileAsync(scene, camera)

  const dispose = () => {
    scene.traverse((object) => {
      object.geometry?.dispose()
      ;[object.material].flat().forEach((material) => {
        material?.map?.dispose()
        material?.emissiveMap?.dispose()
        material?.dispose()
      })
    })
    scene.environment.dispose()
    renderer.dispose()
  }

  return { render, resize, dispose, pointer }
}
