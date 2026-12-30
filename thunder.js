import * as T from 'three'
import { scene, camera, V, halo } from './world'

// A single dynamic ribbon batch for all bolt cores, branches and sparks.
const geometry = new T.BufferGeometry()
const coords = new T.BufferAttribute(new Float32Array(36000), 3).setUsage(
  T.DynamicDrawUsage,
)
const data = new T.BufferAttribute(new Float32Array(24000), 2).setUsage(
  T.DynamicDrawUsage,
)
geometry.setAttribute('position', coords)
geometry.setAttribute('uv', data)
const material = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 energy;
 void main(){energy=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 energy;
 void main(){
 float r=abs(energy.x);
 float core=1.-smoothstep(.052,.08+fwidth(energy.x)*.45,r);
 vec3 color=vec3(4.,3.55,1.85)*core+vec3(2.7,1.24,.018)*exp(-8.*r)+vec3(.48,.135,.002)*pow(1.-r,2.);
 gl_FragColor=vec4(color,energy.y);
 }`,
})
material.forceSinglePass = true
const ribbons = new T.Mesh(geometry, material)
ribbons.frustumCulled = false
ribbons.renderOrder = 9
const glow = new T.Sprite(
  new T.SpriteMaterial({
    map: halo,
    color: 0xffa000,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }),
)
const lamp = new T.PointLight(0xffae22, 0, 5)
const fx = new T.Group()
fx.add(ribbons, glow)
scene.add(fx, lamp)
fx.visible = false
let count = 0,
  age = 1,
  origin,
  head,
  impact,
  hitAge = 1,
  phase = 0
const axis = V(),
  across = V(),
  temp = V()
function strip(a, b, w, v, strength) {
  if (count + 6 > coords.count) return
  axis.subVectors(b, a)
  across.crossVectors(axis, temp.subVectors(camera.position, a)).normalize()
  function vertex(p, width, s) {
    coords.setXYZ(
      count,
      p.x + across.x * width * s,
      p.y + across.y * width * s,
      p.z + across.z * width * s,
    )
    data.setXY(count++, s, strength)
  }
  vertex(a, w, 1)
  vertex(a, w, -1)
  vertex(b, v, 1)
  vertex(b, v, 1)
  vertex(a, w, -1)
  vertex(b, v, -1)
}
function bolt(a, b, n, width, noise, power, branch = false) {
  let prev = a
  for (let j = 1; j <= n; j++) {
    const f = j / n
    const next = a.clone().lerp(b, f)
    if (j < n)
      next.addScaledVector(
        V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5),
        noise,
      )
    strip(prev, next, width * (1 - 0.52 * f), width * (1 - 0.55 * f), power)
    if (branch && j < n && Math.random() < 0.22)
      bolt(
        next,
        next
          .clone()
          .addScaledVector(
            V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5),
            1.3,
          ),
        5,
        width * 0.46,
        0.18,
        power * 0.8,
      )
    prev = next
  }
}
export function resetThunder() {
  lamp.intensity = 0
  fx.visible = false
  age = hitAge = 1
  head = origin = impact = null
}
export function ignite(x, y, z) {
  head = origin = V(x, y, z)
  age = 0
  hitAge = 1
}
export function trace(x, y, z) {
  if (origin) head = V(x, y, z)
}
export function contact(x, y, z) {
  impact = V(x, y, z)
  hitAge = 0
}
export function storm(p, dt) {
  const charge = p.charge / 0.55
  fx.visible = charge > 0 || age < 0.5 || hitAge < 0.27
  if (!fx.visible) {
    lamp.intensity = 0
    return
  }
  phase += dt
  count = 0
  const power = Math.max(0, Math.min(1, (0.5 - age) / 0.29)),
    flash = Math.max(0, 1 - hitAge / 0.27)
  const center = charge ? V(p.x, p.y + 0.79, p.z) : head
  if (!center) {
    resetThunder()
    return
  }
  const low = window.lowEffects
  if (charge) {
    for (let j = 0; j < (low ? 3 : 6); j++) {
      let a = phase * 6 + j * 2.4
      let end = center
        .clone()
        .add(
          V(Math.sin(a) * 0.76, Math.sin(a * 1.4) * 0.62, Math.cos(a) * 0.72),
        )
      bolt(center, end, 8, 0.092, 0.22, charge)
    }
  } else if (power) {
    const len = origin.distanceTo(head)
    const n = Math.max(6, Math.ceil(len * 4))
    strip(origin, head, 0.095, 0.42, power)
    for (let i = 0; i < (low ? 3 : 6); i++) {
      let angle = i * 2.4 + phase * 16
      let mid = head
        .clone()
        .lerp(origin, 0.44)
        .add(
          V(
            Math.cos(angle) * 0.52,
            Math.sin(angle) * 0.85,
            Math.cos(angle) * 0.69,
          ),
        )
      bolt(origin, mid, n, 0.103, 0.31, power, !low)
      bolt(mid, head, n, 0.146, 0.31, power, i < 3)
    }
  }
  if (!charge) {
    const source = flash ? impact : head
    const energy = Math.max(flash, power * 0.75)
    for (let j = 0; j < (low ? 14 : 30); j++) {
      const a = j * 2.4 + phase * 1.8
      const ray = V(Math.cos(a), Math.sin(a), Math.sin(a * 3.7)).multiplyScalar(
        (0.54 + Math.random() * 0.91) * energy,
      )
      const end = source.clone().add(ray)
      if (j % 4 === 0) bolt(source, end, 6, 0.113, 0.27, energy)
      else
        strip(
          source.clone().addScaledVector(ray, 0.14),
          end,
          0.16,
          0.002,
          energy,
        )
    }
  }
  coords.needsUpdate = data.needsUpdate = true
  geometry.setDrawRange(0, count)
  const gain = charge * 0.44 + power * 0.87 + flash * 0.9
  lamp.position.copy(center)
  lamp.position.y += 0.37
  lamp.intensity = gain * 11
  glow.position.copy(flash ? impact : center)
  glow.scale.setScalar(1.5 + gain * 1.6)
  glow.material.opacity = gain * 0.84
  age += dt
  hitAge += dt
}
