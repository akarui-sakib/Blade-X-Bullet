import {
  cover,
  floorAt,
  travel,
  navigate,
  blocked,
  surfaceName,
} from './terrain'
const abs = Math.abs,
  dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const bounds = (p, c, r) =>
  abs(p.x - c.x) < c.w / 2 + r && abs(p.z - c.z) < c.d / 2 + r
export const duel = (role, score = [0, 0]) => ({
  score: [...score],
  round: 1 + score[0] + score[1],
  champion: -1,
  role,
  clock: -1.85,
  freeze: 0,
  win: -1,
  finish: 0,
  shots: [],
  players: [0, 1].map((i) => ({
    id: i,
    x: i ? 3.6 : -3.6,
    y: 0,
    z: 0,
    yaw: i ? -1.57 : 1.57,
    hp: 100,
    air: false,
    vy: 0,
    ammo: 12,
    barrel: 0,
    hits: 0,
    step: 0,
    side: 0,
    forward: 1,
    crouch: 0,
    charge: 0,
    attack: 0,
    reload: 0,
    ult: 0,
    flash: 0,
    cool: 0,
    dash: 0,
    dashWait: 0,
    hurt: 0,
    delay: 0,
    action: false,
    lock: false,
    burst: 0,
    aiTick: 0,
    ai: {},
  })),
})
function think(p, q, s, dt) {
  let d = dist(p, q),
    ux = (q.x - p.x) / (d || 1),
    uz = (q.z - p.z) / (d || 1)
  p.aiTick -= dt
  if (p.aiTick > 0) return p.ai
  p.aiTick = 0.115 + Math.random() * 0.078
  let evading = p.id && p.reload > 0
  let approach = !p.id
    ? d > 1.32
      ? 1
      : 0
    : evading || d < 3.7
      ? -1
      : d > 7.8
        ? 1
        : 0
  let strafe = p.id
    ? 0.62 * Math.sin(s.clock * 1.81)
    : 0.13 * Math.cos(s.clock * 3)
  let wall = cover.some((c) =>
    bounds(
      { x: p.x + ux * approach * 0.88, z: p.z + uz * approach * 0.88 },
      c,
      0.35,
    ),
  )
  const elevated = q.y - p.y > 1.23 && !q.air && d < 2.6
  const route = elevated ? q : navigate(p, q)
  if (route !== q && d > 1.65 && !evading) {
    const len = Math.hypot(route.x - p.x, route.z - p.z) || 1
    ux = (route.x - p.x) / len
    uz = (route.z - p.z) / len
    approach = 1
    strafe = 0
    wall = false
  }
  let danger = s.shots.some((b) => dist(p, b) < 5 && dist(p, b) > 1.15)
  let can = p.cool <= 0 && p.ult <= 0 && !evading
  let use = p.hits === 3 && can && route === q
  return (p.ai = {
    x: ux * approach - uz * strafe,
    z: uz * approach + ux * strafe,
    sprint: true,
    dash:
      p.dashWait <= 0 &&
      (evading ||
        (!p.id && d > 3.8 && Math.random() < 0.32) ||
        (p.id && d < 2.2 && Math.random() < 0.45)),
    jump:
      wall ||
      (!p.id && elevated) ||
      (evading && Math.random() < 0.25) ||
      (!p.id && d > 2.5 && Math.random() < 0.08),
    attack:
      use ||
      (can &&
        (p.id
          ? route === q && Math.random() < 0.52
          : d < 2.29 || (danger && Math.random() < 0.78))),
  })
}
const move = travel
// Root displacement tracks for the lunge, dash and draw, sampled in metres.
function rootDelta(remaining, dt, duration, distance) {
  const curve = (t) => t * t * (3 - 2 * t)
  const phase = clamp(1 - remaining / duration, 0, 1)
  return distance * (curve(Math.min(1, phase + dt / duration)) - curve(phase))
}
export function tick(s, dt, inputs, emit) {
  let [sam, cow] = s.players
  if (s.freeze > 0) {
    s.freeze = Math.max(0, s.freeze - dt)
    return
  }
  if (s.win >= 0) {
    s.finish += dt
    if (s.win === 0 && sam.ult && sam.dash) {
      const travel = rootDelta(sam.dash, dt, 0.204, 9.9)
      move(sam, sam.ax * travel, sam.az * travel)
      sam.dash = Math.max(0, sam.dash - dt)
      emit('Arc', sam.x, sam.y + 0.91, sam.z, sam.yaw)
    }
    for (const p of s.players)
      for (const k of ['attack', 'flash', 'ult', 'hurt'])
        p[k] = Math.max(0, p[k] - dt)
    return
  }
  s.clock += dt
  if (s.clock < 0) return
  function hit(p, q, dmg, projectile = null) {
    if ((q.dash > 0.048 && p.ult <= 0) || q.hp <= 0) return
    q.hp = Math.max(0, q.hp - dmg)
    q.hurt = 0.142
    if (!p.ult) p.hits = Math.min(3, p.hits + 1)
    const a = projectile?.a ?? Math.atan2(q.x - p.x, q.z - p.z)
    const kind = projectile
      ? 'shot'
      : p.ult
        ? 'draw'
        : p.cleave
          ? 'cleave'
          : 'slash'
    const surface = 0.182,
      height = projectile
        ? clamp(projectile.y - q.y, 0.15, 1.69 - 0.36 * q.crouch)
        : (kind === 'cleave' ? 1.43 : 1.24) - 0.35 * q.crouch
    const cx = q.x - Math.sin(a) * surface,
      cz = q.z - Math.cos(a) * surface,
      cy = q.y + height
    if (!projectile) {
      p.contact = {
        yaw: a,
        reach: Math.hypot(cx - p.x, cz - p.z),
        height: cy - p.y,
        at: p.attack,
      }
    }
    q.reaction = kind
    q.push = { a, left: projectile ? 0.075 : 0.16 }
    emit(p.id ? 'OnBulletHit' : 'OnBladeHit', cx, cy, cz, a, dmg, kind)
    s.freeze = p.ult ? 0.021 : p.id ? 0.044 : 0.072
    if (q.hp === 0) {
      s.win = p.id
      if (++s.score[p.id] === 2) s.champion = p.id
      s.shots = []
      s.freeze = 0.11
    }
  }
  function shoot(p, q, ult) {
    let a = p.yaw + (ult && p.burst % 3 ? (Math.random() - 0.5) * 0.074 : 0),
      x = Math.sin(a),
      z = Math.cos(a),
      y = p.y + 1.47 - p.crouch * 0.35
    p.flash = 0.145
    p.barrel = ult ? p.burst % 2 : p.ammo > 6 ? 0 : 1
    if (!ult) {
      p.ammo--
      p.cool = p.ammo === 6 ? 0.69 : 0.414
    }
    const dy = (q.y + 1.28 - y) / Math.max(0.7, dist(p, q))
    s.shots.push({
      x: p.x + x * 0.36,
      y,
      z: p.z + z * 0.36,
      vx: x * 20,
      vy: dy * 20,
      vz: z * 20,
      a,
      ult,
    })
    emit('OnGunFire', p.x + x * 0.83, y, p.z + z * 0.83, a, ult)
    if (!ult && !p.ammo) {
      p.reload = 3
      emit('OnGunReload', p.x, p.y, p.z, a, 3)
    }
  }
  function slash(p) {
    p.aim = null
    p.contact = null
    p.parried = false
    p.attack = 0.47
    p.cool = 0.56
    p.cleave = p.air
    p.delay = p.air ? 0.172 : 0.108
    emit('OnBladeSwing', p.x, p.y + 1, p.z, p.yaw, p.air)
  }
  for (let p of s.players) {
    if (s.win >= 0 || s.freeze > 0) return
    let q = s.players[1 - p.id],
      u = inputs[p.id] ?? think(p, q, s, dt)
    let d = dist(p, q),
      a = Math.atan2(q.x - p.x, q.z - p.z),
      x = Math.sin(a),
      z = Math.cos(a)
    if (p.push?.left > 0) {
      const delta = Math.min(p.push.left, dt * 1.32)
      move(p, Math.sin(p.push.a) * delta, Math.cos(p.push.a) * delta)
      p.push.left -= delta
    }
    let old = p.reload,
      oldDelay = p.delay
    for (let k of [
      'attack',
      'flash',
      'hurt',
      'cool',
      'dash',
      'dashWait',
      'reload',
      'ult',
      'delay',
    ])
      p[k] = Math.max(0, p[k] - dt)
    if (old > 0 && p.reload <= 0) p.ammo = 12
    if (!p.dash && !p.ult) p.yaw = a
    let dx = u.x || 0,
      dz = u.z || 0,
      l = Math.hypot(dx, dz)
    if (u.relative && !u.worldAxes) {
      // Forward follows the rival. Left is the perpendicular toward negative Z when facing +X.
      const forward = dx,
        strafe = dz
      dx = x * forward - z * strafe
      dz = z * forward + x * strafe
    }
    if (l > 1) {
      dx /= l
      dz /= l
    }
    let can = !p.reload && !p.cool && !p.dash && !p.ult
    if (u.ultimate && p.hits === 3 && !p.reload && !p.ult) p.queuedUlt = true
    if (
      can &&
      p.hits === 3 &&
      (p.queuedUlt || (!u.relative && u.attack)) &&
      !p.lock
    ) {
      p.charge += dt
      if (p.charge >= 0.55) {
        p.queuedUlt = false
        p.hits = 0
        p.charge = 0
        p.lock = true
        p.ult = p.id ? 1.16 : 0.33
        p.cool = p.ult + 0.24
        emit('OnUltimateTrigger', p.x, p.y + 1, p.z, a, p.id)
        if (p.id) {
          p.burst = 12
          p.delay = 0.001
        } else {
          p.ax = x
          p.az = z
          p.dash = 0.204
          p.aim = null
          p.contact = null
          p.blast = 0
          p.attack = 0.47
        }
      }
    } else if (can && !p.lock && (u.attack || p.charge > 0)) {
      p.charge = 0
      if (p.id) {
        shoot(p, q, false)
      } else slash(p)
    }
    if (!u.attack) p.lock = false
    if (u.dash && !p.dashHeld && !p.dashWait && !p.ult && !p.charge) {
      p.dash = 0.174
      p.dashWait = 1.21
      p.ax = l > 0.1 ? dx : x
      p.az = l > 0.1 ? dz : z
      emit('Dash', p.x, p.y, p.z, a)
    }
    p.dashHeld = u.dash
    p.crouch += ((u.crouch ? 1 : 0) - p.crouch) * dt * 16
    if (u.jump && !p.jumpHeld && !p.air && !p.charge && !p.ult) {
      p.vy = 9.2
      p.air = true
    }
    p.jumpHeld = u.jump
    let speed =
      (u.sprint ? 5.64 : 3.61) *
      (1 - p.crouch * 0.64) *
      (p.charge || p.ult ? 0.18 : 1) *
      (p.attack && !p.air ? 0.52 : 1)
    p.step = Math.min(l, 1) * speed
    p.side = dx * z - dz * x
    p.forward = dx * x + dz * z
    let prev = p.y,
      oldX = p.x,
      oldZ = p.z
    p.vy -= 21 * dt
    p.y += p.vy * dt
    let ground = floorAt(p.x, p.z, prev + 0.02, 0.215)
    if (p.y <= ground) {
      p.y = ground
      p.vy = 0
      p.air = false
    } else p.air = true
    if (p.dash) {
      let travel = p.ult
        ? rootDelta(p.dash, dt, 0.204, 9.9)
        : rootDelta(p.dash, dt, 0.174, 2.26)
      move(p, p.ax * travel, p.az * travel)
      if (p.ult) {
        if (!p.blast && dist(p, q) < 1.52) {
          hit(p, q, 67)
          p.blast = 1
        }
        emit('Arc', p.x, p.y + 0.91, p.z, p.yaw)
      }
    } else {
      move(p, dx * speed * dt, dz * speed * dt)
      if (!p.id && p.attack > 0.32 && d > 1.08) {
        const stride = rootDelta(p.attack - 0.32, dt, 0.15, 0.57)
        move(p, x * stride, z * stride)
      }
    }
    if (!p.air && !p.dash) {
      p.walked = (p.walked || 0) + Math.hypot(p.x - oldX, p.z - oldZ)
      if (p.walked >= (u.sprint ? 1.09 : 0.83)) {
        p.walked = 0
        emit('OnFootstep', p.x, p.y, p.z, p.yaw, p.id, surfaceName(p.x, p.z))
      }
    }
    if (!p.id && p.delay > 0) {
      p.aim = {
        yaw: a,
        reach: Math.max(0.45, dist(p, q) - 0.182),
        height: q.y - p.y + (p.cleave ? 1.43 : 1.24) - 0.35 * q.crouch,
      }
    }
    if (oldDelay && !p.delay) {
      p.aim = null
      if (p.id && p.burst) {
        shoot(p, q, true)
        p.burst--
        if (p.burst) p.delay = 0.089
      } else if (
        !p.id &&
        Math.hypot(
          Math.max(0, dist(p, q) - 0.18),
          q.y - p.y + (p.cleave ? 0.24 : 0) - 0.35 * q.crouch,
        ) < 1.76
      ) {
        hit(p, q, 24)
      }
    }
  }
  if (
    dist(sam, cow) < 0.82 &&
    !sam.dash &&
    !cow.dash &&
    abs(sam.y - cow.y) < 1.5
  ) {
    let v = (0.82 - dist(sam, cow)) * 0.5,
      a = Math.atan2(cow.x - sam.x, cow.z - sam.z)
    move(cow, Math.sin(a) * v, Math.cos(a) * v)
    move(sam, -Math.sin(a) * v, -Math.cos(a) * v)
  }
  s.shots = s.shots.filter((b) => {
    b.x += dt * b.vx
    b.z += dt * b.vz
    b.y += dt * b.vy
    if (blocked(b.x, b.z, b.y)) {
      emit('Impact', b.x, b.y, b.z, b.a)
      return false
    }
    let d = dist(b, sam),
      dy = b.y - sam.y
    if (
      !sam.parried &&
      d < 1.55 &&
      dy > -0.1 &&
      dy < 2.36 &&
      sam.attack > 0.16 &&
      sam.attack < 0.446
    ) {
      sam.parried = true
      emit('OnBulletSlice', b.x, b.y, b.z, b.a)
      s.freeze = 0.045
      return false
    }
    if (d < 0.37 && dy > 0.1 && dy < 1.855 - 0.58 * sam.crouch) {
      hit(cow, sam, b.ult ? 6 : 14, b)
      return false
    }
    return true
  })
}
