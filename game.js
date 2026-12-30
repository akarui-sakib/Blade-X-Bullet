import { duelScale, mobilePacing } from './resolution.mjs'
import { ignite, trace, contact, storm, resetThunder } from './thunder'
import { entrance } from './entrance'
import { menuLeaves } from './leaves'
import { touchControls } from './touch'
import { clearImpacts, impact, updateImpacts } from './impacts'
import { showRounds, puff } from './rounds'
import { loadRigs } from './rigs'
import * as T from 'three'
import {
  scene,
  createWorld,
  frameWorld,
  air,
  V,
  mesh,
  box,
  oval,
  camera,
  halo,
} from './world'
import { fighter } from './fighter'
import { duel, tick } from './engine'
import { renderFrame } from './post'
const $ = (id) => document.getElementById(id)
const names = ['Samurai', 'Cowboy']
document.body.insertAdjacentHTML(
  'beforeend',
  `<style>
#arena{position:fixed;inset:0;z-index:1;color:#fff8e9;user-select:none;background:#141815;font-family:Shrine,sans-serif}
#arena canvas{position:absolute;inset:0;width:100%;height:100%;z-index:0}
#hud{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(#080b0fbd,transparent 21%,transparent 84%,#0a0d11a6);text-shadow:0 1px 5px #000}
#hud .side{position:absolute;top:4vh;left:4%;width:38%}
#fps{display:block;width:max-content;min-width:5.1em;text-align:center;margin-top:4px;padding:2px 5px;color:#fff0bc;background:#080c10b8;border-radius:4px;font:600 clamp(11px,1vw,14px)/1.2 Shrine,sans-serif;letter-spacing:.04em;font-variant-numeric:tabular-nums}
#hud .right{left:auto;right:4%;text-align:right}
#hud strong{font:600 clamp(16px,2.1vw,32px) Shrine,serif}
#hud small,#help,#time,#message,#notice{font:bold clamp(9px,1vw,14px) Shrine;letter-spacing:.13em;text-transform:uppercase}
#hud small{margin:0 1vw;color:#efcd93}
#hud .bar{height:clamp(12px,1.52vh,19px);border:1px solid #d7c6a8;background:#130e0ac4;padding:2px;margin:5px 0 7px}
#hud .bar i{display:block;background:#f6dba9;height:100%;transition:width .17s}
#hud .right i{margin-left:auto;background:#e05a3d}
#hud .ult{font:bold clamp(9px,.92vw,14px) Shrine;color:#efe7d6;letter-spacing:.07em}
#hud .ult b{color:#ffd663;letter-spacing:.2em;font-size:1.17em}
#time,#notice,#message,#help{position:absolute;text-align:center;left:0;width:100%}
#set{position:absolute;top:2.35vh;left:50%;transform:translateX(-50%);text-align:center;color:#ffde99;font-size:clamp(10px,1.12vw,19px);white-space:nowrap}
#hud .wins{color:#ffda85;letter-spacing:.18em;display:inline-block;margin:0 .45vw;font-size:clamp(11px,1.28vw,22px)}
#hud .right .wins{float:left}
#hud .side:not(.right) .wins{float:right}
#tally{font-size:clamp(15px,2.2vw,32px);color:#fff2dd;margin:0 0 20px;letter-spacing:.06em}
#tally:empty{display:none}
#time{top:6.3vh;font:600 clamp(18px,2.2vw,36px) Shrine}
#notice{top:19%;color:#fff3c6}
#message{top:40%;font:600 clamp(29px,5vw,90px) Shrine}
#help{bottom:4%;letter-spacing:.07em}
#overlay{position:absolute;inset:0;z-index:2;text-align:center;align-content:center;background:#03070794;}
#overlay h2{font:600 clamp(32px,5vw,80px) Shrine;margin:0 0 26px;color:#ffe6bd}
#overlay button{background:#1119;padding:13px 23px;border:1px solid #d1b994;color:white;cursor:pointer;margin:5px;font:600 14px Shrine}
#overlay button:hover{background:#99442a}
#overlay[hidden],#arena[hidden]{display:none}
</style>
<div id="arena" hidden><div id="hud">
${names.map((n, i) => `<div class="side ${i ? 'right' : ''}"><span class="wins" id="wins${i}"></span><strong id="name${i}"></strong><div class="bar"><i id="life${i}"></i></div><div class="ult" id="ult${i}"></div>${i === 0 ? '<span id="fps">— FPS</span>' : ''}</div>`).join('')}
<div id="set"></div><div id="time"></div><div id="notice"></div><div id="message"></div><div id="help"></div>
</div><div id="overlay" hidden><h2 id="result"></h2><div id="tally"></div><button id="resume">Resume</button><button id="keys">Controls</button><button id="exit">Main menu</button></div></div>`,
)
menuLeaves($('backdrop'))

let renderer,
  state,
  mode,
  role,
  host = true,
  ws,
  remote = {},
  keys = {},
  tapped = {},
  paused = false,
  models = [],
  lastTime = 0,
  time = 0,
  shake = 0,
  notice = 0,
  particles = [],
  events = [],
  sent = '',
  audioCtx,
  buffers = [],
  netTime = 0
const arena = $('arena'),
  menu = $('menu'),
  overlay = $('overlay')
const touch = touchControls(
  arena,
  overlay,
  strike,
  () => {
    if (state && state.win < 0 && overlay.hidden)
      showOverlay(ws ? 'Duel still live' : 'Paused')
  },
  () => state && overlay.hidden && state.win < 0 && !$('guide').open,
)
function init() {
  if (renderer) return
  renderer = new T.WebGLRenderer({
    antialias: window.mobileDuel || !window.lowEffects,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  arena.append(renderer.domElement)
  createWorld()
  resize()
}
let pace
function resize() {
  if (!renderer) return
  let w = innerWidth,
    h = innerHeight
  const scale = duelScale(
    w,
    h,
    devicePixelRatio,
    window.mobileDuel,
    window.duelQuality,
  )
  pace =
    window.mobileDuel && window.duelQuality === 'Sharp'
      ? mobilePacing(scale)
      : null
  renderer.setDrawingBufferSize(w, h, scale)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
function setupAudio() {
  if (!window.AudioContext) return
  if (!audioCtx) {
    audioCtx = new AudioContext()
    clips.forEach(async (src, i) => {
      let bytes = Uint8Array.from(atob(src.split(',')[1]), (a) =>
        a.charCodeAt(0),
      )
      buffers[i] = await audioCtx.decodeAudioData(bytes.buffer)
    })
  }
  audioCtx.resume()
}
let voice,
  announced = false
function stopVoice() {
  voice?.stop()
  voice = null
}
function sound(i, rate = 1) {
  if (window.gameMuted || !buffers[i]) return
  let s = audioCtx.createBufferSource(),
    gain = audioCtx.createGain()
  gain.gain.value = [0.66, 0.63, 0.42, 1, 1, 0.82, 0.82][i]
  s.buffer = buffers[i]
  s.playbackRate.value = rate
  s.connect(gain)
  gain.connect(audioCtx.destination)
  if (i >= 3) {
    stopVoice()
    voice = s
  }
  s.start(0, i === 0 ? 0.1 : 0)
}
const flat = (color, add = false) =>
  new T.MeshBasicMaterial({
    color,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
  })
const spark = flat(0xffb649, true),
  light = flat(0xffad04, true),
  dust = flat(0xa19379),
  fire = flat(0xffbe43, true)
spark.color.multiplyScalar(3)
fire.color.multiplyScalar(3)
light.color.multiplyScalar(2.45)
const debris = new Map()
const chip = new T.BoxGeometry()
function particle(m, x, y, z, w, h, d) {
  if (!window.mobileDuel) return box(scene, m, x, y, z, w, h, d)
  let batch = debris.get(m)
  if (!batch) {
    batch = new T.InstancedMesh(chip, m, 256)
    batch.frustumCulled = false
    batch.count = 0
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(batch)
    debris.set(m, batch)
  }
  const o = new T.Object3D()
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.batch = batch
  return o
}
function drop(o, life, v, g = 0) {
  o.castShadow = o.receiveShadow = false
  particles.push({ o, life, v, g })
}
function spray(x, y, z, a, m, n, rate) {
  for (let i = 0; i < n; i++) {
    let r = 0.014 + Math.random() * 0.021
    let o = particle(m, x, y, z, r, r, r * 2.3),
      v = V(
        Math.sin(a) * rate + Math.random() * 4 - 2,
        Math.random() * 4 - 0.71,
        Math.cos(a) * rate + Math.random() * 4 - 2,
      )
    o.rotation.y = a
    drop(o, 0.16 + Math.random() * 0.22, v, 12)
  }
}
function display(str, dur = 0.74) {
  $('notice').textContent = str
  notice = dur
}
function effect(name, x, y, z, a, val, kind) {
  let detail = { x, y, z, yaw: a, value: val, kind }
  window.dispatchEvent(new CustomEvent(name, { detail }))
  if (typeof window[name] === 'function') window[name](detail)
  if (name === 'OnFootstep') footfall(kind)
  if (name === 'OnBladeSwing') sound(0, val ? 0.85 : 1.02)
  if (name === 'OnGunFire') {
    puff(x, y, z, 9)
    sound(2, 0.93 + Math.random() * 0.12)
    shake = 0.045
    spray(x, y, z, a, fire, 6, 2.7)
  }
  if (name === 'OnGunReload') {
    display('Reloading', 0.5)
  }
  if (name === 'OnBulletSlice' || name === 'Impact') {
    sound(1)
    shake = 0.075
    spray(x, y, z, a, spark, 24, 1)
    if (name === 'OnBulletSlice') {
      display('Bullet sliced')
      for (let sign of [-1, 1]) {
        let half = particle(spark, x, y, z, 0.008, 0.01, 0.032)
        half.rotation.y = a + sign * 0.74
        drop(
          half,
          0.24,
          V(
            Math.sin(a) * 4 + sign * Math.cos(a) * 4,
            sign * 2,
            Math.cos(a) * 4 - sign * Math.sin(a) * 4,
          ),
          6,
        )
      }
    }
  }
  if (name === 'OnBulletHit' || name === 'OnBladeHit') {
    if (name === 'OnBladeHit') {
      sound(0, 0.74)
      shake = kind === 'cleave' ? 0.109 : 0.078
    } else shake = 0.054
    impact(x, y, z, a, kind, val)
  }
  if (name === 'OnUltimateTrigger') {
    display(val ? 'Dual-wield fanning barrage' : 'Thunder flash draw', 1.23)
    if (!val) {
      sound(0, 0.65)
      sound(1, 0.77)
      ignite(x, y, z)
      shake = 0.18
    }
  }
  if (name === 'Dash' || name === 'Arc')
    spray(x, y + (name === 'Arc' ? -0.82 : 0.09), z, a + Math.PI, dust, 4, 1.57)
  if (name === 'Arc') {
    trace(x, y, z)
    spray(x, y, z, a, light, 2, -1)
  }
  if (name === 'OnBladeHit' && kind === 'draw') contact(x, y, z)
}
function emit(...args) {
  effect(...args)
  if (ws) events.push(args)
}
function roundEnd() {
  if (state.win < 0) return
  if (!announced && state.finish >= 0.38) {
    const i = 3 + state.win * 2 + Number(state.champion >= 0)
    if (buffers[i] || window.gameMuted || !audioCtx) {
      announced = true
      sound(i)
    }
  }
  if (host && state.champion < 0 && state.finish >= 4.15) {
    start(duel(role, state.score))
  }
}
function label(id, value) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
function showHUD(dt) {
  label('set', 'ROUND ' + state.round)
  for (const i of [0, 1])
    label(
      'wins' + i,
      '◆'.repeat(state.score[i]) + '◇'.repeat(2 - state.score[i]),
    )

  touch.ready(role, state.players)
  for (let p of state.players) {
    let i = p.id
    $('life' + i).style.width = p.hp + '%'
    let dots = '◆'.repeat(p.hits) + '◇'.repeat(3 - p.hits)
    let text = p.charge
      ? 'DRAW ' + Math.floor((p.charge / 0.55) * 100) + '%'
      : p.hits === 3
        ? 'ULT READY'
        : p.dashWait > 0
          ? 'DASH ' + p.dashWait.toFixed(1)
          : 'DASH READY'
    let ammo = p.reload
      ? 'RELOAD ' + p.reload.toFixed(1) + 's'
      : Math.max(0, p.ammo - 6) + ' + ' + Math.min(p.ammo, 6)
    let value =
      '<b>' +
      dots +
      '</b> &nbsp; ' +
      text +
      (i ? ' &nbsp; / &nbsp; ' + ammo : '')
    let el = $('ult' + i)
    if (el.dataset.prev !== value) {
      el.innerHTML = value.replace(/<(?!\/?b>)/g, '\x26lt;')
      el.dataset.prev = value
    }
  }
  let t = Math.max(0, Math.floor(state.clock))
  label('time', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'))
  label(
    'message',
    state.win >= 0 && state.finish > 0.52 && state.champion < 0
      ? names[state.win] + ' wins round ' + state.round
      : state.clock < 0
        ? state.round === 3
          ? 'Final round'
          : 'Round ' + state.round
        : state.clock < 0.53
          ? 'Duel'
          : '',
  )
  notice -= dt
  if (notice <= 0) $('notice').textContent = ''
  if (state.win >= 0 && state.champion < 0 && state.finish > 0.52)
    $('notice').textContent =
      'Samurai ' + state.score[0] + '  —  ' + state.score[1] + ' Cowboy'
  if (
    state.champion >= 0 &&
    state.finish > 0.95 &&
    (overlay.hidden || $('resume').textContent === 'Resume')
  )
    showOverlay(names[state.champion] + ' wins the match')
}
function draw(dt) {
  let [p, q] = state.players
  time += dt
  air(time)
  frameWorld(p, q, time)
  let mid = V((p.x + q.x) * 0.5, 1.07 + (p.y + q.y) * 0.5, (p.z + q.z) * 0.5)
  let range = Math.max(
    5.45 + Math.abs(p.y - q.y) * 0.69,
    (Math.abs(p.x - q.x) + 2.55) / (camera.aspect * 0.707) +
      Math.abs(p.z - q.z) * 0.4,
    4.9 + Math.abs(p.z - q.z) * 0.85,
  )
  const pond = T.MathUtils.smoothstep(mid.x, 5, 13)
  range += pond * 2.42
  mid.y -= pond * 0.84
  const reveal = T.MathUtils.smoothstep(-state.clock, 0, 1.85)
  range += reveal * 4.1
  mid.y += reveal * 1.16
  let loc = V(
    mid.x + 0.44,
    mid.y +
      range *
        (0.32 + Math.min(0.48, Math.abs(p.z - q.z) * 0.062) + pond * 0.025),
    mid.z + range,
  )
  // Walk the camera through the opening beneath the sacred rope. Once
  // the beam is behind the lens the camera can rise with the treads.
  if (state.clock < 0) camera.position.copy(loc)
  else camera.position.lerp(loc, 1 - Math.exp(-dt * 7))
  const opening =
    T.MathUtils.smoothstep(-mid.z, 3.3, 5.8) *
    (1 - T.MathUtils.smoothstep(-camera.position.z, 3.85, 6.8)) *
    (1 - T.MathUtils.smoothstep(range, 7.35, 10))
  if (opening > 0) {
    camera.position.y = T.MathUtils.lerp(
      camera.position.y,
      Math.min(camera.position.y, 2.88),
      opening,
    )
    const post =
      1 - T.MathUtils.smoothstep(Math.abs(camera.position.z + 3.3), 0.55, 3.2)
    camera.position.x = T.MathUtils.lerp(
      camera.position.x,
      T.MathUtils.clamp(camera.position.x, -2, 2),
      post * opening,
    )
  }
  shake *= Math.exp(-dt * 15)
  camera.lookAt(
    mid.add(V((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0)),
  )
  models.forEach((m, i) =>
    m.pose(state.players[i], state.freeze > 0 ? 0 : dt, time),
  )
  updateImpacts(dt * (state.freeze > 0 ? 0.36 : 1))
  showRounds(state.shots, dt, state.freeze > 0)
  for (const b of debris.values()) b.count = 0
  particles = particles.filter((p) => {
    p.life -= dt
    if (p.life <= 0) {
      if (!p.o.batch) scene.remove(p.o)
      return false
    }
    p.v.y -= p.g * dt
    p.o.position.addScaledVector(p.v, dt)
    const b = p.o.batch
    if (b && b.count < b.instanceMatrix.count) {
      p.o.updateMatrix()
      b.setMatrixAt(b.count++, p.o.matrix)
    }
    return true
  })
  for (const b of debris.values())
    if (b.count) b.instanceMatrix.needsUpdate = true
  storm(p, dt)
  showHUD(dt)
  renderFrame(renderer, scene, camera)
  showHeading()
}
let classic = false
// Heading is latched between mouse movements. Passing under the cursor
// must never cause the player to reverse or oscillate.
const heading = { x: 0, z: -1 }
const indicator = document.createElement('div')
indicator.style.cssText =
  'position:absolute;pointer-events:none;z-index:1;width:17px;height:11px;background:#ffe6a9;clip-path:polygon(50% 0,100% 100%,50% 68%,0 100%);display:none'
arena.insertBefore(indicator, overlay)
function screenPoint(p, x = 0, z = 0) {
  const pt = V(p.x + x, p.y + 0.92, p.z + z).project(camera)
  return { x: (1 + pt.x) * innerWidth * 0.5, y: (1 - pt.y) * innerHeight * 0.5 }
}
function steer(e) {
  if (e.pointerType === 'touch') return
  if (!state || classic || !overlay.hidden || state.clock < 0 || state.win >= 0)
    return
  const p = state.players[role],
    origin = screenPoint(p)
  const dx = e.clientX - origin.x,
    dy = e.clientY - origin.y
  if (Math.hypot(dx, dy) < 12) return
  // Invert the local projected ground axes so the direction follows the pointer.
  const u = screenPoint(p, 0.1, 0),
    v = screenPoint(p, 0, 0.1)
  const x = dx * (v.y - origin.y) - dy * (v.x - origin.x)
  const z = dy * (u.x - origin.x) - dx * (u.y - origin.y)
  const len = Math.hypot(x, z)
  if (len > 1e-5) {
    heading.x = x / len
    heading.z = z / len
  }
}
arena.addEventListener('pointermove', steer)
function showHeading() {
  const active =
    !classic && overlay.hidden && state.win < 0 && state.clock >= 0 && keys.KeyW
  indicator.style.display = active ? 'block' : 'none'
  if (!active) return
  const p = state.players[role],
    o = screenPoint(p),
    v = screenPoint(p, heading.x, heading.z)
  const angle = Math.atan2(v.y - o.y, v.x - o.x)
  const r = Math.min(95, Math.max(37, innerHeight * 0.13))
  indicator.style.left = o.x + Math.cos(angle) * r + 'px'
  indicator.style.top = o.y + Math.sin(angle) * r + 'px'
  indicator.style.transform =
    'translate(-50%,-50%) rotate(' + (angle + Math.PI / 2) + 'rad)'
}
function updateHelp() {
  $('help').textContent =
    (classic
      ? 'D / A   Approach / retreat   ·   W / S   Strafe   ·   E   Jump   ·   Q   Crouch'
      : 'W + mouse   Move   ·   A   Crouch   ·   D   Jump') +
    '   ·   Space   Attack   ·   2× Space   Ultimate   ·   T   ' +
    (classic ? 'Mouse' : 'Classic') +
    (mode === 'local' ? '   ·   P2   Arrows / J' : '')
}

let pending = [0, 0],
  remoteTaps = {}
function strike(two, ultimate = false) {
  const ix = Number(two),
    id = two ? 1 - role : role
  if (!state || !overlay.hidden) return
  if (ultimate) {
    clearTimeout(pending[ix])
    pending[ix] = 0
    tapped[two ? 'ult2' : 'ult1'] = true
  } else if (state.players[id].hits === 3) {
    if (pending[ix]) return strike(two, true)
    pending[ix] = setTimeout(() => {
      pending[ix] = 0
      if (state && overlay.hidden) tapped[two ? 'hit2' : 'hit1'] = true
    }, 245)
  } else tapped[two ? 'hit2' : 'hit1'] = true
}
function cancelStrikes() {
  pending.forEach(clearTimeout)
  pending = [0, 0]
}
function input(two = false) {
  const h = { ...keys, ...tapped }
  const pads = Array.from(navigator.getGamepads?.() || []).filter(Boolean)
  const pad = two
    ? pads[1] || pads[0]
    : mode === 'local' && pads.length === 1
      ? null
      : pads[0]
  const button = (i) => !!pad?.buttons[i]?.pressed
  const axis = (i) => (Math.abs(pad?.axes[i] || 0) > 0.18 ? pad.axes[i] : 0)
  const mouseMode = !two && !classic
  const walk = Number(!!h.KeyW) - Number(!!h.KeyS)
  const [a, d, w, s] = two
    ? ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
    : ['KeyA', 'KeyD', 'KeyW', 'KeyS']
  return touch.apply(
    {
      relative: true,
      worldAxes: !classic && (two || (!axis(0) && !axis(1))),
      x:
        (mouseMode ? heading.x * walk : Number(!!h[d]) - Number(!!h[a])) +
        axis(0),
      z:
        (mouseMode ? heading.z * walk : Number(!!h[s]) - Number(!!h[w])) +
        axis(1),
      jump: !!(mouseMode && h.KeyD) || !!h[two ? 'Enter' : 'KeyE'] || button(0),
      dash: !!(two ? h.KeyL : h.ShiftLeft || h.ShiftRight) || button(5),
      crouch:
        !!(mouseMode && h.KeyA) || !!h[two ? 'KeyK' : 'KeyQ'] || button(4),
      sprint: !!h[two ? 'KeyO' : 'KeyR'] || button(10),
      attack: !!h[two ? 'hit2' : 'hit1'] || button(2),
      ultimate: !!h[two ? 'ult2' : 'ult1'] || button(3),
    },
    two,
  )
}
function send(o) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(o))
}
// Count completed draws against real frame timestamps, independent of simulation steps.
let fpsStart = null,
  frameCount = 0
function resetFPS() {
  fpsStart = null
  frameCount = 0
  label('fps', '— FPS')
}
function sampleFPS(now) {
  if (document.hidden) return
  if (fpsStart === null) {
    fpsStart = now
    return
  }
  frameCount++
  const elapsed = now - fpsStart
  if (elapsed < 500) return
  const fps = (frameCount * 1000) / elapsed
  label('fps', (fps < 10 ? fps.toFixed(1) : Math.round(fps)) + ' FPS')
  fpsStart = now
  frameCount = 0
}
let slowFrames = 0
function frame(now) {
  requestAnimationFrame(frame)
  let dt = Math.min(0.111, (now - lastTime) / 1000)
  lastTime = now
  if (!state || paused) return
  if (pace && state.clock > 0 && state.win < 0 && !document.hidden) {
    const scale = pace(dt)
    if (scale && scale !== renderer.getPixelRatio())
      renderer.setDrawingBufferSize(innerWidth, innerHeight, scale)
  }
  if (
    !window.mobileDuel &&
    dt > 0.082 &&
    ++slowFrames === 22 &&
    renderer.getPixelRatio() > 0.6
  ) {
    renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 0.73))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  if (host) {
    let u = []
    u[role] = input()
    u[1 - role] =
      mode === 'ai'
        ? null
        : mode === 'local'
          ? input(true)
          : { ...remote, ...remoteTaps }
    // Keep taps through hitstop only until simulation can read them.
    let consumed = false
    for (let span = dt; span > 0; span -= 1 / 100) {
      if (state.freeze <= 0) consumed = true
      tick(state, Math.min(0.01, span), u, emit)
    }
    if (consumed) {
      remoteTaps = {}
      touch.consume()
      tapped = {}
    }
    netTime += dt
    if (ws && netTime >= 0.028) {
      send({ state, events })
      netTime = 0
      events = []
    }
  } else {
    sendInput()
    touch.consume()
    tapped = {}
  }
  roundEnd()
  draw(dt)
  sampleFPS(now)
}
function sendInput() {
  let next = JSON.stringify(input())
  if (sent !== next) {
    send({ input: input() })
    sent = next
  }
}
function start(s) {
  cancelStrikes()
  tapped = {}
  stopVoice()
  announced = false
  state = s
  touch.setup(role, mode === 'local')
  if (s.round === 1) classic = false
  heading.x = 0
  heading.z = -1
  resetThunder()
  clearImpacts()
  models.forEach((m) => m.dispose())
  models = [fighter(false), fighter(true)]
  particles.forEach((p) => scene.remove(p.o))
  particles = []
  events = []
  keys = {}
  sent = ''
  remote = {}
  remoteTaps = {}
  resetFPS()
  paused = false
  notice = 0
  overlay.hidden = true
  arena.hidden = false
  menu.style.display = 'none'
  document.activeElement?.blur()
  for (let i of [0, 1]) {
    let label =
      mode === 'local'
        ? i === role
          ? 'P1'
          : 'P2'
        : i === role
          ? 'You'
          : mode === 'ai'
            ? 'AI'
            : 'Rival'
    $('name' + i).innerHTML = names[i] + ' <small>' + label + '</small>'
  }
  updateHelp()
  if (ws && host) send({ start: state })
}
function showOverlay(title) {
  touch.reset()
  cancelStrikes()
  if (!ws) resetFPS()
  paused = !ws
  keys = {}
  tapped = {}
  overlay.hidden = false
  $('result').textContent = title
  $('tally').textContent =
    'Samurai ' + state.score[0] + '  —  ' + state.score[1] + ' Cowboy'
  $('resume').textContent = state.win < 0 ? 'Resume' : 'Rematch  [R]'
  $('resume').hidden = !!ws && !host && state.win >= 0
  if ($('resume').hidden) $('result').textContent += ' · Waiting for host'
}
function resume() {
  if (state.win >= 0) {
    if (host && state.champion >= 0) start(duel(role))
    return
  }
  paused = false
  overlay.hidden = true
}
function exitGame(msg = '') {
  touch.reset()
  cancelStrikes()
  let old = ws
  ws = null
  old?.close()
  stopVoice()
  state = null
  arena.hidden = true
  menu.style.display = ''
  $('status').textContent = msg
  $('play').querySelector('span').textContent = 'Start duel'
}
$('exit').onclick = () => exitGame()
$('resume').onclick = resume
$('keys').onclick = window.showControls
$('mode').addEventListener('change', () => {
  if (ws) exitGame()
})
$('play').onclick = async () => {
  if (ws) return exitGame()
  mode = $('mode').value
  role = +$('role').value
  host = true
  try {
    setupAudio()
    $('play').disabled = true
    try {
      await loadRigs()
    } finally {
      $('play').disabled = false
    }
    init()
  } catch (e) {
    $('status').textContent =
      'WebGL 2 is required. Enable hardware acceleration.'
    console.error(e)
    return
  }
  if (mode !== 'online') return start(duel(role))
  if (!navigator.onLine) {
    $('status').textContent = 'Connect to the internet for Online 1v1.'
    return
  }
  if (!location.host) {
    $('status').textContent =
      'Online play needs the included server. See README.md.'
    return
  }
  let code = $('code').value.trim().toUpperCase()
  if (!/^[A-Z0-9]{4,10}$/.test(code)) {
    $('status').textContent = 'Enter 4–10 letters or numbers.'
    return
  }
  let socket = (ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') +
      location.host +
      '/' +
      code,
  ))
  $('status').textContent = 'Connecting…'
  $('play').querySelector('span').textContent = 'Cancel'
  ws.onclose = (e) => {
    if (ws === socket)
      exitGame(e.reason || 'Connection lost. Check the game server.')
  }
  ws.onmessage = (e) => {
    if (ws !== socket) return
    if (e.data === 'host') {
      $('status').textContent = 'Room ' + code + ' · Waiting for opponent…'
      return
    }
    if (e.data === 'guest') {
      host = false
      return
    }
    if (e.data === 'ready') {
      role = +$('role').value
      start(duel(role))
      return
    }
    try {
      let packet = JSON.parse(e.data)
      if (host && packet.input) {
        remote = packet.input
        for (const k of ['attack', 'ultimate', 'dash', 'jump'])
          if (remote[k]) remoteTaps[k] = true
      } else if (!host && packet.start) {
        role = 1 - packet.start.role
        start(packet.start)
      } else if (!host && packet.state) {
        state = packet.state
        for (let ev of packet.events)
          if (
            [
              'Dash',
              'Impact',
              'Arc',
              'OnFootstep',
              'OnBulletHit',
              'OnBladeSwing',
              'OnBladeHit',
              'OnBulletSlice',
              'OnGunFire',
              'OnGunReload',
              'OnUltimateTrigger',
            ].includes(ev[0])
          )
            effect(...ev)
      }
    } catch (err) {
      exitGame('Room data error')
    }
  }
}
addEventListener('keydown', (e) => {
  if (!state || $('guide').open) return
  if (
    [
      'Space',
      'ArrowRight',
      'ArrowLeft',
      'ArrowDown',
      'ArrowUp',
      'Enter',
    ].includes(e.code)
  )
    e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyT' && overlay.hidden) {
    classic = !classic
    keys = {}
    tapped = {}
    cancelStrikes()
    updateHelp()
    display(
      classic ? 'Classic controls' : 'Hold W and steer with the mouse',
      1.4,
    )
    if (ws && !host) sendInput()
    return
  }
  if (e.code === 'Escape' && state.win < 0) {
    if (overlay.hidden) showOverlay(ws ? 'Duel still live' : 'Paused')
    else resume()
    return
  }
  if (e.code === 'KeyR' && state.champion >= 0 && state.finish > 0.95)
    return resume()
  if (state.win >= 0) return
  if (
    overlay.hidden &&
    (e.code === 'Space' || (mode === 'local' && e.code === 'KeyJ'))
  )
    strike(e.code === 'KeyJ')
  else if (overlay.hidden) {
    keys[e.code] = true
    // Only discrete actions may survive a release between frames.
    if (
      (!classic && e.code === 'KeyD') ||
      ['KeyE', 'Enter', 'ShiftLeft', 'ShiftRight', 'KeyL'].includes(e.code)
    )
      tapped[e.code] = true
  }
  if (ws && !host) sendInput()
})
addEventListener('keyup', (e) => {
  delete keys[e.code]
  if (state && ws && !host) sendInput()
})
arena.oncontextmenu = (e) => e.preventDefault()
arena.onpointerdown = (e) => {
  if (!state || !overlay.hidden) return
  if (e.pointerType !== 'touch' && e.button === 2) strike(false, true)
}

function releaseControls() {
  touch.reset()
  cancelStrikes()
  keys = {}
  tapped = {}
  if (state && ws && !host) sendInput()
  if (state && !ws && state.win < 0) showOverlay('Paused')
}
addEventListener('blur', releaseControls)
addEventListener('pagehide', releaseControls)
document.addEventListener('visibilitychange', () => {
  resetFPS()
  if (document.hidden) releaseControls()
})
requestAnimationFrame(frame)

// Layer a short filtered scuff over the resonant floor transient.
function footfall(kind) {
  if (!audioCtx || window.gameMuted) return
  const [hz, cut, duration, vol] =
    kind === 'wood'
      ? [152, 1250, 0.14, 0.115]
      : kind === 'tatami'
        ? [87, 670, 0.105, 0.051]
        : [106, 3200, 0.084, 0.094]
  const ctx = audioCtx,
    t = ctx.currentTime,
    n = Math.ceil(ctx.sampleRate * duration),
    b = ctx.createBuffer(1, n, ctx.sampleRate),
    a = b.getChannelData(0)
  let v = 0,
    f = hz * (0.94 + 0.12 * Math.random())
  for (let i = 0; i < n; i++) {
    const s = i / ctx.sampleRate
    v +=
      (Math.random() * 2 - 1 - v) *
      Math.min(0.97, (cut * 6.28) / ctx.sampleRate)
    a[i] =
      vol *
      Math.exp((-s * 5) / duration) *
      (v * 1.45 + Math.sin(s * 6.28 * f) * (kind === 'wood' ? 0.92 : 0.45))
  }
  const source = ctx.createBufferSource()
  source.buffer = b
  source.connect(ctx.destination)
  source.start()
}

try {
  entrance($('menu'), $('garden'))
} catch (error) {
  console.warn('Shrine scene unavailable', error)
}
