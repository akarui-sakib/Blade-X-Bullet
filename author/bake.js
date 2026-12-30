import * as T from 'three'
import fs from 'node:fs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { fighter } from './fighter'
import { duel } from '../engine'
global.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const V = (...a) => new T.Vector3(...a)
async function build(cow) {
  const name = cow ? 'Cowboy' : 'Samurai',
    m = fighter(cow),
    p = duel(0).players[+cow]
  p.x = p.yaw = 0
  m.pose(p, 1 / 60, 0)
  const { root, head, tail, torso, arms, legs, weapons } = m
  root.updateMatrixWorld(true)
  const output = new T.Group()
  output.name = name
  const bones = [],
    bindings = new Map(),
    buckets = new Map(),
    materials = new Map()
  function joint(name, obj, parent, anchor = null) {
    const bone = new T.Bone()
    bone.name = name
    const mat = obj.matrixWorld.clone()
    if (anchor) mat.setPosition(anchor)
    bone.userData.bindDriver = obj.matrixWorld.toArray()
    bone.userData.restWorld = mat.toArray()
    const par = parent ?? output
    par.add(bone)
    mat
      .premultiply(par.matrixWorld.clone().invert())
      .decompose(bone.position, bone.quaternion, bone.scale)
    bone.scale.set(1, 1, 1)
    bone.updateMatrixWorld(true)
    bone.userData.restWorld = bone.matrixWorld.toArray()
    bindings.set(obj, bones.length)
    bones.push(bone)
    return bone
  }
  const spine = joint('Spine', torso)
  joint('Head', head, spine)
  joint('Scarf', tail, spine)
  for (let j = 0; j < 2; j++) {
    const [a, b, c] = arms[j],
      [d, e, f] = legs[j],
      side = j ? 'L' : 'R'
    let top = (o) => V(0, 0.45, 0).applyMatrix4(o.matrixWorld)
    const arm = joint('UpperArm' + side, a, spine, top(a))
    const low = joint('Forearm' + side, b, arm, top(b))
    const hand = joint('Hand' + side, c, low)
    joint('Grip' + side, weapons[j], hand)
    const leg = joint('Thigh' + side, d, spine, top(d))
    const shin = joint('Calf' + side, e, leg, top(e))
    joint('Foot' + side, f, shin)
  }
  const drapes = root.children.filter((x) => x.userData.drape)
  joint('Hem', drapes[0], spine)
  const skeleton = new T.Skeleton(bones)
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.isSprite ||
      !o.visible ||
      (!cow && legs.some((row) => row.slice(0, 2).some((k) => k === o.parent)))
    )
      return
    let ref = o
    while (ref && !bindings.has(ref)) ref = ref.parent
    let id = bindings.get(ref) ?? 0
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    const ix = [],
      wt = [],
      P = g.attributes.position
    const drape = drapes.indexOf(o)
    const mat = o.material
    if (!materials.has(mat)) {
      const copy = new T.MeshStandardMaterial({
        color: mat.color,
        roughness: mat.roughness,
        metalness: mat.metalness,
        side: mat.side,
        vertexColors: mat.vertexColors,
      })
      copy.name = mat.name || 'Layer' + materials.size
      materials.set(mat, copy)
    }
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i),
        v = g.attributes.uv.getY(i)
      let a = id,
        b = 0,
        w = 0
      if (o.userData.shoulder) {
        b = bindings.get(arms[P.getX(i) > 0 ? 1 : 0][0])
        w = o.userData.shoulder[i]
      } else if (drape > 0) {
        const [thigh, shin] = legs[drape - 1]
        a = bindings.get(shin)
        b = bindings.get(thigh)
        w = T.MathUtils.smoothstep(v, 0.28, 0.74)
      } else if (drape === 0) {
        b = 0
        w = T.MathUtils.smoothstep(v, 0.26, 0.96)
      } else if (
        o === ref &&
        /^(Forearm|Calf|UpperArm|Thigh)/.test(bones[a].name)
      ) {
        b = bones.indexOf(bones[a].parent)
        w = 0.38 * T.MathUtils.smoothstep(v, 0.66, 1)
      } else if (mat.name === 'Portrait') {
        b = 0
        w = 1 - T.MathUtils.smoothstep(y, 1.49, 1.61)
      }
      ix.push(a, b, 0, 0)
      wt.push(1 - w, w, 0, 0)
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ix, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(wt, 4))
    if (!buckets.has(mat)) buckets.set(mat, [])
    buckets.get(mat).push(g)
  })
  for (let [mat, list] of buckets) {
    const mesh = new T.SkinnedMesh(mergeGeometries(list), materials.get(mat))
    mesh.name = mesh.material.name + 'Mesh'
    output.add(mesh)
    mesh.bind(skeleton)
  }
  const result = await new GLTFExporter().parseAsync(output, {
    binary: true,
    trs: true,
  })
  fs.writeFileSync('assets/' + name + '.glb', Buffer.from(result))
  console.log(name, bones.length, result.byteLength)
}
build(false).then(() => build(true))
