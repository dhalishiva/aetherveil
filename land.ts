import * as T from 'three/webgpu'
export const { sin, cos, abs, sqrt, hypot, max, min, exp, PI } = Math
export const V = T.Vector3,
  C = T.Color,
  clamp = T.MathUtils.clamp
let seed = 8542
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
}
function smooth(t: number) {
  return t * t * (3 - 2 * t)
}
export const step = (a: number, b: number, x: number) =>
  smooth(clamp((x - a) / (b - a), 0, 1))
export function noise(x: number, z: number) {
  const u = Math.floor(x),
    v = Math.floor(z),
    a = smooth(x - u),
    b = smooth(z - v)
  return (
    (hash(u, v) * (1 - a) + hash(u + 1, v) * a) * (1 - b) +
    (hash(u, v + 1) * (1 - a) + hash(u + 1, v + 1) * a) * b
  )
}
export function river(x: number) {
  return 15 + 18 * sin(x * 0.031) - x * 0.17
}
const cache = new Float32Array(401 * 401).fill(NaN)
function relief(x: number, z: number) {
  const index = (z / 4 + 200) * 401 + x / 4 + 200
  if (Number.isFinite(cache[index])) return cache[index]
  const value = sample(x, z)
  cache[index] = value
  return value
}
function sample(x: number, z: number) {
  const edge = hypot(x * 0.95, z),
    n = noise(x / 84, z / 84),
    rock = noise(x / 24, z / 24),
    fine = noise(x / 7, z / 7)
  const ridge = step(330, 630, edge + 62 * n)
  let y =
    14 +
    11 * n +
    3 * rock +
    fine +
    9 * sin(0.022 * z + 0.01 * x) +
    ridge * (120 + 100 * abs(n) + 32 * rock + 11 * fine + 20 * sin(0.035 * x))
  y += step(150, 182, z + rock * 8) * step(135, 20, abs(x)) * (54 + 10 * n)
  y +=
    step(142, 165, -x + rock * 10) *
    step(168, 54, abs(z - 50)) *
    (54 + rock * 9)
  y += step(130, 160, -z + n * 16) * step(180, 40, abs(x - 185)) * 52
  const shore = hypot(x * 0.91, z * 1.22) + rock * 6 + n * 14
  const channel = abs(z - river(x)) + fine * 1.5
  const k = min(
    step(74, 147, shore),
    1 - step(-165, -115, x) * step(370, 315, x) * step(36, 6, channel),
  )
  const base = y * k + (-5 + rock * 2) * (1 - k)
  const shelf = step(151, 166, z) * step(207, 180, z) * step(33, 8, abs(x))
  const h = base * (1 - shelf) + (65 + 0.04 * (z - 170) + 0.04 * rock) * shelf
  for (const [cx, cz, cy] of [
    [220, 180, 13],
    [-240, -125, 23],
    [212, -211, 64],
    [0, -156, 15],
  ]) {
    if (abs(x - cx) < 35 && abs(z - cz) < 35)
      return (
        h +
        (cy - h) *
          step(cx === 0 ? 34 : 22, cx === 0 ? 20 : 11, hypot(x - cx, z - cz))
      )
  }
  return h
}
// Match the two actual terrain triangles underfoot.
export function height(x: number, z: number) {
  const a = Math.floor(x / 4) * 4,
    b = Math.floor(z / 4) * 4,
    u = (x - a) / 4,
    v = (z - b) / 4
  const l = relief(a, b + 4),
    r = relief(a + 4, b)
  return u + v <= 1
    ? relief(a, b) * (1 - u - v) + l * v + r * u
    : relief(a + 4, b + 4) * (u + v - 1) + l * (1 - u) + r * (1 - v)
}
export const ground = (x: number, z: number) => max(0, height(x, z))
export function mesh<G extends T.BufferGeometry, M extends T.Material>(
  parent: T.Object3D,
  geo: G,
  mat: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export const pbr = (color: string, roughness = 0.82, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export const glow = (color: string, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new C(color).multiplyScalar(intensity) })
export function landscape(scene: T.Scene) {
  const geo = new T.PlaneGeometry(1600, 1600, 400, 400).rotateX(-PI / 2)
  const pos = geo.attributes.position,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, relief(pos.getX(i), pos.getZ(i)))
  }
  geo.computeVertexNormals()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = pos.getY(i),
      ny = geo.attributes.normal.getY(i),
      n = noise(x / 36, z / 36)
    const color = new C('#688942')
      .lerp(new C('#cec25e'), step(-0.5, 0.8, n + 0.4 * noise(x / 8, z / 8)))
      .lerp(new C('#e4c997'), step(5, 0, y))
    color.lerp(
      new C('#786965').lerp(
        new C('#b8aaa0'),
        noise(x / 23, y * 0.5 + z * 0.05) * 0.45 + 0.5,
      ),
      max(step(0.9, 0.6, ny), step(78, 135, y)),
    )
    color
      .lerp(new C('#edf7ff'), step(143, 191, y + 22 * n) * step(0.35, 0.75, ny))
      .multiplyScalar(0.88 + 0.22 * noise(x / 5, z / 6) + 0.09 * rand())
    colors.push(...color.toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const terrain = mesh(
    scene,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true }),
  )
  const lake = mesh(
    scene,
    new T.PlaneGeometry(1300, 1300).rotateX(-PI / 2),
    pbr('#2896a4', 0.2),
  )
  const ring = new T.Group()
  scene.add(ring)
  ring.position.set(0, 93, -125)
  ring.rotation.set(-0.19, -0.32, 0.14)
  const copper = pbr('#b37a43', 0.4, 0.32),
    stone = pbr('#eaddc6'),
    light = glow('#7afffb', 3)
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8
    if (j !== 6 && j !== 11) {
      const rim = mesh(
        ring,
        new T.TorusGeometry(42, 3.3, 6, 16, 0.36),
        j % 4 ? stone : copper,
      )
      rim.rotation.z = a
    }
    const tip = mesh(
      ring,
      new T.OctahedronGeometry(1),
      copper,
      46 * cos(a),
      46 * sin(a),
      0,
    )
    tip.rotation.z = a - PI / 2
    tip.scale.set(1.6, j % 4 ? 4 : 11, 2)
  }
  for (const r of [37, 39, 45])
    mesh(ring, new T.TorusGeometry(r, 0.33, 6, 128), r === 37 ? light : copper)
  const heart = mesh(ring, new T.OctahedronGeometry(1), light)
  heart.scale.set(4, 11, 4)
  return { terrain, lake, ring }
}
