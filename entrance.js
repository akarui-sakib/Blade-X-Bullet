import { portraits } from './portraits'
import * as T from 'three'
import { rock, woodGrain, halo } from './world'

// The menu has its own lightweight scene. Only draw it while the menu is open.
export function entrance(menu, host) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0, 0)
  host.append(canvas)
  const view = new T.PerspectiveCamera(42, 1, 0.09, 80),
    stage = new T.Scene()
  stage.fog = new T.FogExp2(0xd5e7dc, 0.036)
  let seed = 12349
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const time = { value: 0 }
  const box = new T.BoxGeometry(),
    stone = new T.DodecahedronGeometry(1, 1)
  const pillar = new T.CylinderGeometry(0.89, 1, 1, 18),
    disk = new T.CylinderGeometry(0.54, 1, 1, 12)
  const batches = new Map()
  const model = new T.Object3D()
  const oak = new T.MeshLambertMaterial({ map: woodGrain.map }),
    slab = new T.MeshLambertMaterial({ map: rock.map }),
    lit = new T.MeshBasicMaterial()
  for (const mat of [oak, slab])
    mat.onBeforeCompile = (s) => {
      s.uniforms.gardenTime = time
      s.vertexShader =
        'varying vec3 gardenPos;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
    gardenPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`,
        )
      s.fragmentShader =
        'uniform float gardenTime;varying vec3 gardenPos;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    vec2 pos=gardenPos.xz-gardenPos.y*vec2(.41,-.29);
    vec2 p=pos*.92+.07*sin(gardenTime*.61+pos.yx);
    float sun=.5+.21*sin(p.x*2.9+p.y*2.1)+.14*sin(p.y*5.6+p.x)+.16*cos(p.x*6.3+p.y*3.1)+.08*sin(dot(p,vec2(12.,18.)));
    float sunDapple=smoothstep(.48,.78,sun+.09*texture2D(map,p*.9).r);
    outgoingLight*=vec3(.76,.86,.94)+vec3(.8,.66,.43)*sunDapple;
    vec2 uvStone = gardenPos.xz + vec2(.26,.8)*gardenPos.y;
    float grain=fract(52.982*fract(dot(floor(uvStone*160.),vec2(.06711,.00584))));
    float grain2=fract(52.982*fract(dot(floor(uvStone*42.),vec2(.06711,.00584))));
    outgoingLight*=.67+.37*grain+.29*grain2;
    if(abs(gardenPos.x)>3.54 && gardenPos.y<3.1){
      outgoingLight*=.52+.54*grain2;
    }
    #include <opaque_fragment>`,
        )
    }
  function place(geo, mat, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const key = geo.id + ':' + mat.id
    if (!batches.has(key)) batches.set(key, { geo, mat, list: [] })
    model.position.set(x, y, z)
    model.scale.set(w, h, d)
    model.rotation.set(rx, ry, rz)
    model.updateMatrix()
    batches.get(key).list.push([model.matrix.clone(), new T.Color(color)])
  }
  const block = (c, ...a) => place(box, slab, c, ...a)
  const bar = (c, ...a) => place(box, oak, c, ...a)
  const moss = [0x70833d, 0x4a6128, 0x556832],
    grays = [0x827f72, 0x888979, 0x999b8e, 0x949083]
  const choose = (arr) => arr[Math.floor(rand() * arr.length)]
  function lantern(x, y, z) {
    const rockColor = 0x807f72
    block(rockColor, x, y + 0.115, z, 0.97, 0.23, 0.97)
    place(disk, slab, rockColor, x, y + 0.36, z, 0.48, 0.29, 0.48)
    place(pillar, slab, rockColor, x, y + 0.84, z, 0.21, 0.94, 0.21)
    place(disk, slab, rockColor, x, y + 1.28, z, 0.47, 0.24, 0.47, Math.PI)
    block(0x424637, x, y + 1.44, z, 0.94, 0.12, 0.94)
    place(box, lit, 0xffce74, x, y + 1.76, z, 0.54, 0.56, 0.54)
    for (let i of [-1, 0, 1])
      block(
        0x39342e,
        x + i * 0.287,
        y + 1.75,
        z + 0.286,
        i ? 0.075 : 0.03,
        0.62,
        0.072,
      )
    block(0x453f38, x, y + 1.76, z + 0.31, 0.63, 0.039, 0.03)
    block(rockColor, x, y + 2.06, z, 0.99, 0.1, 0.99)
    place(disk, slab, 0x566238, x, y + 2.21, z, 0.69, 0.27, 0.69)
    place(stone, slab, rockColor, x, y + 2.46, z, 0.16, 0.21, 0.16)
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: 0xff9433,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    glow.position.set(x, y + 1.79, z + 0.4)
    glow.scale.setScalar(1.69)
    stage.add(glow)
  }
  for (let j = 0; j < 30; j++) {
    const z = 5 - j * 0.65,
      y = Math.max(0, j - 7) * 0.123
    for (let i = -3; i <= 3; i++) {
      const width = 1.01
      block(
        choose(grays),
        width * i,
        y - 0.2,
        z,
        width - 0.012,
        0.326,
        0.649,
        0,
        (rand() - 0.5) * 0.009,
      )
      if (j >= 7)
        block(
          0x68675b,
          width * i,
          y - 0.027,
          z + 0.315,
          width - 0.014,
          0.05,
          0.046,
        )
    }
    for (const sign of [-1, 1]) {
      if ([6, 13, 20, 27].includes(j)) lantern(sign * 3.32, y, z)
      for (let k = 0; k < 6; k++) {
        const x = sign * (3.85 + rand() * 4),
          r = 0.42 + rand() * 0.94
        place(
          stone,
          slab,
          0x504e40,
          x,
          y - 0.22,
          z,
          r,
          r * 0.84,
          r * 0.91,
          rand() * 0.22,
          rand() * 5,
        )
        place(
          stone,
          slab,
          choose(moss),
          x,
          y + r * 0.45 - 0.26,
          z,
          r * 0.86,
          r * 0.46,
          r * 0.86,
          0,
          rand() * 5,
        )
      }
    }
    for (let n = 0; n < 18; n++)
      place(
        box,
        lit,
        choose([0x943419, 0xc77532, 0x6d5124]),
        (rand() - 0.5) * 6.9,
        y + 0.009,
        z + (rand() - 0.5) * 0.58,
        0.05 + rand() * 0.12,
        0.009,
        0.042,
        0,
        rand() * 6,
      )
  }
  const z = -8.6,
    y = 1.71
  for (const sign of [-1, 1]) {
    const x = sign * 3.52
    place(
      pillar,
      oak,
      0xb5381e,
      x,
      y + 2.63,
      z,
      0.313,
      5.26,
      0.313,
      0,
      0,
      0.034 * sign,
    )
    place(pillar, slab, 0x2d2b22, x, y + 0.49, z, 0.39, 1.02, 0.39)
    bar(0xb62d10, sign * 4.53, y + 5.39, z, 2.6, 0.4, 0.63, 0, 0, 0.121 * sign)
    bar(
      0x212725,
      sign * 4.53,
      y + 5.72,
      z,
      2.67,
      0.26,
      0.86,
      0,
      0,
      0.121 * sign,
    )
  }
  bar(0xac2d11, 0, y + 4.32, z, 9.36, 0.32, 0.32)
  bar(0xb62d10, 0, y + 5.23, z, 6.75, 0.41, 0.63)
  bar(0x212725, 0, y + 5.56, z, 6.73, 0.26, 0.86)
  bar(0x37352b, 0, y + 4.83, z + 0.13, 0.86, 1.15, 0.32)
  for (const { geo, mat, list } of batches.values()) {
    let m = new T.InstancedMesh(geo, mat, list.length)
    list.forEach(([transform, color], i) => {
      m.setMatrixAt(i, transform)
      m.setColorAt(i, color)
    })
    stage.add(m)
  }
  const light = new T.DirectionalLight(0xffedba, 2.4)
  light.position.set(8, 12, -3)
  stage.add(light, new T.HemisphereLight(0xeaf7ff, 0x847762, 1.7))
  const mist = []
  for (let i = 0; i < 8; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.21,
        color: 0xfff7ca,
      }),
    )
    m.position.set(rand() * 30 - 15, 3 + rand() * 3, -12 - rand() * 5)
    m.scale.set(19, 6, 1)
    stage.add(m)
    mist.push(m)
  }
  let id,
    x = 0,
    yaw = 0,
    last = 0
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const cast = portraits(renderer, sync)
  function resize() {
    cast.resize()
    view.aspect = innerWidth / innerHeight
    view.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        2,
        devicePixelRatio,
        Math.sqrt(2400000 / (innerWidth * innerHeight)),
      ),
    )
    renderer.setSize(innerWidth, innerHeight, false)
  }
  function paint(ms) {
    if (!reduced.matches) id = requestAnimationFrame(paint)
    const dt = Math.min(0.1, (ms - last) * 0.001)
    last = ms
    time.value += reduced.matches ? 0 : dt
    const t = time.value
    x += (yaw - x) * (1 - Math.exp(-3.8 * dt))
    const cx = Math.sin(t * 0.29) * 0.25 + x * 0.54
    view.position.set(
      cx,
      2.52 + Math.sin(t * 0.46) * 0.045,
      8.25 + Math.cos(t * 0.32) * 0.23,
    )
    view.lookAt(cx * 0.12, 2.52, -6)
    if (!reduced.matches)
      mist.forEach(
        (m, i) => (m.position.x += Math.cos(i + t * 0.22) * dt * 0.33),
      )
    renderer.render(stage, view)
    cast.render(t)
  }
  function sync() {
    cancelAnimationFrame(id)
    if (!document.hidden && menu.style.display !== 'none')
      id = requestAnimationFrame(paint)
  }
  menu.addEventListener('pointermove', (e) => {
    if (!reduced.matches && e.pointerType === 'mouse')
      yaw = e.clientX / innerWidth - 0.5
  })
  menu.addEventListener('pointerleave', () => (yaw = 0))
  new MutationObserver(sync).observe(menu, {
    attributes: true,
    attributeFilter: ['style'],
  })
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener?.('change', sync)
  addEventListener('resize', () => {
    resize()
    sync()
  })
  resize()
  sync()
}
