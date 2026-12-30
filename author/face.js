import * as T from 'three'
import fs from 'node:fs'
import { PNG } from 'pngjs'
import { mesh, oval, material } from '../world'
const source = process.env.MH_DATA || 'node_modules/makehuman-data/public/data'
const model = JSON.parse(
  fs.readFileSync(source + '/models/human_full_size.json'),
)
// Fit MakeHuman head and neck topology to the garment collar. Retain face UVs.
export function portrait(head, cow) {
  const dir =
    source +
    '/skins/' +
    (cow ? 'middleage_caucasian_male' : 'young_asian_male') +
    '/textures/'
  const tex = PNG.sync.read(fs.readFileSync(dir + fs.readdirSync(dir)[0]))
  const {
    vertices: v,
    faces: f,
    uvs: [uv],
  } = model
  const pos = [],
    colors = [],
    tri = [],
    uvs = [],
    ids = new Map()
  function put(i, j) {
    if (ids.has(i)) return ids.get(i)
    let [x, y, z] = v.slice(i * 3, i * 3 + 3)
    const idx = pos.length / 3
    ids.set(i, idx)
    const jaw = Math.max(0, Math.min(1, (7.15 - y) * 1.5))
    pos.push(
      x * (cow ? 0.128 : 0.121) * (1 + 0.125 * jaw),
      (y - 6.94) * 0.116,
      (z - 0.47) * 0.124 + 0.004,
    )
    let u = uv[2 * j],
      w = uv[2 * j + 1]
    uvs.push(u, w)
    let k =
      4 *
      (Math.floor((1 - w) * (tex.height - 1)) * tex.width +
        Math.floor(u * (tex.width - 1)))
    let c = new T.Color().setRGB(
      tex.data[k] / 255,
      tex.data[k + 1] / 255,
      tex.data[k + 2] / 255,
      T.SRGBColorSpace,
    )
    if (cow && y < 6.76 && z > 0.6 && Math.abs(x) > 0.12) c.multiplyScalar(0.45)
    colors.push(c.r, c.g, c.b)
    return idx
  }
  for (let k = 0; k < f.length; k += 10) {
    if (
      f[k + 5] !== 0 ||
      f.slice(k + 1, k + 5).some((i) => v[3 * i + 1] < 5.91)
    )
      continue
    const [a, b, c, d] = [0, 1, 2, 3].map((j) =>
      put(f[k + 1 + j], f[k + 6 + j]),
    )
    tri.push(a, b, c, a, c, d)
  }
  let geo = new T.BufferGeometry()
  for (let [key, arr, n] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uvs, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(arr, n))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  const mat = material(0xd3b6a2, 0.71)
  mat.name = 'Portrait'
  mat.vertexColors = true
  mesh(head, geo, mat)
  for (let i of [-1, 1]) {
    oval(head, material(0x806852), 0.038 * i, 0.031, 0.112, 0.013, 0.007, 0.011)
    oval(head, material(0x281a13), 0.038 * i, 0.031, 0.122, 0.005, 0.004, 0.002)
  }
}

// Project the MakeHuman chest and upper back into the jacket pattern, retaining
// shoulder weights from both segments of the original upper arm.
export function jacket(torso, cow, fabric) {
  const {
    vertices: v,
    faces: f,
    skinIndices: si,
    skinWeights: sw,
    bones,
  } = model
  const pos = [],
    uv = [],
    idx = [],
    weights = [],
    ids = new Map()
  const fit = (i) => {
    if (ids.has(i)) return ids.get(i)
    const k = pos.length / 3
    ids.set(i, k)
    const [x, y, z] = v.slice(i * 3, i * 3 + 3)
    const t = y / 5.7,
      h = 0.009 + y * 0.098
    const mid = 0.32 + 0.34 * Math.sin(t * 3.14)
    const a = Math.atan2(x, (z - mid) * 1.34)
    const radius = Math.min(1.04, Math.hypot(x / 1.37, (z - mid) / 0.97))
    const depth = 0.152 + 0.012 * Math.sin(t * 3.14)
    const w = 0.193 + 0.055 * Math.pow(t, 2)
    const fold =
      0.007 * Math.sin(13 * a + 4 * t) + 0.004 * Math.cos(7 * a - 29 * t)
    const scale = 1 + fold / 0.2
    const lateral = x * (y > 4 ? 0.111 : 0.13)
    const u = Math.min(1, Math.max(0, (y - 4.1) / 1.25))
    pos.push(
      (Math.sin(a) * w * radius * (1 - u) + lateral * u) * scale,
      h + 0.003 * Math.sin(5 * a),
      ((1 - u) * Math.cos(a) * depth * radius + u * (z - 0.23) * 0.143) * scale,
    )
    uv.push(a / 6.283 + 0.5, t)
    let weight = 0
    for (let j = 0; j < 4; j++)
      if (/upperarm|shoulder/.test(bones[si[4 * i + j]].name))
        weight += sw[4 * i + j]
    weights.push(weight * 0.64)
    return k
  }
  for (let k = 0; k < f.length; k += 10) {
    if (f[k + 5] !== 0) continue
    const row = f.slice(k + 1, k + 5)
    if (
      row.some(
        (i) =>
          v[3 * i + 1] < 0.45 ||
          v[3 * i + 1] > 5.84 ||
          Math.abs(v[3 * i]) > 2.14,
      )
    )
      continue
    const [a, b, c, d] = row.map(fit)
    idx.push(a, b, c, a, c, d)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const o = mesh(torso, geo, fabric)
  o.userData.shoulder = weights
}
