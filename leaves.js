import * as T from 'three'
import { base } from './terrain'

// Folded maple silhouette. The same vertices are used in the menu and arena.
const rim = [
  [0, 1],
  [0.13, 0.56],
  [0.25, 0.63],
  [0.2, 0.23],
  [0.48, 0.49],
  [0.46, 0.32],
  [0.86, 0.52],
  [0.67, 0.17],
  [0.84, 0.18],
  [0.52, -0.06],
  [0.99, -0.04],
  [0.82, -0.22],
  [0.92, -0.28],
  [0.49, -0.37],
  [0.57, -0.49],
  [0.04, -0.36],
  [0.07, -0.91],
  [0.02, -0.91],
]
const outline = rim.concat(
  rim
    .slice(1)
    .reverse()
    .map(([x, y]) => [-x, y]),
)
const points = outline.map(
  ([x, y]) =>
    new T.Vector3(
      x,
      y + 0.12,
      0.21 * Math.abs(x) + 0.07 * Math.sin(10 * x + 3 * y),
    ),
)
const center = new T.Vector3(0, -0.1, -0.04)
const palette = [0xcd3917, 0xe98523, 0x871407, 0xb54317, 0xe3491a]
export function menuLeaves(backdrop) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none'
  backdrop.append(canvas)
  let w, h, ratio
  function resize() {
    w = innerWidth
    h = innerHeight
    ratio = Math.min(devicePixelRatio, 1.65)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resize()
  addEventListener('resize', resize)
  const rot = new T.Euler(),
    projected = points.map(() => new T.Vector3()),
    anchor = new T.Vector3()
  const leaves = Array.from({ length: w < 600 ? 13 : 26 }, (_, i) => ({
    start: Math.random(),
    x: Math.random() * 1.32,
    speed: 0.052 + Math.random() * 0.062,
    phase: Math.random() * 6.28,
    depth: Math.random(),
    color: palette[i % 5],
  })).sort((a, b) => a.depth - b.depth)
  const menu = document.getElementById('menu')
  let id
  function frame(ms) {
    id = requestAnimationFrame(frame)

    const t = ms * 0.001
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = 0.56
    for (const l of leaves) {
      const f = (l.start + t * l.speed) % 1,
        a = l.phase + t * 1.45
      const scale = 1 / (1 - 0.47 * l.depth - 0.08 * Math.sin(a * 0.45))
      const x = w * (l.x - 0.32 * f) + Math.cos(a) * 24 * scale,
        y = h * (f * 1.22 - 0.11) + Math.sin(a * 1.3) * 11
      if (x < -50 || x > w + 50) continue
      const r = scale * (w < 600 ? 5.5 : 8.5)
      rot.set(Math.sin(a) * 0.88, Math.cos(a * 0.71) * 1.45, a * 0.68, 'ZXY')
      anchor.copy(center).applyEuler(rot)
      ctx.globalAlpha = 0.65 + l.depth * 0.31
      for (let i = 0; i < points.length; i++)
        projected[i].copy(points[i]).applyEuler(rot)
      for (let i = 0; i < points.length; i++) {
        const p = projected[i],
          q = projected[(i + 1) % points.length]
        const light =
          0.73 + 0.28 * (p.z - q.z) + 0.16 * Math.sin(a + 2 * l.phase)
        const c = l.color
        ctx.fillStyle =
          'rgb(' +
          Math.round((c >> 16) * light) +
          ',' +
          Math.round(((c >> 8) & 255) * light) +
          ',' +
          Math.round((c & 255) * light) +
          ')'
        ctx.strokeStyle = ctx.fillStyle
        ctx.lineWidth = 0.56
        ctx.beginPath()
        ctx.moveTo(x + r * anchor.x, y - r * anchor.y)
        ctx.lineTo(x + r * p.x, y - r * p.y)
        ctx.lineTo(x + r * q.x, y - r * q.y)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
    }
  }
  function sync() {
    cancelAnimationFrame(id)
    if (menu.style.display !== 'none' && !document.hidden)
      id = requestAnimationFrame(frame)
  }
  new MutationObserver(sync).observe(menu, {
    attributes: true,
    attributeFilter: ['style'],
  })
  document.addEventListener('visibilitychange', sync)
  sync()
}
export function fallingLeaves(scene, random) {
  const vertices = []
  for (let i = 0; i < points.length; i++)
    vertices.push(
      ...center.toArray(),
      ...points[i].toArray(),
      ...points[(i + 1) % points.length].toArray(),
    )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  const total = window.lowEffects ? 96 : 190
  const batch = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8 }),
    total,
  )
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled = false
  scene.add(batch)
  const pose = new T.Object3D()
  const seeds = Array.from({ length: total }, (_, i) => {
    batch.setColorAt(i, new T.Color(palette[i % palette.length]))
    return {
      x: random() * 38 - 11,
      z: random() * 19 - 14,
      speed: 0.068 + 0.07 * random(),
      phase: 6.28 * random(),
      size: 0.042 + random() * 0.081,
    }
  })
  return (time) => {
    seeds.forEach((l, i) => {
      const f = (l.phase + time * l.speed) % 1,
        a = l.phase + time * 2.41
      const x = l.x - f * 5 + 0.45 * Math.sin(a),
        z = l.z + 0.43 * Math.cos(a * 0.74)
      const ground = x > 8 && Math.abs(z) > 2.65 ? -0.35 : base(x, z)
      const y = ground + (1 - f) * 8 + 0.12 * Math.cos(a * 2) * (1 - f)
      pose.position.set(x, y, z)
      pose.rotation.set(a * 0.65, Math.sin(a * 1.3), a)
      pose.scale.setScalar(
        l.size *
          Math.min(
            1,
            12 * f,
            (1 - f) * 20,
            T.MathUtils.smoothstep(x, -10.5, -8),
          ),
      )
      pose.updateMatrix()
      batch.setMatrixAt(i, pose.matrix)
    })
    batch.instanceMatrix.needsUpdate = true
  }
}
// Phase varies with world position. Pin the base of each branch to its stem.
export function wind(material, clock, ground = false) {
  material.customProgramCacheKey = () =>
    ground ? 'litter-wind' : 'branch-wind'
  material.onBeforeCompile = (s) => {
    s.uniforms.breezeTime = clock
    s.vertexShader =
      'uniform float breezeTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 origin=instanceMatrix[3].xyz;
    float gust=sin(breezeTime*1.64+origin.x*.74+origin.z*.61)+.4*sin(breezeTime*3.31+origin.z*2.);
    ${ground ? 'transformed.y+=max(0.,gust-.76)*3.2*max(0.,position.x);transformed.x+=gust*.17;' : 'transformed.x+=gust*.058*uv.y;transformed.z+=gust*.081*uv.y*uv.y;'}
    #endif`,
      )
  }
}
