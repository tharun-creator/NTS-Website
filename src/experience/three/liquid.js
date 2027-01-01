import * as THREE from 'three'

// The water's colours. DEEP matches --xp-liquid in experience.css, so the canvas meets the page with no seam.
const DEEP = '#180a07'
const AMBER = '#b8560e'
const RIM = '#ffd9a0'

// Depth of each row below the surface, as a fraction of the screen height.
const ROWS = [0, 0.004, 0.009, 0.017, 0.03, 0.05, 0.08, 0.12, 0.18, 0.26, 1.2]

const smooth = (from, to, value) => THREE.MathUtils.smoothstep(value, from, to)

/**
 * A band of rippling liquid that stands in front of the scene: see-through and
 * amber at the surface, solid and dark below it.
 */
export function createWater({ segments = 160 } = {}) {
  const columns = segments + 1
  const count = columns * ROWS.length
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const normals = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const depths = new Float32Array(count)
  const index = []
  ROWS.forEach((depth, row) => depths.fill(depth, row * columns, (row + 1) * columns))
  for (let row = 0; row < ROWS.length - 1; row += 1) {
    for (let i = 0; i < segments; i += 1) {
      const a = row * columns + i
      const b = a + columns
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('normal', normals)
  geometry.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1))
  geometry.setIndex(index)

  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.07,
    transmission: 1,
    ior: 1.33,
    thickness: 0.45,
    attenuationColor: AMBER,
    attenuationDistance: 0.9,
    envMapIntensity: 0.35,
    toneMapped: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDeep = { value: new THREE.Color(DEEP) }
    shader.uniforms.uAmber = { value: new THREE.Color(AMBER) }
    shader.uniforms.uRim = { value: new THREE.Color(RIM) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth;\nvarying float vDepth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = aDepth;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uDeep;\nuniform vec3 uAmber;\nuniform vec3 uRim;\nvarying float vDepth;')
      .replace(
        '#include <opaque_fragment>',
        `// Light enters through the surface, so the liquid is brightest just under it.
        outgoingLight = mix(outgoingLight, uAmber, 0.28 + 0.4 * exp(-vDepth * 40.0));
        // Deeper down it turns solid and dark.
        outgoingLight = mix(outgoingLight, uDeep, smoothstep(0.015, 0.17, vDepth));
        // The meniscus catches the light. Squared by hand: pow() of a negative number is undefined.
        float rim = vDepth / 0.006;
        outgoingLight += uRim * exp(-rim * rim) * 0.85;
        float glint = (vDepth - 0.026) / 0.007;
        outgoingLight += uRim * exp(-glint * glint) * 0.12;
        #include <opaque_fragment>`
      )
  }

  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false

  let level = null
  let speed = 0
  const splash = { x: 0, strength: 0 }

  // Height of the surface above its resting level. Three waves that never line up.
  const height = (x, time) => {
    let y = 0.045 * (0.5 * Math.sin(1.9 * x + 1.25 * time) + 0.32 * Math.sin(3.9 * x - 1.8 * time + 1.3) + 0.14 * Math.sin(8.3 * x + 2.6 * time + 0.4))
    if (splash.strength > 0.001) {
      const n = x - splash.x
      // Rings running outwards from where the pour lands, and a dent under it.
      y += splash.strength * (0.085 * Math.exp(-(n * n) / 1.1) * Math.sin(9 * Math.abs(n) - 11 * time) - 0.1 * Math.exp(-(n * n) / 0.028))
    }
    return y
  }

  // `target` is the resting height in screen pixels from the top. The level springs towards it.
  const settle = (target, screen, delta) => {
    if (level === null || Math.abs(target - level) > screen * 0.3) {
      level = target
      speed = 0
    } else {
      speed += ((target - level) * 190 - speed * 17) * delta
      level += speed * delta
    }
    level = THREE.MathUtils.clamp(level, target - screen * 0.07, target + screen * 0.07)
    return level
  }

  // `y` is the resting surface and `halfHeight`/`halfWidth` the view size, all at the mesh's depth.
  const update = (y, halfWidth, halfHeight, time) => {
    const p = positions.array
    const n = normals.array
    const left = -halfWidth * 1.04
    const step = (halfWidth * 2.08) / segments
    for (let i = 0; i < columns; i += 1) {
      const x = left + i * step
      const surface = y + height(x, time)
      const slope = (height(x + 0.03, time) - height(x - 0.03, time)) / 0.06
      for (let row = 0; row < ROWS.length; row += 1) {
        const depth = ROWS[row]
        const o = (row * columns + i) * 3
        // The ripple dies out with depth, so lower rows stay flat.
        const sway = 1 - smooth(0, 0.16, depth)
        p[o] = x
        p[o + 1] = y + (surface - y) * sway - depth * halfHeight * 2
        p[o + 2] = 0
        // Tipping the normals up near the top gives the edge its rounded, glossy look.
        const nx = -slope * sway + 0.05 * Math.sin(5.3 * x - 0.9 * time + depth * 30)
        const ny = 1.7 * Math.exp(-depth * 60) + 0.06 * Math.sin(3.1 * x + 1.4 * time + depth * 50)
        const length = Math.hypot(nx, ny, 1)
        n[o] = nx / length
        n[o + 1] = ny / length
        n[o + 2] = 1 / length
      }
    }
    positions.needsUpdate = true
    normals.needsUpdate = true
  }

  return { mesh, splash, settle, update }
}

/** Drops thrown up where the pour hits the water. */
// A second, softer wave behind the bottle. It rises more slowly than the front
// one, and is a flat shader so it costs next to nothing.
export function createBackWave() {
  const uniforms = {
    uTime: { value: 0 },
    uY: { value: 0 },
    uHalfWidth: { value: 1 },
    uHalfHeight: { value: 1 },
    uTop: { value: new THREE.Color('#f59a34') },
    uDeep: { value: new THREE.Color(DEEP) },
    uRim: { value: new THREE.Color(RIM) },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime, uY, uHalfWidth, uHalfHeight;
      varying float vDepth;
      void main() {
        float x = position.x * uHalfWidth * 2.1;
        float wave = 0.09 * (0.6 * sin(1.4 * x - 0.8 * uTime + 2.0) + 0.4 * sin(2.9 * x + 1.1 * uTime));
        float y = position.y > 0.0 ? uY + wave : uY - uHalfHeight * 2.4;
        vDepth = (uY - y) / (uHalfHeight * 2.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop, uDeep, uRim;
      varying float vDepth;
      void main() {
        vec3 color = mix(uTop, uDeep, smoothstep(0.02, 0.42, vDepth));
        float rim = vDepth / 0.005;
        color += uRim * exp(-rim * rim) * 0.35;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 120, 1), material)
  mesh.frustumCulled = false
  mesh.visible = false
  const update = (y, halfWidth, halfHeight, time) => {
    uniforms.uY.value = y
    uniforms.uHalfWidth.value = halfWidth
    uniforms.uHalfHeight.value = halfHeight
    uniforms.uTime.value = time
  }
  return { mesh, update }
}

export function createDroplets(total = 28) {
  const material = new THREE.MeshPhysicalMaterial({
    color: '#e98a24',
    emissive: '#5a2404',
    roughness: 0.05,
    clearcoat: 1,
    envMapIntensity: 1.6,
  })
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), material, total)
  mesh.frustumCulled = false
  mesh.visible = false

  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const drops = Array.from({ length: total }, () => {
    const up = 1.2 + 1.8 * random()
    return { vx: (random() - 0.5) * 1.9, vy: up, vz: (random() - 0.5) * 0.7, life: (2 * up) / 11, phase: random(), size: 0.012 + random() * random() * 0.032 }
  })
  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  const scale = new THREE.Vector3()
  const still = new THREE.Quaternion()

  const update = (x, y, z, strength, time) => {
    mesh.visible = strength > 0.03
    if (!mesh.visible) return
    drops.forEach((drop, i) => {
      const age = ((time / drop.life + drop.phase) % 1) * drop.life
      position.set(x + drop.vx * age, y + drop.vy * age - 5.5 * age * age, z + drop.vz * age)
      const size = drop.size * Math.sqrt(strength) * Math.min(1, 14 * age)
      // Stretched as it leaves the surface, round again near the top.
      const stretch = 1 + 0.9 * Math.exp(-9 * age)
      scale.set(size / Math.sqrt(stretch), size * stretch, size / Math.sqrt(stretch))
      mesh.setMatrixAt(i, matrix.compose(position, still, scale))
    })
    mesh.instanceMatrix.needsUpdate = true
  }

  return { mesh, update }
}

const RINGS = 48
const SIDES = 12
const forward = new THREE.Vector3(0, 0, 1)
const fallback = new THREE.Vector3(1, 0, 0)

// A glossy tube of liquid whose cross-section is rebuilt every frame.
function createTube(color, rings) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    emissive: new THREE.Color(color).multiplyScalar(0.25),
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2,
  })
  const count = (rings + 1) * (SIDES + 1)
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const normals = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const index = []
  for (let ring = 0; ring < rings; ring += 1) {
    for (let s = 0; s < SIDES; s += 1) {
      const a = ring * (SIDES + 1) + s
      const b = a + SIDES + 1
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('normal', normals)
  geometry.setIndex(index)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false

  const side = new THREE.Vector3()
  const up = new THREE.Vector3()
  const normal = new THREE.Vector3()

  // `wide` and `thin` are the radii across and through the tube.
  const set = (ring, point, tangent, wide, thin = wide) => {
    side.crossVectors(tangent, forward)
    if (side.lengthSq() < 0.001) side.crossVectors(tangent, fallback)
    side.normalize()
    up.crossVectors(side, tangent)
    for (let s = 0; s <= SIDES; s += 1) {
      const angle = (s / SIDES) * Math.PI * 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const o = ring * (SIDES + 1) + s
      positions.setXYZ(o, point.x + side.x * cos * wide + up.x * sin * thin, point.y + side.y * cos * wide + up.y * sin * thin, point.z + side.z * cos * wide + up.z * sin * thin)
      normal.copy(side).multiplyScalar(cos * thin).addScaledVector(up, sin * wide).normalize()
      normals.setXYZ(o, normal.x, normal.y, normal.z)
    }
  }
  const commit = () => {
    positions.needsUpdate = true
    normals.needsUpdate = true
  }

  return { mesh, set, commit }
}

export function createStream(color = '#c4640c') {
  const tube = createTube(color, RINGS)
  const { mesh } = tube
  const landing = new THREE.Vector3()
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()

  // `from` is the bottle mouth, `direction` the neck axis, `floor` where it lands.
  // Returns the landing point, or null while nothing is pouring.
  const update = (from, direction, floor, strength, time) => {
    mesh.visible = strength > 0.01 && from.y > floor
    if (!mesh.visible) return null
    const vx = direction.x * 1.1
    const vy = direction.y * 1.1
    const vz = direction.z * 1.1
    // Time at which the falling liquid reaches the floor.
    const end = Math.min(4, (vy + Math.sqrt(vy * vy + 4 * 2.6 * (from.y - floor))) / 5.2)

    for (let ring = 0; ring <= RINGS; ring += 1) {
      const t = (ring / RINGS) * end
      const wobble = Math.sin(t * 9 - time * 11) * 0.018 * t
      point.set(from.x + vx * t + wobble, from.y + vy * t - 2.6 * t * t, from.z + vz * t)
      tangent.set(vx, vy - 5.2 * t, vz).normalize()
      // Falling liquid speeds up and thins, with beads running down it.
      const speed = Math.hypot(vx, vy - 5.2 * t, vz)
      let radius = 0.085 * strength * Math.max(0.55, Math.min(1, Math.sqrt(1.6 / speed)))
      radius *= 1 + 0.13 * Math.sin(27 * t - 9 * time) + 0.05 * Math.sin(61 * t + 15 * time)
      tube.set(ring, point, tangent, radius)
    }
    tube.commit()
    return landing.copy(point)
  }

  return { mesh, update }
}

// The ribbon's path in bottle space: it crosses in front at the shoulder and the
// base, and passes behind at label height, so the label is never covered.
const SWIRL = [
  [0, 1.98, 0], [0.4, 2.35, 0.1], [1.05, 1.75, 0], [0.9, 0.85, 0.75], [0, 0.42, 1.05],
  [-1.05, 0.12, 0.55], [-1.35, -0.55, -0.55], [0, -0.95, -1.25], [1.35, -1.35, -0.45],
  [1, -1.88, 0.75], [-0.15, -2.08, 1.12], [-1.25, -1.8, 0.45], [-1.75, -1.05, -0.15], [-2.15, -0.35, 0],
]
const LOOPS = 160

/** Whisky flung from the neck in a ribbon round the bottle. Add it to the bottle's group. */
export function createRibbon(color = '#d27010') {
  const tube = createTube(color, LOOPS)
  const { mesh } = tube
  const path = new THREE.CatmullRomCurve3(SWIRL.map((p) => new THREE.Vector3(...p)))
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()

  // The ribbon runs along the path from `tail` to `head`, both 0 to 1.
  const update = (head, tail, time) => {
    mesh.visible = head - tail > 0.01
    if (!mesh.visible) return
    for (let ring = 0; ring <= LOOPS; ring += 1) {
      const u = ring / LOOPS
      const at = tail + (head - tail) * u
      path.getPointAt(at, point)
      path.getTangentAt(at, tangent)
      point.x += Math.sin(at * 23 - time * 3.1) * 0.035
      point.y += Math.sin(at * 17 - time * 4.3) * 0.045
      // Tapered at both ends, with waves of thickness running along it.
      const taper = Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))) ** 0.55
      const swell = 1 + 0.28 * Math.sin(at * 34 - time * 5) + 0.1 * Math.sin(at * 83 + time * 7)
      const flat = 0.5 + 0.5 * Math.sin(at * 11 - time * 1.7)
      tube.set(ring, point, tangent, (0.06 + 0.09 * flat) * taper * swell, 0.04 * taper * swell)
    }
    tube.commit()
  }

  return { mesh, update }
}
