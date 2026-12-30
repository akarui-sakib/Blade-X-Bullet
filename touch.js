// Each pointer owns one action until release, even outside its button.
const icon = (path) =>
  '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
  path +
  '</svg>'
const symbols = {
  jump: icon('<path d="M6 17 16 7l10 10M16 8v18"/>'),
  down: icon('<path d="m6 14 10 10 10-10M16 23V6"/>'),
  dash: icon('<path d="m6 7 9 9-9 9M17 7l9 9-9 9"/>'),
  pause: icon('<path d="M11 7v18m10-18v18" stroke-width="4"/>'),
  blade: icon(
    '<path d="m10 19 17-16-2 6-13 13z" fill="currentColor"/><path d="m6 17 9 9M10 22l-6 6M3 26l3 3"/>',
  ),
  gun: icon(
    '<path d="M3 8h26v5H15l-2 4H9L6 26H2l4-13H3z" fill="currentColor"/><path d="M10 16c6 6 11 2 9-3M7 7 5 5m20 3V6"/><path stroke="#522619" d="M7 11h5"/>',
  ),
}
export function touchControls(arena, overlay, attack, pause, active) {
  const pad = document.createElement('div')
  pad.id = 'touchPad'
  arena.insertBefore(pad, overlay)
  pad.innerHTML =
    '<button type="button" id="mobilePause" aria-label="Pause">' +
    symbols.pause +
    '</button>'
  pad.firstChild.onclick = pause
  const fingers = new Map()
  const pads = [0, 1].map((id) => {
    const row = document.createElement('div')
    row.className = 'handset'
    row.dataset.pad = id
    pad.append(row)
    row.innerHTML =
      '<div class="stick" aria-label="Move" data-action="stick"><i></i></div><div class="cluster">' +
      ['jump', 'down', 'dash', 'attack']
        .map(
          (k) =>
            '<button type="button" aria-label="' +
            (k === 'down' ? 'Crouch' : k) +
            '" data-action="' +
            k +
            '">' +
            (symbols[k] || '') +
            '</button>',
        )
        .join('') +
      '</div>'
    return {
      row,
      x: 0,
      z: 0,
      down: false,
      dash: false,
      jump: false,
      button: row.querySelector('[data-action=attack]'),
    }
  })
  function steer(p, el, e) {
    const r = el.getBoundingClientRect(),
      radius = r.width * 0.32
    let x = (e.clientX - r.left - r.width / 2) / radius,
      z = (e.clientY - r.top - r.height / 2) / radius
    const n = Math.hypot(x, z)
    x /= Math.max(1, n)
    z /= Math.max(1, n)
    p.x = n < 0.13 ? 0 : x
    p.z = n < 0.13 ? 0 : z
    el.firstChild.style.transform =
      'translate(' + x * radius + 'px,' + z * radius + 'px)'
  }
  function end(id) {
    const f = fingers.get(id)
    if (!f) return
    const { p, key, el } = f
    fingers.delete(id)
    el.classList.remove('pressed')
    if (key === 'stick') {
      p.x = p.z = 0
      el.firstChild.style.transform = 'none'
    } else p[key] = false
  }
  function reset() {
    for (const id of [...fingers.keys()]) end(id)
    for (const p of pads) p.pulseJump = p.pulseDash = false
  }
  pad.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-action]')
    if (!el || !active()) return
    e.preventDefault()
    e.stopPropagation()
    if ([...fingers.values()].some((f) => f.el === el)) return
    const key = el.dataset.action,
      id = Number(el.closest('.handset').dataset.pad),
      p = pads[id]
    el.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { el, p, key })
    el.classList.add('pressed')
    if (key === 'stick') steer(p, el, e)
    else if (key === 'attack') attack(id === 1)
    else {
      p[key] = true
      if (key === 'jump') p.pulseJump = true
      if (key === 'dash') p.pulseDash = true
    }
  })
  pad.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (f?.key === 'stick') steer(f.p, f.el, e)
    e.stopPropagation()
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(type, (e) => end(e.pointerId))
  window.addEventListener('resize', reset)
  return {
    reset,
    setup(role, local) {
      reset()
      pad.classList.toggle('dual', local)
      pads.forEach((p, i) => {
        const gun = i ? role === 0 : role === 1
        p.button.innerHTML = gun ? symbols.gun : symbols.blade
        p.button.setAttribute(
          'aria-label',
          gun ? 'Fire revolver' : 'Swing katana',
        )
        p.button.dataset.weapon = gun ? 'gun' : 'blade'
      })
    },
    ready(role, players) {
      pads.forEach((p, i) =>
        p.button.classList.toggle(
          'ready',
          players[i ? 1 - role : role].hits === 3,
        ),
      )
    },
    apply(input, two) {
      const p = pads[Number(two)]
      const amount = Math.hypot(p.x, p.z)
      if (amount) {
        input.worldAxes = true
        input.x = p.x
        input.z = p.z
        if (amount > 0.91) input.sprint = true
      }
      input.jump ||= p.jump || p.pulseJump
      input.dash ||= p.dash || p.pulseDash
      input.crouch ||= p.down
      return input
    },
    consume() {
      for (const p of pads) p.pulseJump = p.pulseDash = false
    },
  }
}
