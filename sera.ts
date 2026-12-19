import * as T from 'three/webgpu'
import {
  V,
  C,
  PI,
  sin,
  cos,
  abs,
  max,
  min,
  clamp,
  mesh,
  ground,
  glow,
  pbr,
} from './land'
export function sculpt(root: T.Group) {
  const bones: T.Bone[] = [],
    pts: number[] = [],
    cols: number[] = [],
    faces: number[] = [],
    weights: number[] = [],
    ids: number[] = []
  function joint(
    name: string,
    parent: T.Bone | null,
    x: number,
    y: number,
    z: number,
  ) {
    const b = new T.Bone()
    b.name = name
    b.position.set(x, y, z)
    parent?.add(b)
    bones.push(b)
    return b
  }
  const hips = joint('pelvis', null, 0, 0.9, 0),
    spine = joint('spine', hips, 0, 0.12, 0),
    head = joint('head', spine, 0, 0.46, 0)
  const gold = '#f6ba57',
    teal = '#15515c',
    indigo = '#172339',
    scarf = '#c02735',
    ivory = '#ffedcd',
    brown = '#542c2b',
    hair = '#723429',
    skin = '#f4b187'
  // Cross sections in bind space. Each row controls height, width, depth, centre and joint blend.
  function loft(b: T.Bone, tint: string, rows: number[][], second = b, n = 16) {
    const base = pts.length / 3,
      c = new C(tint)
    rows.forEach(([y, w, d, x = 0, z = 0, m = 0], k) => {
      for (let j = 0; j < n; j++) {
        const a = (2 * PI * j) / n,
          idx = base + k * n + j,
          next = base + k * n + ((j + 1) % n)
        pts.push(x + w * cos(a), y, z + d * sin(a))
        cols.push(...c.toArray())
        weights.push(1 - m, m, 0, 0)
        ids.push(bones.indexOf(b), bones.indexOf(second), 0, 0)
        if (k) faces.push(idx - n, idx, next, next, next - n, idx - n)
      }
    })
  }
  loft(
    hips,
    teal,
    [
      [0.7, 0.26, 0.17],
      [0.86, 0.2, 0.14],
      [0.96, 0.154, 0.113, 0, 0, 0.2],
      [1.1, 0.143, 0.1, 0, 0, 0.8],
      [1.25, 0.183, 0.136, 0, -0.02, 1],
      [1.36, 0.207, 0.12, 0, 0, 1],
      [1.416, 0.11, 0.083, 0, 0, 1],
    ],
    spine,
  )
  loft(hips, gold, [
    [0.688, 0.264, 0.172],
    [0.715, 0.261, 0.174],
  ])
  loft(hips, brown, [
    [0.92, 0.184, 0.138],
    [1, 0.166, 0.123],
  ])
  for (const y of [0.913, 0.997])
    loft(hips, gold, [
      [y, 0.189 - (y - 0.91) * 0.23, 0.141 - (y - 0.91) * 0.19],
      [y + 0.014, 0.185 - (y - 0.91) * 0.23, 0.14 - (y - 0.91) * 0.19],
    ])
  loft(spine, ivory, [
    [1.31, 0.21, 0.145],
    [1.36, 0.222, 0.14],
    [1.42, 0.14, 0.104],
    [1.46, 0.077, 0.081],
  ])
  loft(spine, skin, [
    [1.4, 0.073, 0.07],
    [1.57, 0.064, 0.065],
  ])
  loft(head, skin, [
    [1.48, 0.02, 0.035, 0, -0.06],
    [1.512, 0.077, 0.085, 0, -0.037],
    [1.58, 0.125, 0.12, 0, -0.02],
    [1.67, 0.13, 0.123, 0, -0.008],
    [1.76, 0.07, 0.08],
  ])
  loft(head, hair, [
    [1.43, 0.095, 0.06, 0, 0.085],
    [1.54, 0.144, 0.092, 0, 0.065],
    [1.66, 0.151, 0.138, 0, 0.021],
    [1.71, 0.146, 0.153],
    [1.77, 0.119, 0.125],
    [1.813, 0.055, 0.064],
    [1.82, 0, 0],
  ])
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.031,
      z = -0.135 + 0.066 * (i / 4) ** 2
    loft(head, i % 2 ? '#673233' : hair, [
      [1.686 - 0.023 * abs(i), 0, 0, x - 0.022, z],
      [1.714, 0.028, 0.023, x, z],
      [1.766, 0.026, 0.022, x * 0.9, z * 0.82],
      [1.79, 0, 0, x * 0.66, z * 0.62],
    ])
  }
  loft(head, '#a04f48', [
    [1.526, 0.018, 0.007, 0, -0.125],
    [1.533, 0.024, 0.007, 0, -0.124],
  ])
  loft(spine, scarf, [
    [1.37, 0.155, 0.145],
    [1.414, 0.181, 0.153],
    [1.452, 0.128, 0.126],
    [1.49, 0.104, 0.111],
  ])
  const braid = joint('braid', head, 0, 0.124, 0.12)
  for (let i = 0; i < 9; i++) {
    const y = 1.66 - i * 0.052,
      x = 0.019 * cos(i * PI),
      z = 0.16 + i * 0.012,
      r = 0.064 - i * 0.0037
    loft(braid, i === 7 ? gold : i % 2 ? brown : hair, [
      [y - 0.054, r * 0.55, r * 0.55, x, z],
      [y, r, r, x, z],
      [y + 0.05, r * 0.57, r * 0.61, x, z],
    ])
  }
  const limbs = [-1, 1].map((s) => {
    const x = 0.102 * s,
      a = 0.222 * s
    const thigh = joint('thigh' + s, hips, x, 0, 0),
      shin = joint('shin' + s, thigh, 0, -0.425, 0),
      foot = joint('ankle' + s, shin, 0, -0.39, 0)
    const arm = joint('shoulder' + s, spine, a, 0.323, 0),
      elbow = joint('elbow' + s, arm, 0, -0.29, 0),
      hand = joint('hand' + s, elbow, 0, -0.265, 0)
    const tail = joint('ribbon' + s, spine, 0.1 * s, 0.4, 0.12)
    loft(head, indigo, [
      [1.586, 0.018, 0.01, 0.052 * s, -0.131],
      [1.607, 0.022, 0.012, 0.053 * s, -0.128],
      [1.62, 0.01, 0.006, 0.052 * s, -0.127],
    ])
    loft(head, ivory, [
      [1.603, 0.005, 0.005, 0.049 * s, -0.141],
      [1.613, 0.004, 0.005, 0.05 * s, -0.141],
    ])
    loft(
      thigh,
      indigo,
      [
        [0.39, 0.063, 0.066, x, 0, 1],
        [0.47, 0.069, 0.074, x, 0, 0.55],
        [0.61, 0.082, 0.091, x],
        [0.8, 0.102, 0.114, x],
        [0.9, 0.083, 0.09, x],
      ],
      shin,
    )
    loft(shin, brown, [
      [0.053, 0.064, 0.074, x],
      [0.16, 0.059, 0.069, x],
      [0.32, 0.079, 0.085, x],
      [0.43, 0.075, 0.08, x],
    ])
    loft(shin, gold, [
      [0.38, 0.08, 0.088, x],
      [0.409, 0.08, 0.086, x],
    ])
    loft(foot, '#382331', [
      [0.008, 0.068, 0.139, x, -0.056],
      [0.05, 0.073, 0.15, x, -0.056],
      [0.087, 0.066, 0.125, x, -0.046],
      [0.13, 0.058, 0.069, x],
    ])
    loft(
      arm,
      ivory,
      [
        [1.012, 0.05, 0.049, a, 0, 1],
        [1.066, 0.066, 0.064, a, 0, 0.49],
        [1.15, 0.065, 0.066, a],
        [1.29, 0.08, 0.079, a],
        [1.348, 0.082, 0.09, a],
        [1.4, 0.025, 0.025, a],
      ],
      elbow,
    )
    loft(arm, s === 1 ? gold : teal, [
      [1.255, 0.092, 0.091, a],
      [1.32, 0.103, 0.102, a],
      [1.382, 0.084, 0.081, a],
      [1.409, 0.019, 0.03, a],
    ])
    loft(elbow, teal, [
      [0.78, 0.049, 0.05, a],
      [0.9, 0.065, 0.068, a],
      [1.022, 0.062, 0.067, a],
    ])
    for (const y of [0.805, 0.96, 1])
      loft(elbow, gold, [
        [y, 0.069, 0.071, a],
        [y + 0.016, 0.069, 0.071, a],
      ])
    loft(hand, brown, [
      [0.665, 0.017, 0.02, a],
      [0.695, 0.045, 0.047, a],
      [0.77, 0.041, 0.05, a],
      [0.812, 0.037, 0.039, a],
    ])
    loft(tail, gold, [
      [0.672 + s * 0.12, 0.06, 0.022, s * 0.245, 0.355],
      [0.704 + s * 0.12, 0.066, 0.021, s * 0.24, 0.349],
    ])
    loft(tail, scarf, [
      [0.51 + s * 0.15, 0.006, 0.009, s * 0.27, 0.39],
      [0.7 + s * 0.1, 0.065, 0.018, s * 0.242, 0.34],
      [1.05, 0.082, 0.024, s * 0.167, 0.238],
      [1.412, 0.074, 0.049, s * 0.1, 0.105],
    ])
    return { thigh, shin, foot, arm, elbow, hand, tail, s }
  })
  const geo = new T.BufferGeometry()
  for (const [key, data] of Object.entries({
    position: pts,
    color: cols,
    skinWeight: weights,
  }))
    geo.setAttribute(
      key,
      new T.Float32BufferAttribute(data, key === 'skinWeight' ? 4 : 3),
    )
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const body = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.66,
    }),
  )
  body.add(hips)
  body.bind(new T.Skeleton(bones))
  body.frustumCulled = false
  body.castShadow = true
  root.add(body)
  const sword = new T.Group()
  limbs[1].hand.add(sword)
  const brass = pbr(gold, 0.32, 0.4)
  mesh(sword, new T.CylinderGeometry(0.025, 0.022, 0.34, 9), brass)
  mesh(
    sword,
    new T.CylinderGeometry(0.028, 0.037, 0.34, 6),
    brass,
    0,
    0.13,
  ).rotation.z = PI / 2
  mesh(
    sword,
    new T.CylinderGeometry(0.002, 0.072, 1.02, 4),
    pbr('#c2e9f7', 0.21, 0.35),
    0,
    0.65,
  ).scale.z = 0.39
  const edge = mesh(
    sword,
    new T.CylinderGeometry(0.004, 0.016, 0.85, 4),
    glow('#79efff', 2),
    0.028,
    0.57,
  )
  sword.rotation.x = 1.58
  sword.rotation.z = -0.45
  const wing = new T.Group()
  root.add(wing)
  wing.position.y = 1.56
  for (const s of [-1, 1]) {
    const g = new T.BufferGeometry(),
      v = []
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      v.push(
        s * u * 2.65,
        0.48 * sin(u * 2.6),
        -0.38 + u * 0.42,
        s * u * 2.65,
        0.48 * sin(u * 2.6) - 0.17,
        1.22 - u * 0.98 + (i % 2) * 0.18,
      )
      if (i % 2 === 0) {
        const rib = mesh(
          wing,
          new T.CylinderGeometry(0.016, 0.024, 1.75 - u, 5),
          brass,
          s * u * 2.65,
          0.48 * sin(u * 2.6) - 0.08,
          0.4 - 0.22 * u,
        )
        rib.rotation.x = 1.72
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    const ix = []
    for (let i = 0; i < 16; i += 2)
      ix.push(i, i + 1, i + 2, i + 1, i + 2, i + 3)
    g.setIndex(ix)
    g.computeVertexNormals()
    mesh(
      wing,
      g,
      new T.MeshStandardMaterial({
        color: '#e2b25d',
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.89,
      }),
    )
  }
  let stride = 0,
    weight = 0
  return {
    wing,
    edge,
    animate(
      dt: number,
      t: number,
      speed: number,
      mode: string,
      swing = 0,
      hurt = 0,
    ) {
      const fly = mode === 'glide',
        swim = mode === 'swim',
        climb = mode === 'climb',
        jump = mode === 'jump'
      wing.visible = fly
      weight += (min(1, speed * 0.26) - weight) * (1 - Math.exp(-11 * dt))
      stride += dt * (speed > 6 ? 13 : 9)
      hips.position.y =
        0.9 + 0.045 * weight * abs(sin(stride)) + 0.009 * sin(t * 2.8)
      hips.rotation.x = swim ? -1.12 : fly ? -0.32 : -weight * 0.1
      spine.rotation.y = sin(stride) * weight * 0.17 + swing * 1.25
      spine.rotation.x = hurt * 0.42
      head.rotation.x = swim ? 0.87 : weight * 0.066
      braid.rotation.x = -0.19 - weight * 0.46 + 0.084 * cos(5 * t)
      for (const l of limbs) {
        const v = sin(stride) * l.s * weight
        const sample = root.localToWorld(new V(l.s * 0.1, 0, -v * 0.32))
        const lift = clamp(
          ground(sample.x, sample.z) - root.position.y,
          0,
          0.18,
        )
        const bend = Math.acos(1 - lift / 0.82)
        const smooth = 1 - Math.exp(-18 * dt)
        l.thigh.rotation.x +=
          ((fly
            ? -0.38
            : climb
              ? 0.8 + v * 0.7
              : jump
                ? 0.44 * l.s + 0.26
                : v * 0.68 + bend) -
            l.thigh.rotation.x) *
          smooth
        l.shin.rotation.x +=
          (-bend * 2 -
            0.105 -
            (jump || fly
              ? 0.51
              : climb
                ? 0.8
                : weight * max(0, -cos(stride) * l.s) * 0.87) -
            l.shin.rotation.x) *
          smooth
        l.foot.rotation.x = -l.shin.rotation.x * 0.56
        l.arm.rotation.z =
          l.s * (fly ? 1.44 : swim ? 1.06 + v * 0.46 : 0.13 + abs(v) * 0.12)
        l.arm.rotation.x = climb
          ? 2.35 - v * 0.53
          : swim
            ? v * 2
            : -v * 0.58 + (l.s === 1 ? swing * 1.84 : 0)
        l.elbow.rotation.x =
          0.14 + weight * 0.44 + (l.s === 1 ? swing * 0.45 : 0)
        l.tail.rotation.x = -0.17 - weight * 0.51 + 0.096 * sin(t * 4 + l.s)
        l.tail.rotation.z = l.s * 0.09 + 0.095 * sin(t * 3)
      }
    },
  }
}
