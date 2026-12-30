import { fallingLeaves, wind } from './leaves'
import * as T from 'three'
export const V = (...a) => new T.Vector3(...a),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(41, 1, 0.08, 100)
let seed = 76501
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const group = (p, x = 0, y = 0, z = 0) => {
  let o = new T.Group()
  p.add(o)
  o.position.set(x, y, z)
  return o
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 9),
  cyl = new T.CylinderGeometry(1, 1, 1, 14),
  cones = {}
export function mesh(p, geo, m, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  let o = new T.Mesh(geo, m)
  o.scale.set(w, h, d)
  o.position.set(x, y, z)
  p.add(o)
  o.castShadow = o.receiveShadow = true
  return o
}
export const box = (p, m, ...a) => mesh(p, cube, m, ...a),
  oval = (p, m, ...a) => mesh(p, sphere, m, ...a),
  tube = (p, m, x, y, z, r, h, b = r, k = 1) =>
    mesh(
      p,
      k === 1 ? cyl : (cones[k] ??= new T.CylinderGeometry(k, 1, 1, 18)),
      m,
      x,
      y,
      z,
      r,
      h,
      b,
    )
export function material(color, roughness = 0.8, metalness = 0, tex) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...tex })
}
function surface(sx, sy, grain = 1) {
  let n = 256,
    mapData = new Uint8Array(n * n * 4),
    normal = new Uint8Array(n * n * 4),
    a = [],
    grid = Array.from({ length: 65536 }, rand)
  function sample(x, y, s) {
    let u = x / s,
      v = y / s,
      i = u | 0,
      j = v | 0
    const g = (i, j) => grid[(i % (256 / s)) + 256 * (j % (256 / s))]
    return (
      ((1 - u + i) * g(i, j) + (u - i) * g(i + 1, j)) * (1 - v + j) +
      ((1 - u + i) * g(i, j + 1) + (u - i) * g(i + 1, j + 1)) * (v - j)
    )
  }
  for (let i = 0; i < n * n; i++) {
    let x = ((i % 256) * sx) % 256,
      y = (Math.floor(i / 256) * sy) % 256
    let c =
      0.36 * sample(x, y, 32) +
      0.24 * sample(x, y, 16) +
      0.18 * sample(x, y, 8) +
      0.12 * sample(x, y, 4) +
      0.1 * rand()
    a.push(c)
    let f = Math.min(255, Math.max(60, 193 + (c - 0.5) * 270 * grain))
    mapData.set([f, f, f, 255], i * 4)
  }
  for (let i = 0; i < a.length; i++)
    normal.set(
      [
        128 + (a[i] - a[(i + 1) & 65535]) * 190,
        128 + (a[i] - a[(i + 256) & 65535]) * 190,
        235,
        255,
      ],
      i * 4,
    )
  const tex = (d) => {
    let t = new T.DataTexture(d, n, n)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.generateMipmaps = t.needsUpdate = true
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipMapLinearFilter
    return t
  }
  return {
    map: tex(mapData),
    normalMap: tex(normal),
    roughnessMap: tex(mapData),
  }
}
export const grain = surface(3, 3, 0.75),
  weave = surface(15, 2),
  woodGrain = surface(6, 1, 1.15),
  rock = surface(1, 1, 1.3)
export const steel = material(0xe4e8e4, 0.24, 0.68),
  leather = material(0x69381c, 0.58, 0.03, grain),
  ink = material(0x1d1718, 0.84, 0, grain),
  gold = material(0xe6ad59, 0.38, 0.52)
const wood = material(0x674839, 0.93, 0, woodGrain),
  stone = material(0x8b8976, 0.96, 0, rock),
  moss = material(0x53632d, 1, 0, rock),
  lamp = new T.MeshBasicMaterial({ color: 0xffcb70 }),
  red = material(0xcb381c, 0.74, 0, woodGrain),
  roof = material(0x2b3332, 0.7, 0, rock),
  trunk = material(0x4b3932, 0.97, 0, woodGrain)
import { cover } from './terrain'
export { cover }
function radial() {
  let c = document.createElement('canvas')
  c.width = c.height = 128
  let ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'white')
  g.addColorStop(0.35, '#ffffff60')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export const halo = radial()
export function glow(p, x, y, z, col, size, opacity = 0.7) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: col,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  p.add(s)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  return s
}
export function shade(p, w, d) {
  let o = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      color: 0x120b04,
      map: halo,
      depthWrite: false,
      transparent: true,
      opacity: 0.83,
    }),
    0,
    0.013,
    0,
  )
  o.rotation.x = -Math.PI / 2
  o.castShadow = o.receiveShadow = false
  return o
}
let sun, drift, leafUpdate
export function createWorld() {
  scene.background = new T.Color(0xe5d7ae)
  scene.fog = new T.FogExp2(0x81928c, 0.017)
  if (typeof forestBackdrop !== 'undefined' && forestBackdrop) {
    const forest = new T.TextureLoader().load(forestBackdrop)
    forest.colorSpace = T.SRGBColorSpace
    const farTrees = new T.Mesh(
      new T.PlaneGeometry(99, 55),
      new T.MeshBasicMaterial({ map: forest, fog: false, color: 0xbbc6ca }),
    )
    farTrees.position.set(0, 21, -35)
    scene.add(farTrees)
  }
  scene.add(new T.HemisphereLight(0xe3edff, 0x777578, 1.08))
  sun = new T.DirectionalLight(0xffdf9a, 3.9)
  scene.add(sun, sun.target)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    top: 19,
    bottom: -19,
    near: 1,
    far: 56,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(window.lowEffects ? 1024 : 2048)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.018
  sun.position.set(15, 18, 8)
  let fill = new T.DirectionalLight(0xdfeaff, 0.62)
  fill.position.set(3, 6, 5)
  scene.add(fill)
  const stage = group(scene),
    front = group(scene),
    gate = group(scene),
    nearRail = group(scene)
  const path = [0x827f72, 0x777467, 0x65665d, 0x878475].map((c) =>
    material(c, 0.89, 0.015, rock),
  )
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const dark = material(0x32241e, 0.78, 0, woodGrain),
    cedar = material(0x925738, 0.72, 0, woodGrain)
  const bark = material(0x433126, 1, 0, woodGrain)
  const paper = material(0xf3e7c4, 0.94, 0, grain)
  paper.emissive.setHex(0x342616)
  const vermilion = material(0xc22510, 0.5, 0.02, woodGrain)
  const turf = material(0x495529, 0.99, 0, surface(9, 9, 1.8))
  const boulder = new T.DodecahedronGeometry(1, window.mobileDuel ? 0 : 1)
  const mossChip = window.mobileDuel ? new T.OctahedronGeometry(1) : boulder
  function rockAt(x, y, z, r, h = r) {
    const m = mesh(
      stage,
      boulder,
      pick([stone, roof, path[2]]),
      x,
      y,
      z,
      r,
      h,
      r * (0.68 + 0.55 * rand()),
    )
    m.rotation.set(rand() * 0.5, rand() * 6, rand() * 0.4)
    if (y >= -0.5) {
      let cap = mesh(
        stage,
        boulder,
        pick([moss, turf]),
        x,
        y + h * 0.61,
        z,
        r * 0.82,
        h * 0.45,
        r * 0.72,
      )
      cap.rotation.copy(m.rotation)
    }
  }
  function beam(g, m, a, b, width, height = width) {
    const mid = a.clone().lerp(b, 0.5),
      o = box(g, m, ...mid.toArray(), a.distanceTo(b) + 0.016, height, width)
    o.quaternion.setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize())
    return o
  }
  function roofLine(g, x, y, z, w, d) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const h = 1.1 * (1 - i / 4) ** 2,
          k = 1.1 * (1 - (i + 1) / 4) ** 2
        let r = box(
          g,
          roof,
          x,
          y + (h + k) / 2,
          z + (s * d * (i + 0.5)) / 8,
          w + 0.12 * i,
          0.19,
          Math.hypot(d / 8, k - h) + 0.04,
        )
        r.rotation.x = s * Math.atan2(h - k, d / 8)
      }
      box(g, dark, x, y - 0.16, z + s * d * 0.48, w, 0.24, 0.3)
      for (let i = -w / 2; i <= w / 2; i += 0.24)
        tube(g, roof, x + i, y, z + (s * d) / 2, 0.079, 0.22).rotation.x =
          Math.PI / 2
    }
    box(g, roof, x, y + 1.27, z, w + 0.62, 0.28, 0.39)
    for (const s of [-1, 1])
      box(g, gold, x + s * (w / 2 + 0.24), y + 1.31, z, 0.11, 0.36, 0.43)
  }
  function paving(x, z, y, w, d, n, k) {
    for (let j = 0; j < k; j++)
      for (let i = 0; i < n; i++)
        box(
          stage,
          pick(path),
          x + ((i + 0.5) / n - 0.5) * w,
          y - 0.098,
          z + ((j + 0.5) / k - 0.5) * d,
          w / n - 0.013,
          0.196,
          d / k - 0.013,
        )
  }
  box(stage, turf, -21, -0.55, 0, 58, 1, 75)
  box(stage, turf, 17, -0.56, 21.8, 19, 1, 18)
  box(stage, turf, 0, -2.28, 0, 145, 1, 140)
  box(stage, turf, 18, -0.55, -19.5, 21, 1, 21)
  box(stage, turf, 33, -0.55, 0, 13, 1, 30)
  paving(0, 0.25, 0, 16, 12.5, 13, 14)
  for (let j = 0; j < steps; j++) {
    let y = rise * (j + 1),
      z = -6 - (j + 0.5) * tread
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * 1.27
      box(stage, pick(path), x, y - 0.14, z, 1.263, 0.28, tread - 0.003)
      box(stage, path[2], x, y - 0.037, z + tread * 0.5, 1.262, 0.068, 0.027)
      if (k < 2 || k > 3)
        for (let i = 0; i < 14; i++) {
          const r = 0.018 + rand() * 0.064
          mesh(
            stage,
            mossChip,
            moss,
            x + rand() * 1.23 - 0.62,
            y - 0.015,
            z - 0.19 + rand() * 0.067,
            r * 1.65,
            r * 0.42,
            r,
          )
        }
    }
    for (const side of [-1, 1]) {
      box(stage, moss, side * 3.94, y - 0.03, z, 0.32, 0.35, tread)
      for (let i = 0; i < 4; i++)
        rockAt(
          side * (4.6 + rand() * 3),
          y - 1.25,
          z,
          1 + rand(),
          1.1 + rand() * 0.67,
        )
    }
  }
  box(stage, turf, 0, summit / 2 - 0.13, -19.9, 14, summit, 11)
  paving(0, -17.4, summit, 11, 6, 9, 7)
  // Upper sanctuary
  for (const x of [-5, -3, 0, 3, 5])
    box(stage, red, x, summit + 1.94, -21, 0.32, 3.88, 0.32)
  box(stage, dark, 0, summit + 1.93, -21.3, 10, 3.9, 0.35)
  for (let i = -29; i <= 29; i++)
    box(stage, cedar, i * 0.167, summit + 1.8, -21, 0.063, 3.6, 0.065)
  for (let j = 0; j < 3; j++)
    box(stage, red, 0, summit + 3.45 + j * 0.26, -21, 11 + j * 0.44, 0.18, 1.42)
  roofLine(stage, 0, summit + 4.2, -21.6, 13, 5)
  for (let i of [-1, 1]) {
    box(stage, red, i * 1.52, summit + 1.7, -20.7, 0.27, 3.4, 0.27)
    tube(stage, lamp, i * 2.35, summit + 2.47, -20.4, 0.23, 0.74)
    for (let j of [-1, 1])
      tube(stage, ink, i * 2.35, summit + 2.47 + 0.35 * j, -20.4, 0.24, 0.095)
  }
  // Torii and braided shimenawa
  for (const i of [-1, 1]) {
    let x = i * 3.05
    tube(gate, red, x, 2.71, -3.3, 0.33, 5.42, 0.33, 0.84)
    tube(gate, ink, x, 0.51, -3.3, 0.36, 1.02)
    for (const y of [1.02, 4.99, 5.1])
      tube(gate, gold, x, y, -3.3, 0.345, 0.044)
    tube(gate, ink, x, 5.18, -3.3, 0.44, 0.18)
    for (let k = 0; k < 5; k++) {
      const a = 2.6 + k * 0.5
      const tip = (t) => V(t * i, 5.57 + 0.063 * (t - 2.6) ** 2, -3.3)
      beam(gate, red, tip(a), tip(a + 0.5), 0.69, 0.4)
      beam(
        gate,
        roof,
        tip(a).add(V(0, 0.3, 0)),
        tip(a + 0.5).add(V(0, 0.3, 0)),
        0.94,
        0.26,
      )
    }
  }
  box(gate, red, 0, 5.57, -3.3, 5.22, 0.4, 0.69)
  box(gate, roof, 0, 5.87, -3.3, 5.22, 0.26, 0.94)
  box(gate, red, 0, 4.46, -3.3, 8.65, 0.31, 0.38)
  box(gate, gold, 0, 4.98, -3.03, 0.86, 1.23, 0.13)
  box(gate, ink, 0, 4.98, -2.94, 0.72, 1.09, 0.08)
  for (let i = -15; i < 15; i++) {
    const sag = (t) => V(t * 0.2, 3.63 + 0.0028 * t * t, -3.24)
    beam(gate, wood, sag(i), sag(i + 1), 0.1)
    if (i % 5 === 0 && i > -15)
      for (let j = 0; j < 3; j++)
        box(
          gate,
          paper,
          i * 0.2 + 0.053 * (j % 2),
          sag(i).y - 0.11 - j * 0.122,
          -3.21,
          0.123,
          0.17,
          0.025,
        ).rotation.z = 0.51
  }
  for (const c of lamps) {
    const g = group(scene, c.x, c.h - 1.64, c.z)

    if (c.z < -6) box(g, stone, 0, -0.2, 0, 0.95, 0.42, 0.96)
    box(g, stone, 0, 0.105, 0, 0.97, 0.21, 0.97)
    for (let j = 0; j < 4; j++)
      tube(
        g,
        j === 1 ? moss : stone,
        0,
        0.245 + 0.056 * j,
        0,
        0.44 - 0.045 * j,
        0.075,
      )
    tube(g, stone, 0, 0.625, 0, 0.225, 0.48, 0.225, 0.8)
    tube(g, stone, 0, 0.87, 0, 0.27, 0.19, 0.27, 1.66)
    box(g, moss, 0, 0.98, 0, 0.85, 0.12, 0.85)
    tube(g, lamp, 0, 1.21, 0, 0.257, 0.37)
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        box(g, stone, 0.255 * a, 1.21, 0.255 * b, 0.11, 0.4, 0.11)
    for (let j = 0; j < 3; j++)
      box(
        g,
        j === 1 ? moss : stone,
        0,
        1.435 + j * 0.08,
        0,
        0.97 - 0.13 * j,
        0.09,
        0.97 - 0.13 * j,
      )
    const flare = glow(scene, c.x, c.h - 0.43, c.z + 0.3, 0xff9629, 1.32, 0.54)
    const solid = bake(g)
    sightline(solid)
    lampGroups.push({ flare, c })
  }
  const bridgeBoard = material(0x744132, 0.65, 0, woodGrain)
  // Bridge: each end of each plank lies on the analytic arch.
  for (let j = 0; j < 64; j++) {
    let x = 8 + j * 0.25
    const at = (u, y, z) => V(u, arch(u) + y, z)
    const span = (g, m, y, z, w, h) =>
      beam(g, m, at(x, y, z), at(x + 0.25, y, z), w, h)
    span(stage, j % 4 === 0 ? wood : bridgeBoard, -0.087, 0, 5.54, 0.174)
    for (const i of [-1, 1]) {
      const z = i * 2.53,
        g = i < 0 ? stage : nearRail
      span(stage, vermilion, -0.255, z, 0.39, 0.42)
      span(g, red, 0.135, z, 0.26, 0.21)
      span(g, vermilion, 0.53, z, 0.095, 0.1)
      span(g, vermilion, 0.93, z, 0.23, 0.18)
      if (j % 2 === 0) box(g, red, x, arch(x) + 0.54, z, 0.072, 0.86, 0.085)
      if (j % 8 === 0) {
        box(g, vermilion, x, arch(x) + 0.52, z, 0.232, 1.04, 0.232)
        tube(g, ink, x, arch(x) + 1.075, z, 0.143, 0.1)
        tube(g, gold, x, arch(x) + 1.145, z, 0.079, 0.065)
      }
    }
  }
  for (const i of [-1, 1]) {
    box(stage, wood, 24.36, 2, i * 2.6, 0.38, 4, 0.38)
    for (let j = 0; j < 11; j++)
      box(
        stage,
        j % 3 ? wood : dark,
        24.39,
        1.8,
        i * (j + 0.5) * 0.232,
        0.21,
        3.6,
        0.225,
      )
    for (const h of [0.44, 2.97, 3.67])
      box(stage, ink, 24.22, h, i * 1.3, 0.14, 0.19, 2.6)
    for (let j = 0; j < 15; j++)
      rockAt(
        24 + rand() * 4,
        0,
        i * (3.8 + rand() * 5),
        1 + rand(),
        1 + rand() * 2,
      )
  }
  box(stage, roof, 24.35, 4.12, 0, 1.8, 0.39, 7.2)
  box(stage, turf, 26.1, -0.65, 0, 4.2, 1.3, 6.5)
  const bed = material(0x225048, 0.95, 0, surface(8, 8))
  box(stage, bed, 17, -1.68, 1, 19, 0.18, 24)
  for (let i = 0; i < 40; i++)
    rockAt(8 + rand() * 19, -0.44, 12.65 + rand() * 1.3, 0.54 + rand() * 1.04)
  for (let j = 0; j < 170; j++) {
    const x = 8 + rand() * 18,
      z = rand() * 18 - 9
    if (z < -7.7 || (x < 8.7 && Math.abs(z) > 3))
      rockAt(x, -0.36, z, 0.52 + rand() * 1.4)
    else rockAt(x, -1.55, z, 0.23 + rand() * 0.61)
  }
  water = new Reflector(new T.PlaneGeometry(18.6, 22.5), {
    textureWidth: window.lowEffects ? 384 : 768,
    textureHeight: window.lowEffects ? 256 : 512,
    multisample: 0,
    clipBias: 0.0008,
  })
  water.position.set(17.3, -0.35, 1.75)
  water.rotation.x = -Math.PI / 2
  const wm = water.material
  wm.transparent = true
  wm.depthWrite = false
  wm.fragmentShader = wm.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
    'gl_FragColor=vec4(base.rgb*vec3(.73,.93,.96)+vec3(.003,.024,.021),.86);',
  )
  scene.add(water)
  const glimmer = new T.Mesh(
    new T.PlaneGeometry(18, 18),
    new T.ShaderMaterial({
      uniforms: { t: clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float t;varying vec2 v;void main(){vec2 a=v*132.;for(int i=0;i<3;i++)a+=.75*sin(a.yx*1.31+t*.63+float(i));float c=pow(max(0.,1.-abs(sin(a.x)+cos(a.y))),6.);gl_FragColor=vec4(.46,.91,.78,.023*c);}',
    }),
  )
  glimmer.position.set(17.1, -0.374, 0)
  glimmer.rotation.x = -Math.PI / 2
  glimmer.renderOrder = 2
  scene.add(glimmer)
  // Raised engawa, mat borders and shoji tracks
  for (let j = 0; j < 3; j++)
    box(stage, wood, -8.22 - j * 0.44, 0.16 * (j + 1) - 0.1, 0, 0.44, 0.2, 9)
  for (let j = 0; j < 8; j++)
    box(stage, cedar, -9.425 - j * 0.21, 0.38, 0, 0.205, 0.2, 11.5)
  box(stage, dark, -16.5, 0.16, 0, 11, 0.54, 11.58)
  const mats = [0xcab378, 0xc8b881, 0xd0ba80].map((c) =>
    material(c, 0.97, 0, weave),
  )
  const edge = material(0x26332a, 0.89, 0, grain)
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 5; k++)
      for (let i of [-1, 1]) {
        let g = group(stage, -12.1 - 2.2 * j, 0, (k - 2) * 2.2)
        if ((j + k) % 2) g.rotation.y = Math.PI / 2
        box(g, pick(mats), i * 0.55, 0.447, 0, 1.095, 0.066, 2.195)
        for (let sign of [-1, 1])
          box(g, edge, i * 0.55 + sign * 0.52, 0.479, 0, 0.052, 0.006, 2.19)
      }
  function screen(parent, x, z, w, side = false) {
    let g = group(parent, x, 0.48, z)
    if (side) g.rotation.y = Math.PI / 2
    box(g, paper, 0, 2.04, 0, w, 4.08, 0.043)
    for (let i = -3; i <= 3; i++)
      box(
        g,
        wood,
        (i * w) / 6,
        2.04,
        0,
        Math.abs(i) === 3 ? 0.082 : 0.028,
        4.1,
        0.09,
      )
    for (let j = 0; j <= 12; j++) box(g, wood, 0, 0.34 * j, 0, w, 0.034, 0.091)
    box(g, dark, 0, 0.25, 0, w, 0.5, 0.096)
  }
  for (let side of [-1, 1]) {
    let g = side === 1 ? front : stage
    for (let k = 0; k < 5; k++) screen(g, -12.1 - 2.2 * k, 5.6 * side, 2.2)
    for (let x = -22; x <= -11; x += 2.2)
      box(g, wood, x, 2.85, side * 5.59, 0.16, 5.1, 0.21)
    for (let h of [0.45, 4.64, 5.22])
      box(g, dark, -16.5, h, side * 5.6, 11.3, 0.19, 0.22)
    for (let k = 0; k < 36; k++)
      box(g, wood, -11 - k * 0.31, 4.94, side * 5.6, 0.066, 0.48, 0.15)
    screen(g, -11, side * 4.62, 2.1, true)
    for (let x of [-21.97, -11, -9.47])
      box(g, dark, x, 2.67, side * 5.63, 0.26, 5.43, 0.26)
    for (let j = 0; j < 2; j++) {
      const track = group(scene)
      screen(track, -17.6, side * (4.81 - j * 1.38), 1.38, true)
      sliders.push({ obj: bake(track), side, j })
    }
  }
  box(stage, paper, -22.08, 2.95, 0, 0.18, 5.16, 11.3)
  for (let z = -5.5; z <= 5.5; z += 2.2)
    box(stage, wood, -21.96, 2.91, z, 0.2, 5.16, 0.17)
  for (let x of [-21.86, -17.6, -11, -9.47])
    box(stage, dark, x, 4.76, 0, 0.26, 0.32, 11.63)
  box(front, wood, -16, 5.39, 0, 13, 0.23, 11.6)
  // Shadow-only ceiling remains when the near wall is cut away.
  const proxy = box(
    scene,
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    -16.48,
    5.32,
    0,
    11.8,
    0.2,
    11.35,
  )
  proxy.receiveShadow = false
  roofLine(front, -16, 5.67, 0, 14.8, 13.8)
  for (const x of [-19.8, -14.3]) {
    box(stage, dark, x, 4.81, 0, 0.06, 1.23, 0.06)
    box(stage, lamp, x, 4.21, 0, 0.92, 0.34, 0.92)
    for (let h of [4.02, 4.4]) box(stage, wood, x, h, 0, 1, 0.06, 1)
    const l = new T.PointLight(0xffbd73, 9, 6)
    l.position.set(x, 3.85, 0)
    scene.add(l)
  }
  // Cedar grove and layered leaf clusters
  const greens = [0x334921, 0x677c2e, 0x829947, 0x455f27].map((c) =>
    material(c, 0.91),
  )
  const leaf = new T.OctahedronGeometry(1)
  // Alpha-tested branch cards built from tapered sprays of individual leaflets.
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 256
  const ctx = atlas.getContext('2d')
  function branch(x, y, angle, len, depth) {
    const ax = Math.sin(angle),
      ay = -Math.cos(angle)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len * ax, y + len * ay)
    ctx.strokeStyle = '#80836a'
    ctx.lineWidth = depth + 0.8
    ctx.stroke()
    for (let j = 1; j <= 6; j++)
      for (let i of [-1, 1]) {
        const f = j / 7,
          a = angle + i * (0.52 + rand() * 0.55),
          px = x + len * ax * f,
          py = y + len * ay * f
        if (depth > 0) branch(px, py, a, len * (0.64 - 0.28 * f), depth - 1)
        else {
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate(a)
          const lum = 125 + rand() * 130
          ctx.fillStyle = 'rgb(' + lum + ',' + lum + ',' + lum + ')'
          ctx.beginPath()
          ctx.ellipse(
            0,
            -8,
            3.3 + rand() * 2,
            7 + rand() * 6,
            0,
            0,
            Math.PI * 2,
          )
          ctx.fill()
          ctx.restore()
        }
      }
  }
  branch(128, 251, 0, 177, 2)
  const sprayMap = new T.CanvasTexture(atlas)
  const foliage = [0x2e501e, 0x648630, 0x8eaa39, 0x4a661e].map(
    (color) =>
      new T.MeshStandardMaterial({
        map: sprayMap,
        alphaTest: 0.53,
        side: T.DoubleSide,
        color,
        roughness: 0.94,
      }),
  )
  foliage.forEach((m) => wind(m, clock))
  const sprayGeo = new T.PlaneGeometry(1, 1)

  function crown(x, y, z, r) {
    // Reserve the room envelope and staircase clearance for actors.
    if (x < -8 && x > -25 && z > -14)
      r = Math.min(r, Math.max(0.001, (-z - 5.95) / 1.7))
    if (z < -5.8 && y < 6)
      r = Math.min(r, Math.max(0.1, (Math.abs(x) - 3.65) / 1.55))
    const g = group(stage, x, y, z)
    for (let k = 0; k < 30; k++) {
      const a = rand() * 6.28,
        d = Math.sqrt(rand()) * r
      const o = mesh(
        g,
        sprayGeo,
        foliage[k % 4],
        Math.cos(a) * d,
        rand() * r * 0.46 - d * 0.35,
        Math.sin(a) * d,
        r * 0.94,
        r * 0.81,
        1,
      )
      o.rotation.set(rand() * 1.75, a, rand() * 5)
    }
  }
  for (let j = 0; j < 360; j++) {
    let x = rand() * 70 - 35,
      z = rand() * 34 - 32
    if ((z > -8.3 && x > -26 && x < 27) || (Math.abs(x) < 6.6 && z > -23))
      continue
    let g = group(stage, x, -0.36, z)
    g.rotation.z = (rand() - 0.5) * 0.105
    let r = 0.18 + rand() * 0.56
    tube(g, bark, 0, 11, 0, r, 22, r, 0.54)
    tube(g, trunk, 0, 0.91, 0, r * 1.62, 1.82, r * 1.62, 0.57)
    if (j % 2 === 0) crown(x, 5 + rand() * 8, z, 2 + rand() * 3)
    if (z > -15) {
      rockAt(x, 0, z, 0.51 + rand() * 1.3)
      crown(x, 1 + rand() * 1.7, z, 1 + rand() * 1.8)
    }
  }
  const blade = new T.ConeGeometry(0.042, 1, 3)
  for (let j = 0; j < 620; j++) {
    let x = rand() * 46 - 22,
      z = -6.45 - rand() * 13
    if (
      Math.abs(x) < 4.23 ||
      (Math.abs(x) < 6 && z < -14.4) ||
      (x > 8 && z > -8.8)
    )
      continue
    const y = Math.abs(x) < 6.3 ? base(x, z) : 0
    if (j % 5 === 0) crown(x, y + 0.48, z, 1 + rand())
    for (let k = 0; k < 7; k++) {
      const o = mesh(
        stage,
        blade,
        greens[k % 4],
        x + rand() * 0.25,
        y + 0.2,
        z,
        0.9,
        0.49 + rand() * 0.68,
        1,
      )
      o.rotation.set(rand() - 0.5, rand() * 6, rand() * 1.8 - 0.9)
    }
  }
  const leaves = [0xa4551c, 0x735c26, 0xad8234].map((c) => material(c))
  leaves.forEach((m) => wind(m, clock, true))
  for (let j = 0; j < 940; j++) {
    const x = rand() * 16 - 8,
      z = rand() * 26 - 20
    if (!inside(x, z)) continue
    let o = mesh(
      stage,
      leaf,
      pick(leaves),
      x,
      base(x, z) + 0.009,
      z,
      0.032 + rand() * 0.057,
      0.006,
      0.024,
    )
    o.rotation.y = rand() * 6
  }
  // Extend the approach beyond the play space for wide shared-camera shots.
  paving(0, 13.25, 0, 5.2, 14, 4, 14)
  for (let i = 0; i < 126; i++) {
    const x = rand() * 30 - 22,
      z = 7.8 + rand() * 9
    if (Math.abs(x) < 3.1) continue
    rockAt(x, -0.21, z, 0.37 + rand() * 0.61, 0.32 + rand() * 0.37)
    if (i % 2 === 0) crown(x, 0.19, z, 0.5 + rand() * 0.49)
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const x = side * 3.12,
        z = 7.3 + i * 1.49
      box(stage, wood, x, 0.38, z, 0.15, 0.85, 0.15)
      box(stage, roof, x, 0.83, z, 0.19, 0.09, 0.19)
      for (const y of [0.3, 0.68])
        box(stage, wood, x, y, z + 0.745, 0.093, 0.101, 1.49)
    }
  // Foreground cutaway keeps the fighting plane clear on narrow approaches.
  function bake(source) {
    const result = group(scene)
    source.updateMatrixWorld()
    const batches = new Map()
    source.traverse((o) => {
      if (!o.isMesh) return
      const key = o.geometry.uuid + o.material.uuid
      if (!batches.has(key)) batches.set(key, [])
      batches.get(key).push(o)
    })
    for (const list of batches.values()) {
      const o = list[0],
        m = new T.InstancedMesh(o.geometry, o.material, list.length)
      list.forEach((v, i) => m.setMatrixAt(i, v.matrixWorld))
      m.receiveShadow = true
      m.castShadow =
        list.length < 2600 && !(window.mobileDuel && o.geometry === mossChip)
      result.add(m)
    }
    scene.remove(source)
    return result
  }
  bake(stage)
  houseFront = bake(front)
  sightline(bake(gate))
  rail = bake(nearRail)
  let pts = new Float32Array(500 * 3)
  for (let j = 0; j < pts.length; j += 3) {
    pts[j] = rand() * 36 - 18
    pts[j + 1] = rand() * 11
    pts[j + 2] = rand() * 22 - 16
  }
  drift = new T.Points(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(pts, 3),
    ),
    new T.PointsMaterial({
      size: 0.064,
      color: 0xffde85,
      map: halo,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  leafUpdate = fallingLeaves(scene, rand)
  scene.add(drift)
  for (let i = 0; i < 12; i++) {
    let shaft = mesh(
      scene,
      new T.PlaneGeometry(2 + rand() * 3, 24),
      new T.MeshBasicMaterial({
        color: 0xffda8a,
        map: halo,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.19,
        depthWrite: false,
      }),
      rand() * 30 - 15,
      5,
      -6 - rand() * 7,
    )
    shaft.rotation.z = 0.55
    shaft.castShadow = false
  }
}
export function air(t) {
  leafUpdate(t)
  drift.position.set(Math.sin(t * 0.32), Math.cos(t * 0.45), 0)
}
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  lamps,
  base,
  arch,
  rise,
  tread,
  steps,
  summit,
  inside,
} from './terrain'
const sliders = [],
  lampGroups = []
let water,
  houseFront,
  rail,
  nextShadow = 0
const clock = { value: 0 }
export function frameWorld(a, b, t) {
  clock.value = t
  actorA.value.set(a.x, a.y + 0.95, a.z)
  actorB.value.set(b.x, b.y + 0.95, b.z)
  for (const { flare, c } of lampGroups) {
    const obscures = [a, b].some(
      (p) =>
        c.z > p.z + 0.27 &&
        Math.abs(c.x - p.x) < 0.8 &&
        c.z - p.z < 3.65 &&
        p.y < c.h - 0.1,
    )
    flare.material.opacity = obscures ? 0.08 : 0.54
  }
  for (const { obj, side, j } of sliders) {
    const open = [a, b].some(
      (p) => Math.abs(p.x + 17.6) < 2.25 && p.z * side > 1.15,
    )
    obj.position.z +=
      ((open ? side * (j ? 2.04 : 0.94) : 0) - obj.position.z) * 0.3
    obj.visible = side < 0
  }
  const lo = Math.min(a.x, b.x),
    hi = Math.max(a.x, b.x)
  houseFront.visible = lo > -7.8
  rail.visible = !(hi > 7.3 && [a, b].some((p) => p.x > 7 && p.z > 1.2))
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2
  // Reuse the last light-space depth map between mobile shadow updates.
  if (window.mobileDuel) {
    sun.shadow.autoUpdate = false
    const now = performance.now()
    if (now >= nextShadow) {
      sun.shadow.needsUpdate = true
      nextShadow = now + 65
    }
  }
  sun.position.set(15 + x, 18, 8 + z)
  sun.target.position.set(x, 0, z)
  water.visible =
    hi > 4 ||
    Math.abs(a.z - b.z) > 8 ||
    camera.position.z > 9 ||
    (a.z > 3 && b.z > 3)
}

// Only stipple pixels that lie between the camera and a fighter.
// The gate, lanterns, their shadows and their colliders stay in place.
const actorA = { value: V() },
  actorB = { value: V() },
  sceneryMaterials = new Map()
function sightline(group) {
  group.traverse((o) => {
    if (!o.isMesh) return
    const original = o.material
    if (!sceneryMaterials.has(original)) {
      const mat = original.clone()
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { actorA, actorB })
        shader.vertexShader =
          'varying vec3 scenePoint;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n scenePoint=mvPosition.xyz;',
          )
        shader.fragmentShader =
          `uniform vec3 actorA,actorB;
        varying vec3 scenePoint;
        float overlapActor(vec3 center){
          vec3 eye=(viewMatrix*vec4(center,1.)).xyz;
          vec3 delta=scenePoint*(eye.z/min(-.001,scenePoint.z))-eye;
          float r=length(delta.xy/vec2(.78,1.39));
          return (1.-smoothstep(.69,1.14,r))*smoothstep(.03,.52,scenePoint.z-eye.z);
        }
      ` +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
        float fade=max(overlapActor(actorA),overlapActor(actorB));
        fade=max(fade,.92*(1.-smoothstep(.55,2.25,-scenePoint.z)));
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.0058388))));
        if(noise<fade*.85)discard;
      `,
          )
      }
      sceneryMaterials.set(original, mat)
    }
    o.material = sceneryMaterials.get(original)
  })
}
