import * as T from 'three'

// Bind the original, lossless portraits to a shallow articulated stage.
// Coordinates are in source pixels. Preserve rigid faces and weapon silhouettes.
export function portraits(renderer, refresh) {
  const actors = [...document.querySelectorAll('.actor')]
  const scene = new T.Scene(),
    view = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 600)
  view.position.z = 300
  const figures = []
  const image = new Image()
  image.onload = () => {
    actors.forEach((el, i) => {
      const canvas = document.createElement('canvas'),
        ctx = canvas.getContext('2d')
      const start = i ? 1308 : 460,
        W = i ? 364 : 610,
        H = 868
      canvas.width = W
      canvas.height = H
      ctx.translate(-start, -73)
      ctx.clip(new Path2D(el.querySelector('clipPath path').getAttribute('d')))
      ctx.drawImage(image, 0, 0)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.minFilter = T.LinearFilter
      map.generateMipmaps = false
      const geo = new T.PlaneGeometry(W, H, 74, 105)
      geo.translate(start + W / 2, -73 - H / 2, 0)
      const pos = geo.attributes.position,
        rest = pos.array.slice()
      const tint = new T.BufferAttribute(
        new Float32Array(pos.count * 4).fill(1),
        4,
      )
      geo.setAttribute('color', tint)
      const root = new T.Group()
      const material = new T.MeshBasicMaterial({
        map,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
      const body = new T.Mesh(geo, material)
      body.frustumCulled = false
      root.add(body)
      scene.add(root)
      const sm = T.MathUtils.smoothstep
      const weights = []
      for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k),
          y = -pos.getY(k)
        const rib = 1 - sm(y, 282, 585),
          chest = sm(y, 250, 340) * rib
        const hair = i
          ? sm(x, 1532, 1580) * sm(y, 178, 230) * (1 - sm(y, 242, 280))
          : (1 - sm(x, 752, 814)) * sm(y, 177, 213) * (1 - sm(y, 224, 257))
        const scarf = i
          ? sm(x, 1562, 1672) * sm(y, 254, 326) * (1 - sm(y, 345, 397))
          : (1 - sm(x, 570, 789)) * sm(y, 246, 410) * (1 - sm(y, 447, 550))
        const hem = i
          ? sm(x, 1520, 1665) * sm(y, 506, 749)
          : sm(y, 640, 756) *
            (1 - sm(x, 826, 958)) *
            (1 - sm(y - 0.62 * x, 214, 274))
        const sleeve = i
          ? sm(x, 1493, 1544) * sm(y, 410, 555) * (1 - sm(y, 555, 600))
          : sm(y, 421, 589) * (1 - sm(x, 651, 720))
        weights.push({ hair, scarf, hem, sleeve, rib, chest })
      }
      const locks = []
      for (let j = 0; j < 13; j++) {
        const g = new T.BufferGeometry(),
          v = new T.BufferAttribute(new Float32Array(39), 3)
        g.setAttribute('position', v)
        let line = new T.Line(
          g,
          new T.LineBasicMaterial({
            color: j % 4 === 0 ? 0x523528 : 0x130e0d,
            transparent: true,
            opacity: 0.59,
            depthWrite: false,
          }),
        )
        line.frustumCulled = false
        line.renderOrder = 2
        root.add(line)
        locks.push(v)
      }
      figures.push({ el, i, pos, rest, weights, root, locks, tint })
    })
    resize()
    refresh()
  }
  image.src = document.getElementById('actorSource').getAttribute('href')
  function resize() {
    view.right = innerWidth
    view.bottom = -innerHeight
    view.top = 0
    view.updateProjectionMatrix()
    for (let { el, root, tint, rest } of figures) {
      const r = el.getBoundingClientRect(),
        b = el.viewBox.baseVal,
        s = r.height / b.height
      const compact = innerWidth / innerHeight <= 1.3
      for (let k = 0; k < tint.count; k++)
        tint.setW(
          k,
          compact
            ? 1 -
                T.MathUtils.smoothstep(
                  (-rest[k * 3 + 1] - 73) / 868,
                  0.48,
                  0.94,
                )
            : 1,
        )
      tint.needsUpdate = true
      root.scale.setScalar(s)
      root.position.set(r.left - b.x * s, -r.top + b.y * s, 0)
    }
  }
  function render(t) {
    if (!figures.length) return
    let wind =
      Math.sin(t * 2.08) +
      0.41 * Math.sin(t * 3.55 + 0.5) +
      0.24 * Math.sin(t * 5.2)
    for (const { el, i, pos, rest, weights, root, locks } of figures) {
      el.classList.add('posed')
      const breathe = Math.sin(t * (i ? 1.64 : 1.43) + i * 2.1)
      const tilt = (i ? -1 : 1) * breathe
      for (let k = 0; k < weights.length; k++) {
        const { rib, chest, hair, scarf, hem, sleeve } = weights[k]
        const x = rest[k * 3],
          y = -rest[k * 3 + 1]
        let ripple = Math.sin(t * 3.1 + x * 0.026 - y * 0.012) + wind * 0.64
        let loose = scarf * 6 + hem * 4 + sleeve * 2
        pos.setXYZ(
          k,
          x +
            tilt * (rib * 0.86 + chest * 1.75) +
            hair * wind * 3.6 +
            loose * ripple * 0.72,
          -y +
            rib * breathe * 3.45 +
            chest * breathe * 1.4 +
            scarf * ripple * 5 +
            sleeve * wind * 2 +
            hair * wind,
          chest * breathe * 5 + loose * ripple * 1.6,
        )
      }
      pos.needsUpdate = true
      locks.forEach((v, j) => {
        for (let k = 0; k <= 12; k++) {
          const s = k / 12,
            dir = i ? 1 : -1
          let x =
            (i ? 1552 : 776) +
            tilt * 0.86 +
            dir * (j * 0.82 + Math.sin(s * 2.2) * 20 + s * 8) +
            s * s * (wind * 8 + 4 * Math.sin(j + t * 3 + s * 6))
          let y =
            (i ? 184 : 208) -
            breathe * 3.45 +
            Math.sin(j * 2) * 6 +
            s * (23 + j * 1.25) +
            s * s * (Math.sin(t * 2 + j * 0.4) * 4 + wind * 4)
          v.setXYZ(k, x, -y, 12)
        }
        v.needsUpdate = true
      })
    }
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, view)
    renderer.autoClear = true
  }
  return { resize, render }
}
