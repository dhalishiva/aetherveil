import * as T from 'three/webgpu'
import { mesh, ground, pbr, V, glow, cos, sin, PI } from './land'
import { options } from './quest'
export function woodland(
  scene: T.Scene,
  batches: T.InstancedMesh[],
  pos: T.Vector3,
) {
  // Group by 96 m cells for frustum rejection. Each cell also has a low-detail crown mesh.
  const trees: T.LOD[] = []
  batches.forEach((b, k) => {
    const cells = new Map<number, number[]>(),
      matrix = new T.Matrix4(),
      point = new V(),
      tint = new T.Color()
    for (let i = 0; i < b.count; i++) {
      b.getMatrixAt(i, matrix)
      point.setFromMatrixPosition(matrix)
      const key = Math.floor(point.x / 96) * 100 + Math.floor(point.z / 96)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key)!.push(i)
    }
    scene.remove(b)
    const reduced =
      k === 0
        ? new T.IcosahedronGeometry(1).scale(3, 3.25, 3).translate(0, 5.6, 0)
        : new T.ConeGeometry(2.1, 8.5, 5).translate(0, 5.4, 0)
    const far = pbr('#ffffff')
    for (const ids of cells.values()) {
      const near = new T.InstancedMesh(b.geometry, b.material, ids.length),
        low = new T.InstancedMesh(reduced, far, ids.length)
      ids.forEach((id, i) => {
        b.getMatrixAt(id, matrix)
        b.getColorAt(id, tint)
        near.setMatrixAt(i, matrix)
        low.setMatrixAt(i, matrix)
        near.setColorAt(i, tint)
        low.setColorAt(i, tint)
      })
      near.castShadow = near.receiveShadow = true
      near.computeBoundingSphere()
      const lod = new T.LOD()
      lod.position.copy(near.boundingSphere!.center)
      low.position.copy(lod.position).negate()
      near.position.copy(low.position)
      lod.addLevel(near, 0)
      lod.addLevel(low, 150, 0.12)
      scene.add(lod)
      trees.push(lod)
    }
    b.dispose()
  })
  let last = ''
  return () => {
    if (options.quality === last) return
    last = options.quality
    for (const tree of trees)
      tree.levels[1].distance =
        last === 'Low'
          ? 78
          : last === 'Medium'
            ? 120
            : last === 'High'
              ? 174
              : 245
  }
}

export function passGate(scene: T.Scene) {
  const stone = pbr('#887b6a'),
    brass = pbr('#b68b4b', 0.42, 0.23),
    glint = glow('#ffca7a', 2)
  const root = new T.Group()
  scene.add(root)
  root.position.set(0, 65.12, 178)
  const block = new T.DodecahedronGeometry(1, 2)
  const a = block.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const f =
      1 + 0.065 * cos(13 * y + sin(z * 5)) + 0.038 * sin(17 * z + 11 * y)
    a.setXYZ(i, x * f, y + 0.066 * sin(7 * x + z), z * f)
  }
  block.computeVertexNormals()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const z = i * 0.51 - 2.3,
        x = s * (2.54 + 0.35 * sin(i * 53))
      const pebble = mesh(
        root,
        new T.DodecahedronGeometry(0.12 + 0.1 * cos(i * 34)),
        stone,
        x,
        ground(x, z + 178) - 65.1,
        z,
      )
      pebble.scale.y = 0.5
    }
    for (let i = 0; i < 6; i++) {
      const b = mesh(
        root,
        block,
        stone,
        s * (6.2 + 0.35 * sin(i * 77)),
        1.1 + i * 0.18,
        i * 2.6 - 2,
      )
      b.scale.set(3.9, 4 + 1.2 * cos(i), 3.4)
      b.rotation.y = i * 0.65
    }
    mesh(
      root,
      new T.CylinderGeometry(0.48, 0.76, 4, 10),
      stone,
      s * 2.55,
      1.8,
      0,
    )
    for (const y of [0.36, 3.65])
      mesh(
        root,
        new T.CylinderGeometry(0.85, 0.84, 0.32, 10),
        brass,
        s * 2.55,
        y,
        0,
      )
    mesh(root, new T.OctahedronGeometry(0.22), glint, s * 2.55, 2, 0.66)
    const lamp = new T.PointLight('#ffa74f', 4, 4)
    lamp.position.set(s * 2.55, 2, 0.95)
    root.add(lamp)
  }
  for (const [r, w, m] of [
    [2.55, 0.56, stone],
    [2.08, 0.08, brass],
    [3.1, 0.12, brass],
  ] as const)
    mesh(root, new T.TorusGeometry(r, w, 8, 28, PI), m, 0, 3.7)
  for (let i = 0; i <= 10; i++) {
    const a = (PI * i) / 10
    const key = mesh(
      root,
      new T.BoxGeometry(0.13, 1.14, 1.05),
      brass,
      2.58 * cos(a),
      3.7 + 2.58 * sin(a),
      0,
    )
    key.rotation.z = a - PI / 2
  }
  root.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
}
