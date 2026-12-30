const test = require('node:test'),
  assert = require('node:assert/strict')
const source = require('esbuild').buildSync({
  stdin: {
    contents: "export * from './engine';export * from './terrain'",
    resolveDir: __dirname,
  },
  write: false,
  platform: 'node',
  format: 'cjs',
  bundle: true,
}).outputFiles[0].text
const mod = { exports: {} }
new Function('module', 'exports', 'require', source)(mod, mod.exports, require)
const { duel, base, inside, travel, navigate, tick, lamps, summit } =
  mod.exports
function init(x, z) {
  const state = duel(0),
    [p, q] = state.players,
    events = []
  state.clock = 1
  Object.assign(p, { x, z, y: base(x, z) })
  q.x = -6
  q.z = 2
  const run = (n, u, v = {}) => {
    for (let i = 0; i < n; i++)
      tick(state, 0.01, [u, v], (...e) => events.push(e))
  }
  return { p, q, run, events, state }
}
test('Sprint up and down all twenty treads without airborne gaps', () => {
  const { p, run, events } = init(0, -5)
  for (let z of [-1, 1]) {
    const levels = new Set()
    for (let j = 0; j < 188; j++) {
      run(1, { z, sprint: true })
      levels.add(p.y)
      assert.equal(p.y, base(p.x, p.z))
      assert.ok(!p.air)
    }
    assert.equal(levels.size, 21)
  }
  assert.ok(events.some((e) => e[0] === 'OnFootstep' && e[6] === 'stone'))
})
test('Jump onto a stone lantern cap', () => {
  const { p, run } = init(5.95, 2.39)
  run(44, { z: 1, jump: true })
  run(55, {})
  assert.equal(p.y, 1.64)
})
test('Cross bridge, mount and dismount railing, dash into locked gate', () => {
  const { p, run, events } = init(7, 0)
  run(161, { x: 1, sprint: true })
  assert.ok(p.y > 1.5)
  run(64, { jump: true, z: 1 })
  run(43, {})
  assert.ok(Math.abs(p.y - base(p.x, p.z) - 1.02) < 0.01)
  run(64, { z: -1 })
  run(60, {})
  assert.equal(p.y, base(p.x, p.z))
  run(183, { x: 1, sprint: true })
  run(41, { x: 1, dash: true })
  assert.ok(p.x <= 24 && p.x > 23.93)
  assert.ok(events.some((e) => e[6] === 'wood'))
})
test('Engawa, tatami and passable screens', () => {
  const { p, run, events } = init(-7, 0)
  run(170, { x: -1, sprint: true })
  run(100, { z: 1 })
  run(80, { x: -1 })
  assert.ok(p.x < -18)
  assert.equal(p.y, 0.48)
  assert.ok(events.some((e) => e[6] === 'tatami'))
})
test('Navigation connects the landing, gate and house around obstacles', () => {
  for (const [x, z, X, Z] of [
    [-20, 4, 23, 1],
    [22, 1, -19, -4],
    [3, -18, -19, 3],
    [-15, -4, 1, -18],
    [22, 0, 1, -18],
    [0, -19, 22, -1],
  ]) {
    const { p } = init(x, z)
    for (let i = 0; i < 240; i++) {
      let dst = navigate(p, { x: X, z: Z }),
        dx = dst.x - p.x,
        dz = dst.z - p.z
      const k = Math.min(1, 0.34 / Math.hypot(dx, dz))
      if (!Number.isFinite(k)) break
      travel(p, dx * k, dz * k)
      assert.ok(inside(p.x, p.z))
      if (Math.hypot(p.x - X, p.z - Z) < 0.45) break
    }
    assert.ok(
      Math.hypot(p.x - X, p.z - Z) < 0.45,
      JSON.stringify({ x, z, X, Z, x1: p.x, z1: p.z }),
    )
  }
})
test('Samurai AI chases across zones and reaches striking range', () => {
  const random = Math.random
  try {
    Math.random = () => 0.6
    for (const [x, z, X, Z] of [
      [0, -18, 22, 0],
      [22, 1, -19, -4],
      [-19, -4, 0, -18],
    ]) {
      const { p, q, state } = init(x, z)
      Object.assign(q, { x: X, z: Z, y: base(X, Z) })
      for (let i = 0; i < 1650 && q.hp === 100; i++)
        tick(state, 0.01, [null, {}], () => {})
      assert.ok(q.hp < 100, JSON.stringify({ x, z, X, Z, x1: p.x, z1: p.z }))
    }
  } finally {
    Math.random = random
  }
})
test('Revolvers and blades register on stairs, planks and tatami', () => {
  for (const [x, z, dx, dz] of [
    [0, -9, 0, -1.45],
    [13, 0, 1.5, 0],
    [-16, 0, 1.5, 0],
  ]) {
    const { p, q, run, events } = init(x, z)
    Object.assign(q, { x: x + dx, z: z + dz, y: base(x + dx, z + dz) })
    run(1, { attack: true })
    run(90, {})
    assert.ok(
      events.some((e) => e[0] === 'OnBladeHit'),
      'blade at ' + x,
    )
    run(1, {}, { attack: true })
    run(65, {})
    assert.ok(
      events.some((e) => e[0] === 'OnBulletHit'),
      'shot at ' + x,
    )
  }
})

test('Sharp uses phone density in both orientations without exceeding the budget', async () => {
  const { duelScale } = await import('./resolution.mjs')
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [932, 430],
    [412, 915],
    [1024, 768],
  ]) {
    const sharp = duelScale(w, h, 3, true, 'Sharp')
    assert.ok(sharp > 1.4)
    assert.ok(sharp * sharp * w * h <= 2500001)
    assert.equal(sharp, duelScale(h, w, 3, true, 'Sharp'))
    assert.ok(sharp > duelScale(w, h, 3, true, 'Low FX'))
  }
  assert.equal(duelScale(800, 360, 2, true, 'Sharp'), 2)
})
test('Desktop render budgets stay unchanged', async () => {
  const { duelScale } = await import('./resolution.mjs')
  assert.equal(
    duelScale(1366, 768, 2, false, 'High FX'),
    Math.min(1.4, Math.sqrt(1900000 / (1366 * 768))),
  )
  assert.equal(
    duelScale(1920, 1080, 2, false, 'Low FX'),
    Math.sqrt(740000 / (1920 * 1080)),
  )
})

test('Sharp adjusts only under sustained load and recovers after stable play', async () => {
  const { mobilePacing } = await import('./resolution.mjs')
  const pace = mobilePacing(2)
  function samples(n, dt) {
    return Array.from({ length: n }, () => pace(dt)).filter(Boolean)
  }
  assert.deepEqual(samples(60, 1 / 60), [])
  assert.deepEqual(samples(1, 0.111), [])
  assert.deepEqual(samples(60, 1 / 60), [])
  assert.deepEqual(samples(240, 1 / 30), [1.72, 1.5])
  assert.deepEqual(samples(200, 1 / 60), [])
  assert.deepEqual(samples(600, 1 / 60), [1.72, 2])
})
