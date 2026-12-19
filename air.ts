import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  vec3,
  vec4,
  float,
  uniform,
  mix,
  time,
  positionWorld,
  cameraPosition,
  texture3D,
} from 'three/tsl'
import type { SkyMesh } from 'three/addons/objects/SkyMesh.js'
import { noise, clamp } from './land'
// Integrated density along camera rays using a small periodic 3D noise field.
export function air(sky: SkyMesh, volume: boolean) {
  const tint = uniform(new T.Color()),
    cover = uniform(0.42),
    lum = uniform(1)
  const base = sky.material.colorNode as T.Node<'vec4'>
  const n = 48,
    vox = new Uint8Array(n ** 3)
  if (volume)
    for (let i = 0; i < vox.length; i++) {
      const x = i % n,
        y = Math.floor(i / n) % n,
        z = Math.floor(i / n / n)
      let field = 0
      for (const f of [1, 2, 4]) {
        const a = (x / n) * 6.283 * f,
          b = (y / n) * 6.283 * f,
          c = (z / n) * 6.283 * f
        field +=
          (Math.sin(a + Math.sin(b * 2) + Math.sin(c)) +
            Math.cos(c * 2 + Math.sin(a * 2) + b) +
            Math.sin(c * 3 + a * 2 - b)) /
          (f * 3)
      }
      vox[i] = clamp(130 + field * 121 + noise(x / 6, z / 6) * 7, 0, 255)
    }
  const texture = new T.Data3DTexture(vox, n, n, n)
  texture.format = T.RedFormat
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping
  texture.needsUpdate = true
  sky.material.colorNode = Fn(() => {
    const ray = positionWorld.sub(cameraPosition).normalize()
    const c = vec4(base)
      .rgb.mul(tint)
      .add(vec3(0.007, 0.014, 0.04).mul(lum.oneMinus()))
      .toVar()
    if (volume) {
      const density = float(0).toVar()
      Loop(8, ({ i }) => {
        const d = float(i).mul(0.025).add(0.31)
        const q = ray
          .mul(d.div(ray.y.max(0.05)))
          .add(vec3(time.mul(0.0036), 0, time.mul(0.0017)))
        const f = texture3D(texture, q).r
        density.addAssign(f.add(cover).sub(0.93).max(0).mul(0.45))
      })
      const cloud = mix(
        vec3(0.37, 0.51, 0.65),
        vec3(1.6, 1.51, 1.36),
        density.mul(1.3).oneMinus().clamp(),
      ).mul(lum)
      c.assign(
        mix(c, cloud, density.clamp().mul(ray.y.smoothstep(0.065, 0.33))),
      )
    }
    return vec4(c, 1)
  })()
  return (day: number, rain: boolean) => {
    tint.value.setRGB(0.43, 0.64, 0.91).multiplyScalar(rain ? 0.24 : 1)
    cover.value = rain ? 0.77 : 0.45
    lum.value = (0.036 + day * 0.96) * (rain ? 0.54 : 1)
  }
}
