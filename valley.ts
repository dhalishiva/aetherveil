import { woodland, passGate } from './detail'
import { options } from './quest'
import { burn } from './battle'
import * as T from 'three/webgpu'
import {
  reflector,
  screenUV,
  viewportSharedTexture,
  normalWorld,
  uniform,
  positionWorld,
  positionLocal,
  positionGeometry,
  time,
  sin as wave,
  vec3,
  vec2,
  texture,
  mix,
  color,
  normalView,
  positionView,
  uv,
  attribute,
  mx_noise_float,
} from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sites } from './battle'
import {
  V,
  C,
  mesh,
  pbr,
  glow,
  landscape,
  ground,
  height,
  noise,
  rand,
  PI,
  abs,
  min,
  max,
  sin,
  cos,
  step,
  clamp,
} from './land'

export const obstacles: { x: number; z: number; r: number }[] = []
export function decorate(
  scene: T.Scene,
  world: ReturnType<typeof landscape>,
  pos: T.Vector3,
  advanced: boolean,
) {
  const obj = new T.Object3D(),
    avatar = uniform(new V()),
    wet = uniform(0),
    light = uniform(new C())
  const place = (
    group: T.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    tint: string | T.Color,
    angle = rand() * 6.28,
  ) => {
    obj.position.set(x, y, z)
    obj.scale.set(sx, sy, sz)
    obj.rotation.y = angle
    obj.updateMatrix()
    group.setMatrixAt(i, obj.matrix)
    group.setColorAt(i, typeof tint === 'string' ? new C(tint) : tint)
  }
  function batch(g: T.BufferGeometry, m: T.Material, n: number) {
    const b = new T.InstancedMesh(g, m, n)
    scene.add(b)
    return b
  }
  const soil = new T.MeshStandardNodeMaterial({ vertexColors: true })
  const strata = mx_noise_float(positionWorld.mul(vec3(0.14, 0.9, 0.14)))
    .mul(0.37)
    .add(0.85)
  const crag = normalWorld.y.smoothstep(0.52, 0.9).oneMinus()
  const detail = mx_noise_float(positionWorld.mul(vec3(1.3, 3, 1.3)))
    .mul(0.21)
    .add(0.98)
  soil.colorNode = vec3(detail)
    .mul(mix(1, strata, crag))
    .mul(wet.mul(-0.25).add(1))
  soil.roughnessNode = wet.mul(-0.52).add(0.9)
  ;(world.terrain as T.Mesh).material = soil
  world.terrain.receiveShadow = true
  const rocks = new T.DodecahedronGeometry(1, 0)
  const a = rocks.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      y = a.getY(i)
    a.setXYZ(
      i,
      x * (1 + 0.24 * sin(y * 6 + z)),
      y + 0.16 * z,
      z * (1 + 0.2 * cos(x * 7)),
    )
  }
  rocks.computeVertexNormals()
  const crags = batch(rocks, pbr('#ffffff'), 1050)
  for (let i = 0; i < crags.count; i++) {
    const x = (rand() - 0.5) * 970,
      z = (rand() - 0.5) * 970,
      h = ground(x, z)
    const size =
      abs(x) < 6 && z > 164 && z < 196
        ? 0.01
        : h > 85
          ? 6 + rand() * 18
          : rand() * 1.5
    place(
      crags,
      i,
      x,
      h - 0.3 * size,
      z,
      size,
      size * (0.6 + rand()),
      size * 0.77,
      new C('#938478').multiplyScalar(0.65 + rand() * 0.55),
    )
  }
  const trunk = batch(
    new T.CylinderGeometry(0.08, 0.36, 6, 7).translate(0, 2.8, 0),
    pbr('#563e30'),
    1700,
  )
  const clumps: T.BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const b = rocks
      .clone()
      .scale(1.65, 1.35, 1.6)
      .translate(1.75 * cos(i * 2.4), 4.4 + i * 0.29, 1.75 * sin(i * 2.4))
    clumps.push(b)
  }
  clumps.push(rocks.clone().scale(2.5, 1.8, 2.6).translate(0, 7.1, 0))
  const leaves = new T.MeshStandardNodeMaterial({ roughness: 0.85 })
  leaves.positionNode = positionLocal.add(
    vec3(wave(time.mul(1.7).add(positionLocal.y)).mul(0.09), 0, 0),
  )
  const canopy = batch(mergeGeometries(clumps), leaves, 1700)
  const pines = batch(
    mergeGeometries(
      [0, 1, 2, 3, 4].map((i) =>
        new T.ConeGeometry(2.1 - i * 0.29, 4 - i * 0.24, 8).translate(
          0,
          3 + i * 1.24,
          0,
        ),
      ),
    ),
    leaves,
    1700,
  )
  let broad = 0,
    pine = 0
  for (let i = 0; i < 1700; i++) {
    let x = 0,
      z = 0,
      h = 0
    do {
      x = (rand() - 0.5) * 840
      z = (rand() - 0.5) * 820
      if (i < 720) {
        x = -80 - rand() * 198
        z = rand() * 245 - 180
      }
      h = height(x, z)
    } while (
      [
        [78, 104],
        [294, 275],
        [-138, 52],
        [-317, 147],
        [93, -305],
        [312, -152],
      ].some(([a, b]) => abs(x - a) < 6 && abs(z - b) < 6) ||
      sites.some(([a, b]) => abs(x - a) < 22 && abs(z - b) < 22) ||
      h < 2 ||
      h > 120 ||
      noise(x * 0.027, z * 0.027) < -0.37 ||
      (abs(x) < 16 && abs(z - 170) < 32) ||
      (abs(x - 19) < 7 && abs(z - 133) < 8)
    )
    if (i < 4) {
      x = [-18, 16, -19, 21][i]
      z = [164, 161, 168, 165][i]
      h = ground(x, z)
    }
    const s = 0.55 + rand() ** 2 * 1.2,
      conifer = i > 3 && (h > 45 || rand() < 0.46)
    const tint = new C(conifer ? '#1e4942' : '#446b31').lerp(
      new C(conifer ? '#5c813c' : rand() < 0.26 ? '#ec9236' : '#a5b23c'),
      rand(),
    )
    place(trunk, i, x, h - 0.65, z, s, s, s, '#ffffff')
    place(
      conifer ? pines : canopy,
      conifer ? pine++ : broad++,
      x,
      h - 0.4,
      z,
      s,
      s,
      s,
      tint,
    )
    obstacles.push({ x, z, r: 0.32 * s })
  }
  for (const tree of [canopy, trunk, pines, crags]) {
    tree.castShadow = true
    tree.receiveShadow = true
  }
  canopy.count = broad
  pines.count = pine
  const updateTrees = woodland(scene, [canopy, pines], pos)
  passGate(scene)
  const grass = new T.BufferGeometry()
  grass.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.055, 0, 0, 0.055, 0, 0, 0.022, 0.61, 0.09, -0.026, 0.61, 0.09, 0, 1,
        0.27,
      ],
      3,
    ),
  )
  grass.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
  grass.computeVertexNormals()
  const blade = new T.MeshBasicNodeMaterial({ side: T.DoubleSide })
  const scorch = uniform(new V(9999, 0, 0)),
    tip = positionGeometry.y
  const off = attribute('root', 'vec3'),
    wind = wave(off.x.mul(0.65).add(off.z.mul(0.4)).add(time.mul(2.6)))
  const away = off.sub(avatar),
    touch = away.length().smoothstep(0.05, 1.1).oneMinus()
  blade.positionNode = positionLocal
    .add(
      vec3(wind.mul(0.36), touch.mul(-0.63), wind.mul(0.15)).mul(tip.mul(tip)),
    )
    .add(away.mul(touch).mul(tip))
  blade.colorNode = off
    .sub(scorch)
    .length()
    .smoothstep(1.2, 3.45)
    .mul(0.8)
    .add(0.2)
    .mul(light)
    .mul(tip.mul(0.88).add(0.27))
  const blades = batch(grass, blade, 47000),
    roots = new T.InstancedBufferAttribute(new Float32Array(47000 * 3), 3)
  grass.setAttribute('root', roots)
  blades.frustumCulled = false
  let count = blades.count
  let px = Infinity,
    pz = Infinity
  const tiles = new Map<number, string>()
  const baseTint = new C('#6e8939'),
    goldTint = new C('#f7e579'),
    hue = new C()
  function meadow() {
    const desired =
      options.quality === 'Low'
        ? 11000
        : options.quality === 'Medium'
          ? 24000
          : options.quality === 'High'
            ? 38000
            : 47000
    if (count !== desired) {
      count = desired
      px = Infinity
      tiles.clear()
    }
    const tx = Math.floor(pos.x / 5),
      tz = Math.floor(pos.z / 5)
    if (tx === px && tz === pz) return
    px = tx
    pz = tz
    const size = count / 25
    // Keep the centre tiles as the camera crosses a boundary. Refill only the entering row.
    for (let x = tx - 2; x <= tx + 2; x++)
      for (let z = tz - 2; z <= tz + 2; z++) {
        const slot = (((x % 5) + 5) % 5) * 5 + (((z % 5) + 5) % 5),
          id = x + ',' + z
        if (tiles.get(slot) === id) continue
        tiles.set(slot, id)
        let seed = ((x + 155) * 7417 + (z + 154) * 3151) >>> 0
        function sample() {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
          return seed / 4294967296
        }
        for (let i = slot * size; i < (slot + 1) * size; i++) {
          const wx = (x + sample()) * 5,
            wz = (z + sample()) * 5,
            h = height(wx, wz)
          const f = noise(wx * 0.3, wz * 0.3),
            s = (0.19 + sample() * 0.31) * (0.84 + 0.4 * f)
          hue.copy(baseTint).lerp(goldTint, 0.35 + 0.28 * f + sample() * 0.29)
          place(
            blades,
            i,
            wx,
            h - 0.06,
            wz,
            0.55,
            h < 0.05 ? 0 : s,
            0.61,
            hue,
            sample() * 6.28,
          )
          roots.setXYZ(i, wx, h, wz)
        }
      }
    blades.count = count
    blades.instanceMatrix.needsUpdate = roots.needsUpdate = true
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true
  }
  const map = new Uint8Array(512 * 512)
  for (let i = 0; i < map.length; i++)
    map[i] = clamp(
      -height(
        ((i % 512) / 512 - 0.5) * 1300,
        (0.5 - Math.floor(i / 512) / 512) * 1300,
      ) * 45,
      0,
      255,
    )
  const bed = new T.DataTexture(map, 512, 512, T.RedFormat)
  bed.magFilter = T.LinearFilter
  bed.needsUpdate = true
  const water = new T.MeshStandardNodeMaterial({
    transparent: true,
    roughness: 0.23,
  })
  const depth = texture(bed, uv()).r
  const ripple = mx_noise_float(
    positionWorld
      .mul(vec3(0.78, 0, 2.1))
      .add(vec3(time.mul(0.51), 0, time.mul(0.72))),
  )
  const fresnel = normalView
    .dot(positionView.negate().normalize())
    .abs()
    .oneMinus()
    .pow(3)
  const sea = mix(color('#47e3c3'), color('#086a83'), depth).add(
    ripple.mul(0.09),
  )
  water.colorNode = mix(sea, color('#a4d3ef'), fresnel).add(
    depth.add(ripple.mul(0.08)).smoothstep(0.01, 0.13).oneMinus().mul(0.38),
  )
  water.opacityNode = depth.mul(0.48).add(0.52)
  if (advanced) {
    const mirror = reflector({ resolutionScale: 0.36, bounces: false })
    mirror.target.rotation.x = -Math.PI / 2
    scene.add(mirror.target)
    const bend = vec2(ripple.mul(0.004), ripple.mul(0.009))
    mirror.uvNode = screenUV.flipX().add(bend)
    const refracted = viewportSharedTexture(screenUV.add(bend)).rgb
    const sparkle = ripple
      .mul(4)
      .sin()
      .abs()
      .pow(14)
      .mul(depth.oneMinus())
      .mul(0.16)
    water.emissiveNode = mix(
      refracted.mul(depth.oneMinus()).mul(0.28).add(sparkle),
      mirror.rgb,
      fresnel.mul(0.64).add(0.13),
    )
  }

  ;(world.lake as T.Mesh).material = water
  const waterSheet = new T.MeshBasicNodeMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  const stream = mx_noise_float(
    uv()
      .mul(vec2(36, 3))
      .add(vec2(0, time.mul(-1.25))),
  )
  waterSheet.colorNode = mix(
    color('#7fbdca'),
    color('#f2ffff'),
    stream.add(0.63),
  ).mul(light)
  waterSheet.opacityNode = stream.mul(0.4).add(0.7)
  const veil = new T.PlaneGeometry(1, 1, 36, 32)
  const verts = veil.attributes.position
  for (let i = 0; i < verts.count; i++) {
    const u = verts.getX(i),
      v = verts.getY(i) + 0.5,
      z = 57 + 19 * u
    const y = ground(-168, z) * (1 - v * v)
    verts.setXYZ(i, -169 + 35 * v + sin(21 * u) * 0.36, y, z)
  }
  veil.computeVertexNormals()
  mesh(scene, veil, waterSheet)
  const falls = batch(
    new T.CylinderGeometry(0.5, 1.2, 1, 6),
    new T.MeshStandardMaterial({
      color: '#c7fffc',
      transparent: true,
      opacity: 0.39,
    }),
    57,
  )
  for (let i = 0; i < 57; i++) {
    const up = true,
      z = -92,
      h = 84 + rand() * 10
    place(
      falls,
      i,
      up ? (rand() - 0.5) * 14 : -140 + rand() * 3,
      h * 0.5,
      z,
      up ? 0.16 : 1.5,
      h,
      up ? 0.14 : 1.4,
      up ? '#a6fafe' : '#ffffff',
    )
  }
  const plumes = batch(
    new T.TetrahedronGeometry(0.4),
    new T.MeshBasicMaterial({
      color: '#dcffff',
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
    500,
  )
  plumes.frustumCulled = false
  const mist = batch(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: '#defbff',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
    95,
  )
  const shower = batch(
    new T.PlaneGeometry(0.018, 0.8),
    new T.MeshBasicMaterial({
      color: '#defbff',
      transparent: true,
      opacity: 0.48,
      side: T.DoubleSide,
    }),
    900,
  )
  const fireflies = batch(
    new T.OctahedronGeometry(0.034),
    glow('#ffe996', 3),
    160,
  )
  const flowers = batch(new T.IcosahedronGeometry(0.037), pbr('#ffffee'), 650)
  for (let i = 0; i < 650; i++) {
    const x = rand() * 20 - 10,
      z = rand() * 12 + 160
    place(
      flowers,
      i,
      x,
      height(x, z) + 0.16 + rand() * 0.19,
      z,
      1,
      0.75,
      1,
      i % 4 ? '#ffcf49' : '#fff7da',
    )
  }
  const stars = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 2200; i++)
    points.push(
      ...new V(rand() - 0.5, rand() * 0.65, rand() - 0.5)
        .normalize()
        .multiplyScalar(920)
        .toArray(),
    )
  stars.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const starlight = new T.Points(
    stars,
    new T.PointsMaterial({ size: 1.65, fog: false, color: '#eaffff' }),
  )
  scene.add(starlight)
  return (t: number, day: number, rain: boolean) => {
    updateTrees()
    meadow()
    scorch.value.copy(burn)
    avatar.value.copy(pos)
    light.value.setScalar(0.18 + 0.87 * day * (rain ? 0.56 : 1))
    wet.value = rain ? 1 : 0
    starlight.visible = day < 0.25 && !rain
    starlight.position.copy(pos)
    shower.visible = rain
    fireflies.visible = day < 0.6
    for (let i = 0; i < 500; i++) {
      const f = (t * 0.24 + i * 0.617) % 1,
        up = i > 280
      const x = up ? sin(i * 55) * 6 * f : -168 + 35 * f,
        z = up ? -92 - f * 32 : 57 + sin(i * 89) * 9
      place(
        plumes,
        i,
        x,
        up ? f * 91 : (1 - f * f) * ground(-168, z),
        z,
        0.77,
        2.3,
        0.68,
        '#ffffff',
        i,
      )
    }
    plumes.instanceMatrix.needsUpdate = true
    for (let i = 0; i < 95; i++)
      place(
        mist,
        i,
        -138 + sin(i * 23) * 4,
        1 + ((t * 2 + i * 1.5) % 6),
        56 + sin(i * 17) * 10,
        3,
        2,
        3,
        '#ffffff',
        i,
      )
    if (rain)
      for (let i = 0; i < 900; i++)
        place(
          shower,
          i,
          pos.x + sin(i * 38) * 14,
          pos.y + ((((i * 7.459 + t * -18) % 17) + 17) % 17) - 5,
          pos.z + cos(i * 346) * 14,
          1,
          1,
          1,
          '#ffffff',
          i,
        )
    if (fireflies.visible)
      for (let i = 0; i < 160; i++)
        place(
          fireflies,
          i,
          pos.x + sin(i * 9.4) * 14,
          ground(pos.x + sin(i * 9.4) * 14, pos.z + cos(i) * 14) +
            1.2 +
            sin(i + t),
          pos.z + cos(i) * 14,
          1,
          1,
          1,
          '#ffffff',
          0,
        )
    for (const m of [mist, shower, fireflies]) {
      m.frustumCulled = false
      m.instanceMatrix.needsUpdate = true
    }
  }
}
