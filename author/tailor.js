import { portrait, jacket } from './face'
import * as T from 'three'
import {
  V,
  mesh,
  group,
  oval,
  tube,
  box,
  material,
  grain,
  weave,
  ink,
  leather,
  gold,
  steel,
} from '../world'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const { sin, cos, PI } = Math
// Tailor a surface from elliptical cross sections [height,width,depth,forward offset].
export function form(
  parent,
  mat,
  rings,
  fold = 0,
  count = 32,
  shape = null,
  arc = 0,
) {
  const pos = [],
    uv = [],
    index = []
  for (let j = 0; j < rings.length; j++) {
    const [height, w, d, z = 0] = rings[j],
      v = j / (rings.length - 1)
    for (let k = 0; k <= count; k++) {
      let a = arc + ((2 * PI - 2 * arc) * k) / count
      let r =
        1 +
        fold *
          (0.68 * sin(9 * a + v * 0.6) +
            0.32 * sin(18 * a + v * 1.3) +
            0.27 * sin(4 * a - v * 3))
      let p = V(w * sin(a) * r, height, z + d * cos(a) * r)
      if (shape) shape(p, a, v, j)
      pos.push(...p.toArray())
      uv.push(k / count, v)
      if (k < count && j < rings.length - 1) {
        let i = j * (count + 1) + k
        index.push(i, i + 1, i + count + 1, i + 1, i + count + 2, i + count + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  const o = mesh(parent, g, mat)
  o.userData.custom = true
  return o
}
function cord(p, m, r, ...pts) {
  let path = new T.CatmullRomCurve3(pts.map((t) => V(...t)))
  let o = mesh(
    p,
    new T.TubeGeometry(path, Math.max(5, pts.length * 3), r, 6, false),
    m,
  )
  o.userData.custom = true
  return o
}
// Consolidate fixed details under a moving bone without merging its child joints.
export function batch(p) {
  p.updateMatrixWorld(true)
  let sets = new Map()
  for (let o of [...p.children]) {
    if (!o.isMesh || o.children.length) continue
    let g = o.geometry.clone()
    g.applyMatrix4(o.matrix)
    if (!sets.has(o.material)) sets.set(o.material, [])
    sets.get(o.material).push(g)
    p.remove(o)
    if (o.userData.custom) o.geometry.dispose()
  }
  for (let [m, list] of sets) {
    const g = mergeGeometries(list)
    if (!g) throw Error('Invalid garment mesh')
    mesh(p, g, m).userData.custom = true
    list.forEach((x) => x.dispose())
  }
}
const hide = material(0x37231a, 0.68, 0.025, grain),
  hair = material(0x1b1513, 0.97, 0, grain),
  edge = material(0x93613c, 0.74, 0.04, grain),
  lapel = material(0x293449, 0.88, 0, weave),
  rope = material(0xbca172, 0.91, 0, weave)
export function dress(
  cow,
  torso,
  head,
  { fabric, skin, wine, straw, boot, sash, denim },
) {
  if (cow) wine = hide
  head.scale.set(cow ? 1.04 : 0.97, 1, 1)
  oval(torso, cow ? denim : fabric, 0, -0.05, 0, 0.196, 0.133, 0.139)
  // Ribcage, gathered waist and sloping shoulders.
  form(
    torso,
    fabric,
    [
      [-0.095, 0.155, 0.113],
      [-0.038, 0.195, 0.145],
      [0.068, 0.175, 0.124],
      [0.136, 0.19, 0.15],
      [0.16, 0.183, 0.14],
      [0.205, 0.185, 0.149],
      [0.31, 0.203, 0.155],
      [0.407, 0.229, 0.164],
      [0.475, 0.25, 0.145],
      [0.519, 0.233, 0.134],
      [0.553, 0.176, 0.116],
      [0.59, 0.094, 0.091],
      [0.6, 0.001, 0.001],
    ],
    0.039,
  )
  form(torso, skin, [
    [0.51, 0.089, 0.084],
    [0.65, 0.074, 0.077, 0.017],
    [0.71, 0.087, 0.08, 0.02],
  ])
  form(
    torso,
    cow ? hide : sash,
    [
      [0.005, 0.185, 0.149],
      [0.018, 0.204, 0.159],
      [0.046, 0.202, 0.16],
      [0.053, 0.199, 0.158],
      [0.097, 0.198, 0.15],
      [0.112, 0.185, 0.148],
    ],
    0.014,
  )
  form(
    torso,
    cow ? leather : wine,
    [
      [0.041, 0.207, 0.164],
      [0.072, 0.205, 0.162],
    ],
    0.012,
  )
  oval(torso, gold, 0, 0.058, 0.166, 0.043, 0.033, 0.011)
  if (cow) {
    form(
      torso,
      denim,
      [
        [0.109, 0.107, 0.034, 0.132],
        [0.4, 0.155, 0.039, 0.14],
        [0.5, 0.115, 0.043, 0.125],
        [0.566, 0.08, 0.036, 0.092],
      ],
      0.03,
    )
    for (let k = 0; k < 6; k++)
      oval(torso, gold, 0, 0.15 + 0.066 * k, 0.174, 0.009, 0.009, 0.006)
    for (let i of [-1, 1]) {
      cord(
        torso,
        hide,
        0.031,
        [i * 0.082, 0.568, 0.07],
        [i * 0.147, 0.474, 0.136],
        [i * 0.089, 0.331, 0.165],
        [i * 0.072, 0.121, 0.149],
      )
      cord(
        torso,
        edge,
        0.004,
        [i * 0.077, 0.568, 0.095],
        [i * 0.128, 0.474, 0.161],
        [i * 0.068, 0.331, 0.187],
        [i * 0.053, 0.121, 0.17],
      )
      cord(
        torso,
        leather,
        0.021,
        [i * 0.16, 0.044, 0.11],
        [i * 0.21, 0.02, 0.013],
        [i * 0.16, 0.011, -0.103],
      )
      for (let k = 0; k < 7; k++) {
        let a = i * (0.46 + k * 0.153)
        tube(torso, gold, 0.21 * sin(a), 0.062, 0.166 * cos(a), 0.01, 0.064)
      }
      let holster = group(torso, i * 0.212, 0.045, 0)
      holster.rotation.x = 0.23
      form(
        holster,
        hide,
        [
          [-0.24, 0.025, 0.037],
          [-0.21, 0.04, 0.054],
          [-0.06, 0.052, 0.075],
          [0, 0.059, 0.079],
        ],
        0.02,
      )
      tube(holster, leather, 0, -0.05, 0, 0.058, 0.042, 0.08)
      oval(holster, gold, i * 0.058, -0.05, 0, 0.009, 0.011, 0.01)
      batch(holster)
    }
  } else {
    for (let i of [-1, 1]) {
      cord(
        torso,
        lapel,
        0.034,
        [i * 0.092, 0.566, 0.065],
        [i * 0.082, 0.484, 0.15],
        [-i * 0.025, 0.355, 0.167],
        [-i * 0.145, 0.173, 0.11],
      )
      cord(
        torso,
        sash,
        0.008,
        [i * 0.072, 0.566, 0.09],
        [i * 0.061, 0.492, 0.18],
        [-i * 0.043, 0.356, 0.191],
        [-i * 0.15, 0.18, 0.13],
      )
    }
    let sc = group(torso, 0.202, 0.05, -0.346)
    sc.rotation.x = 1.32
    tube(sc, ink, 0, 0, 0, 0.025, 1.025)
    tube(sc, gold, 0, 0.497, 0, 0.028, 0.033)
    tube(sc, gold, 0, -0.501, 0, 0.026, 0.018)
    for (let j = 0; j < 3; j++)
      cord(
        torso,
        wine,
        0.009,
        [-0.18, 0.068, 0.09],
        [-0.218, 0.023, 0.111],
        [-0.22 + j * 0.01, -0.119, 0.16 + j * 0.014],
      )
    oval(torso, sash, 0, 0.405, -0.165, 0.048, 0.048, 0.007)
    oval(torso, clothDark, 0, 0.405, -0.172, 0.032, 0.032, 0.005)
  }
  // A layered neckerchief, with a wind-driven free tail.
  form(
    torso,
    wine,
    [
      [0.483, 0.072, 0.054, 0.118],
      [0.53, 0.12, 0.109, 0.056],
      [0.566, 0.146, 0.154, 0.016],
      [0.59, 0.13, 0.142, 0.013],
      [0.619, 0.133, 0.138, 0.009],
      [0.637, 0.099, 0.111],
    ],
    0.05,
  )
  const tail = group(torso, -0.087, 0.575, -0.1)
  for (let i = 0; i < 2; i++) {
    let o = form(
      tail,
      wine,
      [
        [-0.365 + i * 0.11, 0.033, 0.006],
        [-0.26 + i * 0.085, 0.046, 0.008, 0.024],
        [-0.107, 0.04, 0.012, -0.018],
        [0, 0.026, 0.023],
      ],
      0.06,
    )
    o.rotation.z = i * 0.37 - 0.19
  }
  batch(tail)
  portrait(head, cow)
  form(
    head,
    hair,
    [
      [-0.071, 0.083, 0.067, -0.044],
      [0.023, 0.109, 0.088, -0.035],
      [0.111, 0.113, 0.117, -0.008],
      [0.167, 0.096, 0.1],
      [0.202, 0.002, 0.002],
    ],
    0.034,
  )
  for (let i of [-1, 1]) {
    oval(head, hair, i * 0.04, 0.054, 0.127, 0.028, 0.004, 0.005).rotation.z =
      i * 0.18
    if (cow) {
      oval(
        head,
        hair,
        i * 0.021,
        -0.032,
        0.131,
        0.025,
        0.007,
        0.009,
      ).rotation.z = -0.21 * i
      for (let n = 0; n < 12; n++) {
        let a = n * 0.107
        oval(
          head,
          hair,
          i * 0.079 * Math.sin(a),
          -0.074 + 0.035 * a,
          0.109 * Math.cos(a) + 0.012,
          0.015,
          0.03,
          0.02,
        )
      }
    }
    for (let k = 0; k < 6; k++)
      cord(
        head,
        hair,
        0.009,
        [i * 0.09, 0.104, -0.034],
        [i * (0.114 - k * 0.012), 0.022, -0.042 - k * 0.012],
        [i * (0.09 - k * 0.012), -0.081, -0.06 - k * 0.011],
        [i * (0.12 - k * 0.014), -0.114 + 0.02 * sin(k), -0.096 - k * 0.01],
      )
  }
  if (cow) {
    form(
      head,
      hide,
      [
        [0.127, 0.144, 0.161],
        [0.142, 0.268, 0.271],
        [0.15, 0.273, 0.274],
        [0.155, 0.145, 0.166],
        [0.234, 0.13, 0.144],
        [0.27, 0.114, 0.127],
        [0.279, 0.085, 0.097],
        [0.253, 0.052, 0.087],
        [0.252, 0.001, 0.001],
      ],
      0,
      56,
      (p, a, v, j) => {
        if (j === 1 || j === 2) p.y += 0.049 * sin(a) ** 4 - 0.024 * cos(a)
        if (j > 3) p.y += 0.013 * sin(a) ** 2
      },
    )
    form(head, leather, [
      [0.154, 0.148, 0.169],
      [0.182, 0.144, 0.163],
    ])
    oval(head, gold, 0.143, 0.17, 0.033, 0.012, 0.015, 0.021)
  } else {
    const hat = group(head, 0, 0.112, 0.009)
    hat.rotation.x = 0.174
    form(
      hat,
      straw,
      [
        [-0.026, 0.002, 0.002],
        [-0.025, 0.331, 0.331],
        [-0.016, 0.336, 0.336],
        [0.037, 0.25, 0.25],
        [0.104, 0.123, 0.123],
        [0.141, 0.041, 0.041],
        [0.147, 0.001, 0.001],
      ],
      0.009,
      80,
    )
    for (let k = 0; k < 56; k++) {
      let a = (k * PI) / 28
      cord(
        hat,
        k % 3 ? rope : hide,
        0.0018,
        [0.02 * sin(a), 0.146, 0.02 * cos(a)],
        [0.143 * sin(a), 0.096, 0.143 * cos(a)],
        [0.335 * sin(a), -0.013, 0.335 * cos(a)],
      )
    }
    form(
      hat,
      hide,
      [
        [-0.027, 0.334, 0.334],
        [-0.018, 0.338, 0.338],
      ],
      0,
      72,
    )
    for (let i of [-1, 1])
      cord(
        head,
        rope,
        0.003,
        [i * 0.146, 0.135, 0.05],
        [i * 0.093, -0.022, 0.066],
        [0, -0.105, 0.108],
      )
    batch(hat)
  }
  batch(head)
  batch(torso)
  jacket(torso, cow, fabric)
  return tail
}
const clothDark = material(0x101724, 0.96, 0, weave)
export function limb(root, mat, kind, cow) {
  const sections = {
    thigh: [
      [-0.59, 0.66],
      [-0.51, 0.85],
      [-0.4, 0.99],
      [-0.34, 0.93],
      [-0.26, 1.04],
      [0.04, 1.12],
      [0.32, 1.12],
      [0.45, 0.99],
      [0.54, 0.65],
      [0.59, 0],
    ],
    calf: [
      [-0.58, 0.72],
      [-0.43, 0.82],
      [-0.33, 0.75],
      [-0.04, 0.91],
      [0.15, 1.06],
      [0.31, 1.08],
      [0.39, 1.01],
      [0.49, 1.04],
      [0.56, 0.74],
    ],
    sleeve: [
      [-0.61, 0.55],
      [-0.51, 0.96],
      [-0.47, 1.14],
      [-0.41, 0.96],
      [-0.32, 1.05],
      [-0.25, 0.94],
      [-0.11, 1],
      [0.19, 1.11],
      [0.36, 1.15],
      [0.5, 1.03],
      [0.62, 0.76],
      [0.69, 0.35],
      [0.71, 0],
    ],
    fore: [
      [-0.55, 0.72],
      [-0.45, 0.87],
      [-0.4, 0.99],
      [-0.34, 0.9],
      [-0.2, 0.99],
      [0.08, 1.18],
      [0.22, 1.22],
      [0.3, 1.12],
      [0.42, 1.18],
      [0.51, 1.02],
      [0.6, 0.71],
    ],
  }[kind]
  let w = (cow ? [0.095, 0.076, 0.081, 0.061] : [0.128, 0.119, 0.106, 0.052])[
    ['thigh', 'calf', 'sleeve', 'fore'].indexOf(kind)
  ]
  const pants = !cow && (kind === 'calf' || kind === 'thigh')
  const o = form(
    root,
    mat,
    sections.map(([y, r]) => [y, w * r, w * r * 1.07]),
    pants ? 0.114 : 0.056,
    40,
    (p, a, v, j) => {
      if (pants && kind === 'calf') {
        p.x *= 1.33 - 0.24 * v
        p.z *= 1.33 - 0.24 * v
      }
      if (j > 0 && j < sections.length - 1) p.y += 0.022 * sin(3 * a + v * 9)
    },
  )
  if (kind === 'thigh') oval(o, mat, 0, -0.433, 0, w * 0.96, 0.152, w * 1.02)
  if (kind === 'sleeve') oval(o, mat, 0, -0.427, 0, w * 0.986, 0.196, w * 1.04)
  if (kind === 'fore')
    tube(o, cow ? hide : lapel, 0, -0.422, 0, w * 0.99, 0.131, w * 1.04)
  if (cow && kind === 'calf')
    tube(o, leather, 0, 0.365, 0, w * 1.135, 0.088, w * 1.23)
  return o
}
export function shoe(root, cow) {
  const foot = group(root)
  form(
    foot,
    cow ? hide : ink,
    [
      [-0.071, 0.073, 0.145, 0.009],
      [-0.053, 0.078, 0.15, 0.009],
      [-0.017, 0.072, 0.144, 0.004],
      [0.003, 0.064, 0.099, -0.031],
      [0.053, 0.058, 0.067, -0.051],
      [0.084, 0.055, 0.059, -0.055],
    ],
    0.019,
  )
  form(foot, cow ? ink : rope, [
    [-0.077, 0.073, 0.147, 0.008],
    [-0.062, 0.079, 0.152, 0.008],
  ])
  batch(foot)
  return foot
}
export function skirt(root, cow, fabric) {
  const rings = Array.from({ length: 13 }, (_, i) => {
    let t = 1 - i / 12
    return [
      -t * (cow ? 0.715 : 0.36),
      0.196 + (cow ? 0.134 : 0.089) * t,
      0.157 + (cow ? 0.136 : 0.13) * t,
    ]
  })
  const o = form(
    root,
    fabric,
    rings,
    cow ? 0.058 : 0.108,
    56,
    null,
    cow ? 0.59 : 0.001,
  )
  o.userData.drape = true
  const pos = o.geometry.attributes.position,
    base = pos.array.slice()
  let drag = 0,
    velocity = 0
  return (dt, hip, race, phase, forward, side, air, dash, bend, t) => {
    const goal =
      ((dash ? 0.44 : 0.24 * race) + (air ? 0.13 : 0)) * (cow ? 1 : 0.29)
    for (let rem = Math.min(dt, 0.1); rem > 0; rem -= 1 / 120) {
      const h = Math.min(rem, 1 / 120)
      velocity += (110 * (goal - drag) - 15 * velocity) * h
      drag += velocity * h
    }
    for (let k = 0; k < pos.count; k++) {
      const j = k * 3,
        u = 1 - Math.floor(k / 57) / 12,
        weight = u * u
      let x = base[j],
        z = base[j + 2],
        a = (k % 57) / 56
      let ripple =
        0.026 * sin(t * 3 + 7 * a + u * 4) +
        race * 0.058 * sin(phase + 5 * a - u * 3)
      pos.setXYZ(
        k,
        x + weight * (ripple - side * drag),
        base[j + 1] * (1 - bend * 0.77) +
          weight * (0.48 * drag + 0.013 * sin(a * 19 + phase) * race),
        z - weight * (drag * forward + ripple * 0.72) + u * bend * 0.23,
      )
    }
    o.position.y = hip + 0.026
    pos.needsUpdate = true
    o.geometry.computeVertexNormals()
  }
}

// A continuous pleated leg bends around the same knee used by the IK solver.
export function hakama(root, fabric, sign) {
  const rows = 16,
    cols = 48
  const cloth = form(
    root,
    fabric,
    Array.from({ length: rows + 1 }, (_, i) => [i / rows, 0.14, 0.14]),
    0,
    cols,
  )
  const pos = cloth.geometry.attributes.position
  cloth.frustumCulled = false
  cloth.userData.drape = true
  const folds = Array.from({ length: cols + 1 }, (_, k) => {
    const a = (k * 2 * Math.PI) / cols
    return [
      sin(a),
      cos(a),
      0.086 * sin(a * 8) + 0.038 * cos(a * 16) + 0.02 * sin(3 * a),
    ]
  })
  return (ankle, knee, hip, phase, race) => {
    for (let j = 0; j <= rows; j++) {
      let u = j / rows,
        blend = 1 - Math.abs(2 * u - 1)
      let row = ankle.clone().lerp(hip, u)
      let mid = ankle.clone().lerp(hip, 0.5)
      row.addScaledVector(knee.clone().sub(mid), blend * (1.33 - 0.38 * blend))
      const width = 0.157 - 0.046 * u + 0.014 * sin(Math.PI * u)
      const rip = 0.011 * sin(phase + sign * 1.7 + u * 5) * race
      for (let k = 0; k <= cols; k++) {
        const [x, z, f] = folds[k],
          r = width * (1 + f) + rip * (1 - u)
        pos.setXYZ(
          j * (cols + 1) + k,
          row.x + r * x + sign * 0.024 * (1 - u),
          row.y + 0.009 * cos((3 * k * 2 * PI) / cols) * u + 0.043 * u,
          row.z + r * z * 1.16 + z * blend * 0.013,
        )
      }
    }
    pos.needsUpdate = true
    cloth.geometry.computeVertexNormals()
  }
}
