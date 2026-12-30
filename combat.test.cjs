const test = require('node:test')
const assert = require('node:assert/strict')
const es = require('esbuild')
const source = es.buildSync({
  stdin: {
    contents: "export * from './engine'; export {cover} from './terrain'",
    resolveDir: __dirname,
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
}).outputFiles[0].text
const mod = { exports: {} }
new Function('module', 'exports', 'require', source)(mod, mod.exports, require)
const sim = mod.exports
function setup() {
  sim.cover.length = 0
  const s = sim.duel(0),
    events = []
  s.clock = 0
  function run(frames, a = {}, b = {}) {
    for (let i = 0; i < frames; i++)
      sim.tick(s, 1 / 120, [a, b], (name) => events.push(name))
  }
  return { s, run, events, sam: s.players[0], cow: s.players[1] }
}
test('Six rounds per gun, switching, reload lock and refill', () => {
  const { sam, cow, run, events } = setup()
  sam.hp = 500
  for (let i = 0; i < 12; i++) {
    run(1, {}, { attack: true })
    run(1)
    assert.equal(cow.ammo, 11 - i)
    assert.equal(cow.barrel, i < 6 ? 0 : 1)
    if (i < 11) run(100)
  }
  assert.equal(cow.reload, 3)
  run(340, {}, { attack: true })
  assert.equal(cow.ammo, 0)
  run(35)
  assert.equal(cow.ammo, 12)
  assert.equal(events.filter((n) => n === 'OnGunFire').length, 12)
})
test('A timed slash splits a projectile', () => {
  const { sam, run, events } = setup()
  run(1, {}, { attack: true })
  run(22)
  run(1, { attack: true })
  run(60)
  assert.ok(events.includes('OnBulletSlice'))
  assert.equal(sam.hp, 100)
})
test('Three hits charge the draw, which dashes through and finishes the duel', () => {
  const { s, sam, cow, run, events } = setup()
  sam.x = -0.6
  cow.x = 0.6
  for (let i = 0; i < 3; i++) {
    run(1, { attack: true })
    run(90)
  }
  assert.equal(sam.hits, 3)
  run(90, { attack: true })
  assert.ok(events.includes('OnUltimateTrigger'))
  assert.equal(s.win, 0)
})
test('Barrage overwhelms repeated sword strikes', () => {
  const { sam, cow, run, events } = setup()
  cow.hits = 3
  run(370, { attack: true }, { attack: true })
  assert.equal(events.filter((n) => n === 'OnGunFire').length, 12)
  assert.ok(sam.hp < 80)
})
test('Cover stops shots and supports a jump landing', () => {
  const { sam, run, events } = setup()
  sim.cover.push({ x: 0, z: 0, w: 2, d: 1, h: 1.55 })
  run(70, {}, { attack: true })
  assert.ok(events.includes('Impact'))
  run(80, { x: 1, jump: true, sprint: true })
  assert.equal(sam.y, 1.55)
  assert.equal(sam.air, false)
})
test('D approaches and A retreats for either fighter, W strafes left', () => {
  for (const i of [0, 1]) {
    const { s, run } = setup()
    const p = s.players[i],
      origin = Math.abs(p.x)
    const move = (x, z) => {
      let pair = [{}, {}]
      pair[i] = { x, z, relative: true }
      run(10, ...pair)
    }
    move(1, 0)
    assert.ok(Math.abs(p.x) < origin)
    move(-1, 0)
    assert.ok(Math.abs(Math.abs(p.x) - origin) < 0.001)
    move(0, -1)
    assert.ok(i ? p.z > 0 : p.z < 0)
  }
})
test('A single ultimate input completes the charge for either player', () => {
  for (const i of [0, 1]) {
    const { s, run, events } = setup()
    let pair = [{}, {}]
    pair[i] = { relative: true, ultimate: true }
    run(1, ...pair)
    run(75)
    assert.ok(!events.includes('OnUltimateTrigger'))
    s.players[i].hits = 3
    run(1, ...pair)
    run(95)
    assert.equal(events.filter((n) => n === 'OnUltimateTrigger').length, 1)
  }
})
test('Normal attacks do not spend a full ultimate meter', () => {
  const { cow, run, events } = setup()
  cow.hits = 3
  run(90, {}, { relative: true, attack: true })
  assert.equal(cow.hits, 3)
  assert.ok(!events.includes('OnUltimateTrigger'))
})
test('A cut reaches the jacket surface before knockback', () => {
  const { sam, cow, s, run } = setup()
  sam.x = -0.85
  cow.x = 0.85
  run(1, { attack: true })
  run(13)
  assert.equal(cow.hp, 76)
  assert.ok(s.freeze > 0)
  assert.ok(Math.abs(sam.x + sam.contact.reach - (cow.x - 0.182)) < 0.001)
  assert.equal(cow.x, 0.85)
  run(36)
  assert.ok(cow.x > 0.85)
})
test('A sword outside physical reach cannot cause a hit', () => {
  const { sam, cow, run } = setup()
  sam.x = -1.43
  cow.x = 1.43
  run(1, { attack: true })
  run(50)
  assert.equal(cow.hp, 100)
})
test('A falling overhead strike hits the upper chest', () => {
  const { sam, cow, run } = setup()
  sam.x = -0.7
  cow.x = 0.7
  sam.air = true
  sam.y = 0.75
  sam.vy = -0.5
  run(1, { attack: true })
  run(22)
  assert.equal(cow.reaction, 'cleave')
  assert.equal(cow.hp, 76)
  assert.ok(Math.abs(sam.contact.height + sam.y - 1.43) < 0.01)
})
for (const clicks of [1, 2]) {
  test('Ignore legacy left mouse input count ' + clicks, () => {
    const { sam, cow, run, events } = setup()
    const input = { relative: true, mousePresses: clicks }
    run(160, input, input)
    assert.equal(events.length, 0)
    assert.equal(cow.ammo, 12)
    assert.equal(sam.hp, 100)
  })
}
test('Space attack retains Cowboy auto-aim without follow-up fire', () => {
  const { sam, cow, run } = setup()
  sam.z = 1.5
  run(1, {}, { relative: true, attack: true })
  run(240)
  assert.equal(cow.ammo, 11)
  assert.equal(sam.hp, 86)
})
test('Hitstop expires at exactly zero even with uneven frame times', () => {
  const { s, run, sam } = setup()
  run(1, {}, { attack: true })
  run(80)
  assert.equal(sam.hp, 86)
  assert.equal(s.freeze, 0)
  for (const delay of [0.021, 0.044, 0.045, 0.072, 0.11]) {
    s.freeze = delay
    run(18)
    assert.equal(s.freeze, 0)
  }
})
for (let victors of [
  [0, 0],
  [1, 1],
  [0, 1, 0],
  [1, 0, 1],
  [0, 1, 1],
  [1, 0, 0],
]) {
  test(
    'Match ' + victors.join('-') + ' awards once and resets fighters',
    () => {
      let s = sim.duel(1),
        expected = [0, 0]
      sim.cover.length = 0
      for (const [idx, w] of victors.entries()) {
        assert.equal(s.role, 1)
        assert.equal(s.round, idx + 1)
        assert.deepEqual(s.score, expected)
        assert.equal(s.champion, -1)
        assert.equal(s.players[1].ammo, 12)
        assert.ok(s.players.every((p) => p.hp === 100 && p.hits === 0))
        s.clock = 0
        s.players[0].x = -0.6
        s.players[1].x = 0.6
        s.players[1 - w].hp = 1
        const input = [{}, {}]
        input[w] = { attack: true }
        for (let n = 0; n < 510; n++)
          sim.tick(s, 1 / 120, n ? [{}, {}] : input, () => {})
        expected[w]++
        assert.deepEqual(s.score, expected)
        assert.equal(s.win, w)
        if (idx === victors.length - 1) assert.equal(s.champion, w)
        else s = sim.duel(s.role, s.score)
      }
      assert.deepEqual(sim.duel(s.role).score, [0, 0])
    },
  )
}
