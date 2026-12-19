import * as T from 'three/webgpu'
import {
  mrt,
  output,
  velocity,
  pass,
  normalView,
  vec4,
  uniform,
} from 'three/tsl'
import { traa } from 'three/addons/tsl/display/TRAANode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js'
export function effects(
  renderer: T.WebGPURenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
  ultra: boolean,
) {
  sun.shadow.mapSize.setScalar(ultra ? 2048 : 1024)
  sun.shadow.normalBias = 0.08
  sun.shadow.bias = -0.00024
  Object.assign(sun.shadow, {
    shadowNode: new CSMShadowNode(sun, {
      cascades: ultra ? 3 : 2,
      maxFar: 130,
      lightMargin: 160,
    }),
  })
  sun.castShadow = true
  renderer.shadowMap.enabled = true
  const pipeline = new T.RenderPipeline(renderer),
    beauty = pass(scene, camera)
  beauty.setMRT(mrt({ output, velocity, normal: normalView }))
  const rgb = beauty.getTextureNode('output'),
    depth = beauty.getTextureNode('depth'),
    motion = beauty.getTextureNode('velocity')
  const occlusion = ao(depth, beauty.getTextureNode('normal'), camera)
  occlusion.resolutionScale = 0.5
  occlusion.samples.value = ultra ? 12 : 6
  occlusion.radius.value = 0.85
  const smooth = traa(rgb, depth, motion, camera)
  const grade = uniform(new T.Color())
  const lit = smooth.rgb
    .mul(occlusion.getTextureNode().r.mul(0.45).add(0.55))
    .mul(grade)
  const glow = bloom(rgb, 0.025, 0.41, 1.9)
  pipeline.outputNode = vec4(lit, 1).add(glow)
  return (x: number, y: number) => {
    grade.value.setRGB(
      x < -110 ? 0.92 : 1.03,
      1,
      y < 1 ? 1.1 : x < -110 ? 1.02 : 0.96,
    )
    pipeline.render()
  }
}
