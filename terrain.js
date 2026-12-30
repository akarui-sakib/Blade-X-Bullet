// World metres. North is -Z. Renderers, AI and physics share these dimensions.
export const rise = 0.19,
  tread = 0.42,
  steps = 20,
  summit = steps * rise
export const arch = (x) => 1.52 * (1 - ((x - 16) / 8) ** 2)
export const stair = (z) =>
  Math.min(steps, Math.max(0, Math.ceil((-z - 6) / tread)))
export const base = (x, z) =>
  x > 8
    ? arch(Math.min(24, x))
    : x < -8
      ? Math.min(3, Math.ceil((-8 - x) / 0.44)) * 0.16
      : stair(z) * rise
export function inside(x, z) {
  const a = Math.abs(z)
  if (x > 8) return x <= 24 && a <= 2.63
  if (x < -8)
    return (
      x >= -21.7 &&
      a <= 5.42 &&
      (x < -9.32 || a <= 4.4) &&
      (Math.abs(x + 11) > 0.34 || a <= 3.32)
    )
  return (
    z >= -19.95 &&
    z <= 6.3 &&
    (z >= -6 || Math.abs(x) <= (z < -14.4 ? 5.35 : 3.68))
  )
}
export const lamps = []
for (const sign of [-1, 1])
  for (const [x, z] of [
    [5.95, 3.95],
    [5.95, -3.95],
    [3.25, -7.05],
    [3.25, -10.41],
    [3.25, -13.77],
    [4.45, -17.65],
  ])
    lamps.push({
      x: x * sign,
      z,
      w: 0.89,
      d: 0.89,
      h: base(x * sign, z) + 1.64,
      lamp: true,
    })
export const cover = [
  ...lamps,
  ...[-1, 1].map((i) => ({
    x: i * 3.05,
    z: -3.3,
    w: 0.62,
    d: 0.62,
    h: 5.75,
    pillar: true,
  })),
]
export const overlaps = (x, z, c, r = 0) =>
  Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r
export function floorAt(x, z, cap = Infinity, pad = 0) {
  let h = base(x, z)
  if (
    x > 8 &&
    Math.abs(z) > 2.36 - pad &&
    Math.abs(z) < 2.69 + pad &&
    h + 1.02 <= cap
  )
    h += 1.02
  for (const c of cover)
    if (c.h <= cap && overlaps(x, z, c, pad)) h = Math.max(h, c.h)
  return h
}
export function surfaceName(x, z) {
  return x < -11 ? 'tatami' : x < -8 || x > 8 ? 'wood' : 'stone'
}
export function blocked(x, z, y) {
  if (x > 24 || x < -22 || z < -20.35 || z > 8) return true
  if (x > 8 && Math.abs(z) > 2.7) return y < -0.32
  if (x < -10.88 && Math.abs(z) > 5.55) return true
  if (Math.abs(x + 11) < 0.14 && Math.abs(z) > 3.5) return true
  return y < floorAt(x, z)
}
export function travel(p, dx, dz) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1))
  for (let j = 0; j < count; j++) {
    for (const k of ['x', 'z']) {
      const v = (k === 'x' ? dx : dz) / count
      if (!v) continue
      const x = p.x + (k === 'x' ? v : 0),
        z = p.z + (k === 'z' ? v : 0)
      if (
        !inside(x, z) ||
        cover.some((c) => p.y < c.h - 0.015 && overlaps(x, z, c, 0.21))
      )
        continue
      const h = floorAt(x, z, p.y + 0.05, 0.19)
      if (x > 8 && Math.abs(z) > 2.17 && p.y < base(x, z) + 0.97) continue
      if (h - p.y > 0.23) continue
      p[k] += v
      if (!p.air && Math.abs(h - p.y) < 0.24) p.y = h
      else if (p.y < h) p.y = h
    }
  }
}
// Regular convex navigation cells with shared-edge portals. Cache for the static map.
let cells
const open = (x, z) =>
  inside(x, z) &&
  !(x > 8 && Math.abs(z) > 2.08) &&
  !cover.some((c) => overlaps(x, z, c, 0.32))
const index = (x, z) => Math.round(x * 2) + 128 * Math.round(z * 2)
function mesh() {
  const grid = new Map()
  for (let i = -43; i <= 48; i++)
    for (let j = -39; j <= 12; j++) {
      let x = i / 2,
        z = j / 2
      if (open(x, z)) grid.set(index(x, z), { x, z, links: [] })
    }
  for (const [id, c] of grid)
    for (const d of [1, -1, 128, -128]) {
      const n = grid.get(id + d)
      if (n && open((n.x + c.x) / 2, (n.z + c.z) / 2)) c.links.push(n)
    }
  return grid
}
function nearest(p) {
  let best = cells.get(index(p.x, p.z))
  if (best) return best
  let min = Infinity
  for (const c of cells.values()) {
    const d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2
    if (d < min) {
      min = d
      best = c
    }
  }
  return best
}
export function direct(p, q) {
  let n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) * 6)
  for (let i = 1; i <= n; i++)
    if (!open(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n))
      return false
  return true
}
export function navigate(p, q) {
  if (direct(p, q)) return q
  cells ??= mesh()
  const start = nearest(p),
    end = nearest(q),
    queue = [end],
    next = new Map([[end, null]])
  for (let j = 0; j < queue.length && !next.has(start); j++)
    for (const c of queue[j].links)
      if (!next.has(c)) {
        next.set(c, queue[j])
        queue.push(c)
      }
  let dest = start
  for (let n = next.get(start); n; n = next.get(n)) {
    if (!direct(p, n) && dest !== start) break
    dest = n
  }
  return dest
}
