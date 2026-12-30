import * as T from 'three'
// One combined strip mesh per head. The roots stay fixed to the skull.
export function groom(head, cow) {
  const sin = Math.sin,
    locks = []
  let seed = 91
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const crown = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshStandardMaterial({ color: 0x1d1412, roughness: 0.86 }),
  )
  crown.scale.set(0.125, 0.096, 0.128)
  crown.position.set(0, 0.099, -0.016)
  head.add(crown)
  const N = window.lowEffects ? 60 : 132,
    steps = window.lowEffects ? 6 : 10
  const geo = new T.BufferGeometry(),
    arr = new T.BufferAttribute(
      new Float32Array(N * (steps + 1) * 6),
      3,
    ).setUsage(T.DynamicDrawUsage)
  const rgb = [],
    tri = []
  for (let j = 0; j < N; j++) {
    const a = 2 * (rand() - 0.5),
      q = rand(),
      side = j % 2 ? 1 : -1,
      face = j < Math.floor(N * 0.215)
    const col = new T.Color(
      [0x160e0b, 0x2c1912, 0x100d0a, 0x241916, 0x3b261c][j % 5],
    )
    const base = j * 2 * (steps + 1)
    locks.push({ a, q, side, face, base, j })
    for (let k = 0; k <= steps; k++) {
      rgb.push(...col.toArray(), ...col.toArray())
      const b = base + k * 2
      if (k < steps) tri.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
    }
  }
  geo.setIndex(tri)
  geo.setAttribute('position', arr)
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    side: T.DoubleSide,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  head.add(mesh)
  return {
    dispose() {
      geo.dispose()
      mat.dispose()
      crown.geometry.dispose()
      crown.material.dispose()
    },
    update(t, speed, lag) {
      for (let { a, q, side, face, base, j } of locks) {
        for (let k = 0; k <= steps; k++) {
          let f = k / steps,
            f2 = f * f
          let wave =
            sin(t * 7 + j * 0.07 - 3 * f) + 0.52 * sin(t * 4 - f * 5 + j * 0.1)
          let x = face
            ? side * (0.089 + 0.024 * q + 0.015 * sin(3 * f))
            : cow
              ? Math.sin(a * 1.64) * (0.11 + f * 0.032)
              : a * (0.043 + 0.027 * f)
          let y = face
            ? 0.105 - f * (0.135 + 0.083 * q)
            : cow
              ? 0.055 - f * (0.165 + q * 0.084)
              : -0.002 - f * (0.06 + q * 0.102)
          let z = face
            ? 0.097 + 0.019 * q - 0.051 * f
            : cow
              ? -0.1 * Math.cos(a * 1.64) - 0.037 - 0.085 * f
              : -0.093 - 0.158 * f - 0.065 * q * f
          let w = (face ? 0.004 : 0.009) * (1 - f * 0.98)
          x += f2 * (0.013 * wave + lag * 0.069)
          y += f2 * (0.012 * wave + (0.31 + speed) * (face ? 0.012 : 0.089))
          z -= f2 * (0.016 * wave + speed * (face ? 0.043 : 0.102))
          arr.setXYZ(base + k * 2, x - w, y, z - w * side * 0.64)
          arr.setXYZ(base + k * 2 + 1, x + w, y, z + w * side * 0.64)
        }
      }
      arr.needsUpdate = true
      geo.computeVertexNormals()
    },
  }
}
