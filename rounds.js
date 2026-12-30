import * as T from 'three'
import { scene, group, mesh, halo, V } from './world'
const brass = new T.MeshStandardMaterial({
  color: 0xe8ad49,
  roughness: 0.27,
  metalness: 0.56,
  emissive: 0xc77b17,
})
const glint = new T.MeshStandardMaterial({
  color: 0xffdf90,
  roughness: 0.2,
  metalness: 0.46,
  emissive: 0xc08124,
})
const groove = new T.MeshStandardMaterial({
  color: 0x654223,
  roughness: 0.43,
  metalness: 0.5,
})
const body = new T.LatheGeometry(
  [
    [0, -0.097],
    [0.032, -0.097],
    [0.035, -0.091],
    [0.035, -0.024],
    [0.032, 0.012],
    [0.026, 0.044],
    [0.017, 0.072],
    [0.006, 0.091],
    [0, 0.093],
  ].map((p) => new T.Vector2(...p)),
  24,
)
const band = new T.CylinderGeometry(0.036, 0.036, 0.008, 24)
const smoke = [],
  rounds = []
function makeRound() {
  const o = group(scene)
  mesh(o, body, brass)
  mesh(o, band, groove, 0, -0.078, 0)
  mesh(o, band, glint, 0, -0.092, 0)
  return o
}
export function puff(x, y, z, amount = 1) {
  for (let i = 0; i < amount; i++) {
    let p = smoke.find((a) => a.age >= a.span)
    if (!p) {
      if (smoke.length >= 120) break
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: halo,
          transparent: true,
          depthWrite: false,
        }),
      )
      scene.add(sprite)
      smoke.push((p = { sprite }))
    }
    let m = amount > 1 ? 0.22 : 0.115
    p.sprite.visible = true
    p.sprite.position.set(
      x + Math.random() * m - m * 0.5,
      y + Math.random() * m - m * 0.5,
      z,
    )
    p.sprite.material.color.setHex(i % 2 ? 0xc1bab0 : 0x767879)
    p.velocity = V(
      (Math.random() - 0.5) * 0.42,
      0.21 + Math.random() * 0.43,
      (Math.random() - 0.5) * 0.41,
    )
    p.width = m * (2 + Math.random())
    p.span = 0.23 + Math.random() * 0.21
    p.age = 0
  }
}
export function showRounds(shots, dt, frozen) {
  rounds.forEach((o) => (o.visible = false))
  shots.forEach((b, i) => {
    const o = (rounds[i] ??= makeRound())
    o.visible = true
    o.scale.set(0.39, 0.46, 0.39)
    o.position.set(b.x, b.y, b.z)
    const v = V(b.vx, b.vy, b.vz)
    o.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().normalize())
    if (!frozen)
      for (let k = 0.007; k < 0.062; k += 0.007) {
        const p = smoke.find((a) => a.age >= a.span)
        puff(b.x - v.x * k, b.y - v.y * k, b.z - v.z * k)
        if (p) p.age = k * 2
      }
  })
  for (const p of smoke) {
    p.age += dt
    if (p.age >= p.span) {
      p.sprite.visible = false
      continue
    }
    const t = p.age / p.span
    p.sprite.position.addScaledVector(p.velocity, dt)
    p.sprite.scale.setScalar(p.width * (1 + 2.8 * t))
    p.sprite.material.opacity = 0.57 * (1 - t) ** 2
  }
}
