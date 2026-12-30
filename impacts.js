import { floorAt, inside } from './terrain'
import * as T from 'three'
import { scene, V } from './world'

// Instancing keeps an entire volley to two draws: wet drops and settled spatters.
const wet = new T.InstancedMesh(
  new T.SphereGeometry(1, 8, 6),
  new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.02 }),
  640,
)
const dry = new T.InstancedMesh(
  new T.CircleGeometry(1, 12),
  new T.MeshStandardMaterial({
    roughness: 0.59,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }),
  4096,
)
for (const batch of [wet, dry]) {
  batch.count = 0
  batch.frustumCulled = false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(batch)
}
const pose = new T.Object3D(),
  axis = V(0, 1, 0)
let settled = 0,
  drops = [],
  marks = []
const red = [0x6e0307, 0x9b0710, 0x490307, 0x810005, 0xb00c12].map(
  (c) => new T.Color(c),
)
const rand = Math.random
export function clearImpacts() {
  drops = []
  marks = []
  settled = 0
  wet.count = dry.count = 0
}
export function impact(x, y, z, yaw, kind, power) {
  const blade = kind !== 'shot',
    down = kind === 'cleave',
    count = blade ? (power === 67 ? 90 : 62) : power === 6 ? 15 : 29
  const forward = V(Math.sin(yaw), 0, Math.cos(yaw)),
    side = V(Math.cos(yaw), 0, -Math.sin(yaw))
  // A short sheet of liquid follows the blade, then breaks into smaller drops.
  for (let i = 0; i < count; i++) {
    const t = i / count,
      fine = i % 3 === 0,
      jet = i % 5 !== 0
    const spread = rand() - 0.5
    const across = blade
      ? down
        ? spread * 2.3
        : -(1.5 + rand() * 2.9)
      : spread * 2.2
    const out = blade
      ? jet
        ? -0.4 - rand() * 1.45
        : rand() * 1.7
      : jet
        ? -1 - rand() * 2.1
        : 1.8 + rand() * 2.1
    const v = forward.clone().multiplyScalar(out).addScaledVector(side, across)
    v.y = down
      ? -1.5 - rand() * 3.3
      : blade
        ? spread * 2.7 + 0.65 - t * 1.4
        : rand() * 2.3 - 0.62
    if (fine) v.multiplyScalar(1.24)
    if (t > 0.83) v.multiplyScalar(0.28)
    const p = V(x, y, z).addScaledVector(
      side,
      blade && !down ? (0.45 - t) * 0.24 : spread * 0.04,
    )
    p.y += blade ? (0.5 - t) * (down ? 0.36 : 0.14) : spread * 0.05
    const size = (fine ? 0.0035 : 0.007) + rand() * (fine ? 0.0045 : 0.009)
    drops.push({
      p,
      v,
      size,
      age: -t * t * (blade ? 0.103 : 0.067),
      color: red[i % red.length],
    })
  }
  if (drops.length > 640) drops.splice(0, drops.length - 640)
}
function mark(d, h) {
  const { p, v, size, color } = d
  const r = size * (1.15 + rand() * 2.3),
    a = Math.atan2(v.x, v.z)
  const m = {
    x: p.x,
    y: h + 0.008,
    z: p.z,
    r,
    a,
    color,
    ratio: 1 + Math.min(1.65, Math.hypot(v.x, v.z) * 0.35),
    age: 0,
  }
  marks.push(m)
  if (r > 0.029)
    for (let k = 0; k < 3; k++) {
      const u = rand() * 6.28,
        dist = r * (0.7 + rand() * 1.55)
      const x = m.x + Math.cos(u) * dist,
        z = m.z + Math.sin(u) * dist
      if (!inside(x, z)) continue
      marks.push({
        ...m,
        x,
        z,
        y: floorAt(x, z, m.y + 0.22) + 0.008,
        r: r * (0.11 + rand() * 0.32),
        ratio: 1.18,
      })
    }
}
export function updateImpacts(dt) {
  let n = 0
  drops = drops.filter((d) => {
    d.age += dt
    if (d.age < 0) return true
    const { p, v, size, color } = d
    for (
      let remaining = Math.min(dt, d.age);
      remaining > 0;
      remaining -= 1 / 100
    ) {
      let step = Math.min(remaining, 0.01),
        previous = p.y
      v.y -= 9.81 * step
      v.multiplyScalar(Math.exp(-step * (size < 0.008 ? 2.3 : 0.93)))
      p.addScaledVector(v, step)
      const h = floorAt(p.x, p.z, previous + 0.035)
      if (!inside(p.x, p.z) && p.y <= h) return false
      if (p.y <= h) {
        mark(d, h)
        return false
      }
    }
    pose.position.copy(p)
    pose.quaternion.setFromUnitVectors(axis, v.clone().normalize())
    const stretch = Math.min(
      0.115,
      size + v.length() * (0.002 + 0.021 * Math.exp(-d.age * 16)),
    )
    pose.scale.set(size, stretch, size)
    pose.updateMatrix()
    wet.setMatrixAt(n, pose.matrix)
    wet.setColorAt(n++, color)
    return d.age < 1.4
  })
  wet.count = n
  upload(wet, 0, n)
  if (marks.length > 4096) {
    marks.splice(0, marks.length - 4096)
    settled = 0
  }
  // Marks grow in insertion order. Leave finished instances resident on the GPU.
  const start = settled
  for (n = start; n < marks.length; n++) {
    const m = marks[n]
    if (m.age + dt >= 1 / 13) settled = n + 1
    m.age += dt

    const r = m.r * (0.68 + 0.32 * Math.min(m.age * 13, 1))
    pose.rotation.set(-Math.PI / 2, m.a, 0, 'YXZ')
    if (m.x > 8)
      pose.quaternion.premultiply(
        new T.Quaternion().setFromAxisAngle(
          V(0, 0, 1),
          Math.atan(-0.0475 * (m.x - 16)),
        ),
      )
    pose.position.set(m.x, m.y, m.z)
    pose.scale.set(r, r * m.ratio, 1)
    pose.updateMatrix()
    dry.setMatrixAt(n, pose.matrix)
    dry.setColorAt(n, m.color)
  }
  dry.count = n
  upload(dry, start, n)
}
function upload(batch, start, end) {
  if (start === end) return
  for (const attr of [batch.instanceMatrix, batch.instanceColor]) {
    // Keep pending ranges if a frame wasn't rendered.
    attr.addUpdateRange(start * attr.itemSize, (end - start) * attr.itemSize)
    attr.needsUpdate = true
  }
}
