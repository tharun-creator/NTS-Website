import * as THREE from 'three'

// Seeded so every visit looks the same.
function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

const clamp = (value) => Math.min(1, Math.max(0, value))

function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  draw(canvas.getContext('2d'), canvas.width, canvas.height)
  return canvas
}

function textureOf(canvas) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Out of focus: halve a few times, then double back. Works in every browser, unlike canvas filters.
function soften(canvas, scales = [1 / 2, 1 / 4, 1 / 8, 1 / 4, 1 / 2, 1]) {
  let soft = canvas
  for (const scale of scales) {
    const from = soft
    soft = paint(canvas.width * scale, canvas.height * scale, (context, width, height) => context.drawImage(from, 0, 0, width, height))
  }
  return soft
}

// Room round the photo, so a blurred edge is not clipped.
const MARGIN = 0.08

const padded = (image) =>
  paint(image.width * (1 + 2 * MARGIN), image.height * (1 + 2 * MARGIN), (context) =>
    context.drawImage(image, image.width * MARGIN, image.height * MARGIN)
  )

const silhouette = (image) => {
  const canvas = padded(image)
  const context = canvas.getContext('2d')
  context.globalCompositeOperation = 'source-in'
  context.fillStyle = '#5a1604'
  context.fillRect(0, 0, canvas.width, canvas.height)
  return soften(canvas)
}

const PHOTOS = ['mint-sprig', 'mint-leaf-a', 'mint-leaf-b', 'orange-wedge', 'orange-peel']

// One set of materials per photo. Sharp pieces are cut out in the opaque pass, so
// the bottle's glass refracts them; blurred pieces and shadows blend on top.
async function loadPhoto(name) {
  const map = await new THREE.TextureLoader().loadAsync(`/experience/hero/${name}.webp`)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const { image } = map
  const blend = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }
  const long = Math.max(image.width, image.height)
  return {
    width: image.width / long,
    height: image.height / long,
    // Blended by hand so the edges stay smooth while the piece stays in the opaque pass.
    sharp: new THREE.MeshBasicMaterial({ map, alphaTest: 0.04, blending: THREE.CustomBlending, toneMapped: false, side: THREE.DoubleSide }),
    soft: new THREE.MeshBasicMaterial({ ...blend, map: textureOf(soften(padded(image))) }),
    shadow: new THREE.MeshBasicMaterial({ ...blend, map: textureOf(silhouette(image)), opacity: 0.3 }),
  }
}

// `size` is the length of the longest side. A peel gets extra segments so it can sway.
function createPiece(photo, { size, soft, z }, segments) {
  const width = photo.width * size
  const height = photo.height * size
  const grow = 1 + 2 * MARGIN
  const group = new THREE.Group()
  const geometry = soft ? new THREE.PlaneGeometry(width * grow, height * grow) : new THREE.PlaneGeometry(width, height, segments, 1)
  group.add(new THREE.Mesh(geometry, soft ? photo.soft : photo.sharp))
  // Only the middle layer casts a shadow; it makes those pieces stand off the page.
  if (!soft && z > -0.5) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * grow, height * grow), photo.shadow)
    shadow.position.set(size * 0.06, -size * 0.09, -0.06)
    group.add(shadow)
  }
  return group
}

// x and y are fractions of the visible half width and height. `soft` pieces are out of focus.
// `intro` pieces frame the bottle on load; the rest burst out on scroll. `phone` is where a
// narrow screen puts the piece; pieces without it are left out there. `flip` mirrors the photo.
const PIECES = [
  { photo: 'mint-sprig', intro: true, x: -0.74, y: 0.28, z: 0.3, size: 1.5, turn: 0.25, phone: [-0.72, 0.34] },
  { photo: 'orange-wedge', intro: true, x: 0.75, y: 0.35, z: 0, size: 1.2, turn: -0.35, phone: [0.68, 0.4] },
  { photo: 'orange-peel', intro: true, x: -0.72, y: -0.5, z: 0.5, size: 1.5, turn: 0.55, phone: [-0.62, -0.48] },
  { photo: 'orange-wedge', intro: true, x: 0.73, y: -0.5, z: 0.2, size: 0.95, turn: 2.5, flip: true, phone: [0.72, -0.66] },
  { photo: 'mint-leaf-a', intro: true, x: 0.43, y: 0.78, z: -0.8, size: 0.75, turn: -1 },
  { photo: 'mint-leaf-b', intro: true, x: -0.4, y: -0.8, z: -0.4, size: 0.7, turn: 2.2 },
  { photo: 'mint-sprig', x: -0.93, y: -0.14, z: 1.2, size: 1.8, turn: 1.9, flip: true, soft: true },
  { photo: 'orange-wedge', x: 0.91, y: -0.7, z: 1.2, size: 1.35, turn: 0.6, soft: true, phone: [0.95, -0.82] },
  { photo: 'orange-peel', x: 0.9, y: 0.02, z: 0.2, size: 1.2, turn: -1.25, flip: true },
  { photo: 'mint-leaf-b', x: -0.48, y: 0.74, z: -0.9, size: 0.65, turn: 0.9, phone: [-0.36, 0.64] },
  { photo: 'mint-leaf-a', x: -0.9, y: 0.54, z: -0.5, size: 0.8, turn: 1.25 },
  { photo: 'mint-sprig', x: 0.52, y: -0.8, z: -0.6, size: 1.05, turn: -0.6, phone: [-0.34, -0.76] },
  { photo: 'orange-wedge', x: -0.55, y: -0.14, z: -1.2, size: 0.65, turn: -2.1, flip: true },
  { photo: 'mint-leaf-a', x: 0.57, y: 0.64, z: 0.3, size: 0.65, turn: 0.55, phone: [0.3, -0.8] },
]

const DROPS = 70

/** Fine spray of oil thrown off the peels as they twist away. */
function createSpray() {
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 6, 5),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false }),
    DROPS
  )
  mesh.frustumCulled = false
  const random = seeded(5)
  const drops = Array.from({ length: DROPS }, () => ({
    angle: random() * Math.PI * 2,
    reach: 0.35 + random() * 0.75,
    phase: random(),
    size: 0.007 + random() * 0.017,
  }))
  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  const scale = new THREE.Vector3()
  const still = new THREE.Quaternion()

  const update = (sources, strength, time) => {
    mesh.visible = strength > 0.02 && sources.length > 0
    if (!mesh.visible) return
    drops.forEach((drop, i) => {
      const age = (time * 0.7 + drop.phase) % 1
      const from = sources[i % sources.length].position
      const out = drop.reach * (1 - (1 - age) ** 2)
      position.set(from.x + Math.cos(drop.angle) * out, from.y + Math.sin(drop.angle) * out - age * age * 0.35, from.z + 0.1)
      scale.setScalar(drop.size * strength * (1 - age))
      mesh.setMatrixAt(i, matrix.compose(position, still, scale))
    })
    mesh.instanceMatrix.needsUpdate = true
  }

  return { mesh, update }
}

// Flat photos only tip a little, so they are never seen edge-on.
function pose(item, time, out) {
  const { mesh, turn, speed, phase, flip } = item
  const sway = Math.sin(time * speed + phase)
  mesh.rotation.set(
    sway * 0.28,
    Math.sin(time * speed * 0.8 + phase * 2) * 0.35,
    turn + Math.sin(time * speed * 0.6 + phase) * 0.22 + (1 - out) * (flip ? 2 : -2)
  )
}

// Bend the peel along its length, so it sways like a ribbon.
function ripple(item, time) {
  const { geometry } = item.mesh.children[0]
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i)
    position.setZ(i, Math.sin((x / item.size) * 7 - time * 2.2 + item.phase) * 0.09 * item.size)
  }
  position.needsUpdate = true
}

export async function createIngredients({ small = false } = {}) {
  const random = seeded(29)
  const group = new THREE.Group()
  const photos = Object.fromEntries(await Promise.all(PHOTOS.map(async (name) => [name, await loadPhoto(name)])))
  const items = PIECES.filter((piece) => !small || piece.phone).map((piece) => {
    const peel = piece.photo === 'orange-peel' && !piece.soft
    const mesh = createPiece(photos[piece.photo], piece, peel ? 40 : 1)
    const [x, y] = small ? piece.phone : [piece.x, piece.y]
    group.add(mesh)
    return {
      ...piece,
      x,
      y,
      peel,
      mesh,
      base: small ? 0.62 : 1,
      speed: 0.35 + random() * 0.45,
      phase: random() * 6,
      delay: random() * 0.3,
    }
  })
  const spray = createSpray()
  group.add(spray.mesh)
  const peels = items.filter((item) => item.peel).map((item) => item.mesh)

  const update = ({ intro, burst, lift = 0, halfWidth, halfHeight, time, pointer }) => {
    items.forEach((item) => {
      const local = item.intro ? clamp(intro) : clamp((burst - item.delay) / (1 - item.delay))
      const out = 1 - (1 - local) ** 3
      // Framing pieces glide in from outside. The others grow as they move out, starting
      // clear of the bottle so nothing crosses the label.
      const spread = item.intro ? 1 + (1 - out) * 0.9 + burst * 0.1 : 0.72 + 0.28 * out
      item.mesh.visible = local > 0.001
      const scale = item.base * (item.intro ? 1 : out)
      item.mesh.scale.set(item.flip ? -scale : scale, scale, scale)
      item.mesh.position.set(
        item.x * halfWidth * spread + pointer.x * 0.07 * (item.z + 1.4),
        item.y * halfHeight * spread + Math.sin(time * 1.3 + item.phase) * 0.07 - pointer.y * 0.05 * (item.z + 1.4) +
          // Parallax: the nearer a piece is, the faster it drifts up.
          lift * halfHeight * Math.max(0.05, 0.12 + (item.z + 1.4) * 0.14),
        item.z * (item.intro ? 1 : out)
      )
      pose(item, time, out)
      if (item.peel && item.mesh.visible) ripple(item, time)
    })
    spray.update(peels.filter((mesh) => mesh.visible), Math.sin(Math.PI * clamp((burst - 0.15) / 0.85)), time)
  }

  return { group, update }
}
