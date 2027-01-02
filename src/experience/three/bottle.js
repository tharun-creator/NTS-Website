import * as THREE from 'three'

export const BOTTLE_HEIGHT = 4

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  })

// The bottle is round, so the photo's alpha outline is its lathe profile.
function traceOutline(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)

  const rows = []
  for (let y = 0; y < height; y += 1) {
    let left = -1
    let right = -1
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 127) {
        if (left < 0) left = x
        right = x
      }
    }
    if (right - left > 4) rows.push({ y, left, right })
  }

  const top = rows[0].y
  const bottom = rows[rows.length - 1].y
  const centre = rows.reduce((sum, row) => sum + (row.left + row.right) / 2, 0) / rows.length
  const scale = BOTTLE_HEIGHT / (bottom - top)
  const radiusAt = (t) => {
    const index = Math.round(t * (rows.length - 1))
    const from = Math.max(0, index - 3)
    const to = Math.min(rows.length, index + 4)
    let total = 0
    for (let i = from; i < to; i += 1) total += rows[i].right - rows[i].left
    return (total / (to - from) / 2) * scale
  }
  const uv = (x, y) => [(centre + x / scale) / width, 1 - (top + (BOTTLE_HEIGHT / 2 - y) / scale) / height]

  return { radiusAt, uv, width, height, medal: ([from, to]) => [centre, top + ((from + to) / 2) * (bottom - top), ((to - from) / 2) * (bottom - top)] }
}

const heightAt = (t) => BOTTLE_HEIGHT / 2 - t * BOTTLE_HEIGHT

function profile(radiusAt, [from, to], inflate = 1, steps = 40) {
  const points = []
  for (let i = steps; i >= 0; i -= 1) {
    const t = from + ((to - from) * i) / steps
    points.push(new THREE.Vector2(radiusAt(t) * inflate, heightAt(t)))
  }
  return points
}

// Projects the photo back onto the surface. Front and back are separate halves
// so the texture never stretches across a seam and both read the right way.
function photoBand(outline, zone, material, wrap = Math.PI) {
  const group = new THREE.Group()
  ;[1, -1].forEach((facing) => {
    const start = (facing === 1 ? 0 : Math.PI) - wrap / 2
    const geometry = new THREE.LatheGeometry(profile(outline.radiusAt, zone, 1.006), 64, start, wrap)
    const position = geometry.attributes.position
    const uvs = geometry.attributes.uv
    for (let i = 0; i < position.count; i += 1) {
      uvs.setXY(i, ...outline.uv(position.getX(i) * facing, position.getY(i)))
    }
    group.add(new THREE.Mesh(geometry, material))
  })
  return group
}

// The threaded glass neck under the screw cap: locking ring, spiral thread and
// rounded lip. It is narrower than the cap, so it shows only once that lifts.
function neckFinish(radiusAt, [from, to]) {
  // Measured near the top too: a domed cap is narrower there.
  const radius = Math.min(radiusAt((from + to) / 2), radiusAt(from + 0.012)) * 0.8
  const base = heightAt(to)
  const height = heightAt(from + 0.007) - base
  const at = (r, y) => new THREE.Vector2(r * radius, base + y * height)

  const wall = [
    [radiusAt(to) / radius, 0], [1, 0.05], [1.1, 0.09], [1.11, 0.15], [1.03, 0.2], [0.91, 0.23], [0.9, 0.86],
    [1.02, 0.89], [1.07, 0.94], [1.02, 0.985], [0.92, 1], [0.82, 0.985], [0.77, 0.94], [0.76, 0],
  ].map(([r, y]) => at(r, y))

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#d9e4e2',
    transparent: true,
    opacity: 0.44,
    roughness: 0.02,
    metalness: 0.4,
    clearcoat: 1,
    envMapIntensity: 2.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  // Denser than the wall, so the thread and lip catch the light.
  const edge = glass.clone()
  edge.opacity = 0.55

  const group = new THREE.Group()
  group.add(new THREE.Mesh(new THREE.LatheGeometry(wall, 64), glass))

  const turns = 2.4
  const points = []
  for (let i = 0; i <= 160; i += 1) {
    const t = i / 160
    const angle = t * turns * Math.PI * 2
    // Both ends run out into the wall.
    const proud = 0.9 + 0.035 * Math.min(1, t * 8, (1 - t) * 8)
    points.push(new THREE.Vector3(Math.sin(angle) * radius * proud, base + height * (0.3 + 0.5 * t), Math.cos(angle) * radius * proud))
  }
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 200, radius * 0.065, 10), edge))

  ;[[1.08, 0.12, 0.06], [0.98, 0.945, 0.085]].forEach(([r, y, thick]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * r, radius * thick, 12, 64), edge)
    ring.rotation.x = Math.PI / 2
    ring.position.y = base + height * y
    group.add(ring)
  })

  return { group, top: base + height }
}

function circleMask(outline, zone) {
  const canvas = document.createElement('canvas')
  canvas.width = outline.width
  canvas.height = outline.height
  const context = canvas.getContext('2d')
  context.fillStyle = '#000'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#fff'
  context.beginPath()
  context.arc(...outline.medal(zone), 0, Math.PI * 2)
  context.fill()
  return new THREE.CanvasTexture(canvas)
}

function liquidMaterial(level, spirit) {
  const material = new THREE.MeshStandardMaterial({
    color: spirit.color,
    emissive: spirit.glow,
    roughness: 0.18,
    side: THREE.DoubleSide,
    transparent: Boolean(spirit.clear),
    opacity: spirit.clear ? 0.4 : 1,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLevel = level
    shader.uniforms.uRim = { value: new THREE.Vector3(...spirit.rim) }
    shader.uniforms.uSurface = { value: new THREE.Vector3(...spirit.surface) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLevelY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLevelY = (modelMatrix * vec4(transformed, 1.0)).y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLevel;\nuniform vec3 uRim;\nuniform vec3 uSurface;\nvarying float vLevelY;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vLevelY > uLevel) discard;')
      .replace(
        '#include <opaque_fragment>',
        `float facing = abs(dot(normal, normalize(vViewPosition)));
        outgoingLight *= 0.55 + 0.6 * facing;
        outgoingLight += uRim * pow(facing, 3.0);
        // Seeing an inside face means looking down onto the liquid surface.
        if (!gl_FrontFacing) outgoingLight = uSurface;
        #include <opaque_fragment>`
      )
  }
  return material
}

export async function createBottle(spirit) {
  const { photo, zones, wrap } = spirit
  const [image, texture] = await Promise.all([loadImage(photo), new THREE.TextureLoader().loadAsync(photo)])
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const outline = traceOutline(image)

  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const level = { value: BOTTLE_HEIGHT }
  const liquidProfile = profile(outline.radiusAt, zones.liquid, 0.93, 60)
  liquidProfile.unshift(new THREE.Vector2(0, liquidProfile[0].y))
  liquidProfile.push(new THREE.Vector2(0, liquidProfile[liquidProfile.length - 1].y))
  body.add(new THREE.Mesh(new THREE.LatheGeometry(liquidProfile, 64), liquidMaterial(level, spirit)))

  const glassProfile = profile(outline.radiusAt, [zones.cap[1], 1], 1, 100)
  glassProfile.unshift(new THREE.Vector2(0, -BOTTLE_HEIGHT / 2))
  const glass = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    thickness: 0.25,
    ior: 1.45,
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.3,
  })
  body.add(new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 72), glass))
  const neck = neckFinish(outline.radiusAt, zones.cap)
  body.add(neck.group)

  // Labels keep their printed colours, so they are unlit and not tone mapped.
  const print = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, toneMapped: false })
  body.add(photoBand(outline, zones.seal, print), photoBand(outline, zones.label, print, wrap))
  // The medallion is round, so everything around it is masked out.
  if (zones.medal) {
    const round = print.clone()
    round.alphaMap = circleMask(outline, zones.medal)
    body.add(photoBand(outline, zones.medal, round, 0.85))
  }

  const cap = new THREE.Group()
  cap.add(photoBand(outline, zones.cap, print))
  const lid = new THREE.Mesh(
    new THREE.CircleGeometry(outline.radiusAt(zones.cap[0] + 0.004), 48),
    new THREE.MeshStandardMaterial({ color: spirit.lid, roughness: 0.5 })
  )
  lid.rotation.x = -Math.PI / 2
  lid.position.y = heightAt(zones.cap[0])
  cap.add(lid)
  group.add(cap)

  const rings = profile(outline.radiusAt, zones.liquid, 0.93, 16)
  const point = new THREE.Vector3()

  // The liquid surface stays level however the bottle is tilted.
  const setFill = (fill) => {
    group.updateMatrixWorld()
    let min = Infinity
    let max = -Infinity
    rings.forEach((ring) => {
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2
        point.set(Math.sin(angle) * ring.x, ring.y, Math.cos(angle) * ring.x).applyMatrix4(body.matrixWorld)
        min = Math.min(min, point.y)
        max = Math.max(max, point.y)
      }
    })
    level.value = min + (max - min) * fill
  }

  const mouth = new THREE.Vector3(0, neck.top, 0)

  return { group, cap, setFill, mouth, radiusAt: outline.radiusAt }
}

// The photo with each row's edge colours carried outwards, so the shape has no
// see-through fringe or pale cut-out edge.
function bleed(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  const { data, width, height } = pixels
  for (let y = 0; y < height; y += 1) {
    const row = y * width * 4
    let left = 0
    while (left < width && data[row + left * 4 + 3] < 250) left += 1
    if (left === width) continue
    let right = width - 1
    while (data[row + right * 4 + 3] < 250) right -= 1
    const inset = Math.min(4, (right - left) >> 1)
    const fill = (from, to, source) => {
      for (let x = from; x < to; x += 1) data.copyWithin(row + x * 4, row + source * 4, row + source * 4 + 4)
    }
    fill(0, left + inset, left + inset)
    fill(right - inset + 1, width, right - inset)
  }
  context.putImageData(pixels, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// The photo keeps its own colours. Only the turn away at the sides is darkened,
// and two soft window reflections are laid over it. `mirror` is the reflection
// under a standing bottle: faint, and gone a third of the way down.
const skin = (map, mirror) =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, strength: { value: 1 } },
    side: mirror ? THREE.FrontSide : THREE.DoubleSide,
    transparent: mirror,
    depthWrite: !mirror,
    depthTest: !mirror,
    defines: mirror ? { MIRROR: '' } : {},
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vHeight;
      void main() {
        vUv = uv;
        vHeight = position.y;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float strength;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vHeight;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 colour = texture2D(map, vUv).rgb;
        colour *= mix(0.68, 1.0, smoothstep(0.0, 0.5, abs(n.z)));
        vec2 flat_ = normalize(n.xz);
        float left = pow(max(0.0, dot(flat_, vec2(-0.66, 0.75))), 170.0);
        float right = pow(max(0.0, dot(flat_, vec2(0.82, 0.57))), 70.0);
        colour += vec3(1.0, 0.97, 0.93) * (left * 0.24 + right * 0.08);
        float alpha = 1.0;
        #ifdef MIRROR
          alpha = strength * (1.0 - smoothstep(-2.0, -0.7, vHeight));
        #endif
        gl_FragColor = vec4(colour, alpha);
        #include <colorspace_fragment>
      }`,
  })

/** A closed bottle that looks like its product photo from the front. */
export async function createPhotoBottle(spirit) {
  const image = await loadImage(spirit.photo)
  const outline = traceOutline(image)
  const map = bleed(image)
  const material = skin(map, false)
  const group = new THREE.Group()

  const points = profile(outline.radiusAt, [0, 1], 1, 220)
  points.unshift(new THREE.Vector2(0, points[0].y))
  ;[1, -1].forEach((facing) => {
    const start = (facing === 1 ? 0 : Math.PI) - Math.PI / 2
    const geometry = new THREE.LatheGeometry(points, 64, start, Math.PI)
    const position = geometry.attributes.position
    const uvs = geometry.attributes.uv
    for (let i = 0; i < position.count; i += 1) {
      uvs.setXY(i, ...outline.uv(position.getX(i) * facing * 0.98, position.getY(i)))
    }
    group.add(new THREE.Mesh(geometry, material))
  })

  const lid = new THREE.Mesh(
    new THREE.CircleGeometry(points[points.length - 1].x, 48),
    new THREE.MeshStandardMaterial({ color: spirit.lid, roughness: 0.5 })
  )
  lid.rotation.x = -Math.PI / 2
  lid.position.y = heightAt(0)
  group.add(lid)

  // The same shape upside down below the base.
  const mirrored = skin(map, true)
  const mirror = new THREE.Group()
  group.children.slice(0, 2).forEach((half) => {
    const copy = new THREE.Mesh(half.geometry, mirrored)
    copy.renderOrder = 2
    mirror.add(copy)
  })
  mirror.scale.y = -1
  mirror.position.y = -BOTTLE_HEIGHT

  return { group, mirror, strength: mirrored.uniforms.strength, radiusAt: outline.radiusAt }
}
