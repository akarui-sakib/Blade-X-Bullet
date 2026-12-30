import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { grain, weave } from './world'
let library
export function loadRigs() {
  return (library ??= Promise.all(
    rigBytes.map(async (encoded, index) => {
      const bytes = Uint8Array.from(atob(encoded), (s) => s.charCodeAt(0))
      const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '')
      scene.traverse((obj) => {
        if (!obj.isSkinnedMesh) return
        obj.castShadow = obj.receiveShadow = true
        obj.frustumCulled = false
        const m = obj.material
        if (!index && m.name === 'Layer11') m.color.setHex(0x741f1e)
        if (!index && m.name === 'Layer0') m.color.setHex(0x846848)
        if (m.name === 'Portrait') {
          m.color.multiplyScalar(0.78)
          m.emissive.setHex(0x1d0904)
          m.roughness = 0.76
        } else if (m.metalness < 0.3) {
          const tex = m.color.b > m.color.r ? weave : grain
          m.normalMap = tex.normalMap
          m.normalScale.setScalar(0.45)
          m.roughnessMap = tex.roughnessMap
        }
      })
      return scene
    }),
  ).then((models) => {
    templates = models
  }))
}
let templates
// Convert IK world transforms into the local matrices of the imported joint hierarchy.
export function bindRig(root, cow, controls) {
  const model = clone(templates[Number(cow)])
  root.add(model)
  const targets = []
  model.traverse((bone) => {
    if (!bone.isBone) return
    const driver = controls[bone.name]
    const rest = new T.Matrix4().fromArray(bone.userData.restWorld)
    const inv = new T.Matrix4().fromArray(bone.userData.bindDriver).invert()
    bone.matrixAutoUpdate = false
    targets.push({ bone, driver, offset: inv.multiply(rest) })
  })
  if (targets.length !== 18) throw new Error('Incomplete rig')
  const shrink = new T.Matrix4().makeScale(0.0001, 0.0001, 0.0001)
  return () => {
    root.updateMatrixWorld(true)
    for (let { bone, driver, offset } of targets) {
      bone.matrixWorld.multiplyMatrices(driver.matrixWorld, offset)
      if (!driver.visible && bone.name.startsWith('Grip'))
        bone.matrixWorld.multiply(shrink)
      bone.matrix
        .copy(bone.parent.matrixWorld)
        .invert()
        .multiply(bone.matrixWorld)
      bone.matrixWorldNeedsUpdate = true
    }
  }
}
