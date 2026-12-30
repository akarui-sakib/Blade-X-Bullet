import { hakama, form, limb, shoe, dress, batch, skirt } from './tailor'
import * as T from 'three'
import {
  cover,
  V,
  scene,
  group,
  mesh,
  oval,
  box,
  tube,
  material,
  steel,
  ink,
  leather,
  gold,
  weave,
  grain,
  woodGrain,
  shade,
  glow,
} from '../world'
const straw = material(0xb99151, 0.9, 0, weave),
  cloth = material(0x19283c, 0.92, 0, weave),
  denim = material(0x45526a, 0.94, 0, weave),
  wine = material(0xab2517, 0.87, 0, grain),
  sash = material(0xc4b69a, 0.93, 0, weave),
  coat = material(0x473022, 0.73, 0.04, grain),
  skin = material(0xb77a55, 0.7, 0, grain),
  beard = material(0x34251f),
  boot = material(0x38271e, 0.51, 0, grain)
skin.emissive.set(0x301005)
// Wrap diffuse light around the skin and add warm back-scatter for thin areas.
for (const mat of [
  skin,
  coat,
  cloth,
  denim,
  straw,
  steel,
  leather,
  ink,
  beard,
  boot,
  wine,
]) {
  const isSkin = mat === skin
  mat.customProgramCacheKey = () => (isSkin ? 'skin-wrap' : 'fabric-rim')
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   vec3 sunV=normalize(mat3(viewMatrix)*vec3(-.5,.85,-.5));
   float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=vec3(.32,.255,.155)*rim*(.32+.68*max(dot(sunV,normal),0.));
   ${
     isSkin
       ? `
    float wrap=clamp((dot(normal,sunV)+.48)/1.48,0.,1.);
    float transmission=pow(max(0.,dot(-normalize(sunV+normal*.3),normalize(vViewPosition))),3.);
    outgoingLight+=vec3(1.,.29,.13)*(.12*wrap+.28*transmission);
   `
       : ''
   }
   #include <opaque_fragment>
  `,
    )
  }
}
const up = V(0, 1, 0),
  pi = Math.PI
function link(o, a, b) {
  o.position.copy(a).lerp(b, 0.5)
  let dir = a.clone().sub(b)
  o.scale.y = dir.length() + 0.035
  o.quaternion.setFromUnitVectors(up, dir.normalize())
}
function chain(a, c, pole, len) {
  let n = c.clone().sub(a),
    sq = n.lengthSq() * 0.25
  n.normalize()
  return a
    .clone()
    .lerp(c, 0.5)
    .addScaledVector(
      pole.addScaledVector(n, -pole.dot(n)).normalize(),
      Math.sqrt(Math.max(0, len * len - sq)),
    )
}
export function fighter(cow) {
  let root = group(scene),
    torso = group(root),
    head = group(torso, 0, 0.69, 0),
    shadow = shade(scene, 1.68, 1.58),
    arms = [],
    legs = [],
    weapons = []
  let fabric = cow ? coat : cloth
  fabric.side = T.DoubleSide
  const tail = dress(cow, torso, head, {
    fabric,
    skin,
    wine,
    straw,
    boot,
    sash,
    denim,
  })
  const clothPose = skirt(root, cow, fabric)
  const trousers = cow ? [] : [hakama(root, cloth, -1), hakama(root, cloth, 1)]
  const gripPose = V(),
    bladePose = V()
  let race = 0,
    forward = 0,
    side = 0,
    jump = 0,
    bend = 0,
    landing = 0,
    wasAir = false,
    first = true,
    lastYaw = null
  for (let i of [-1, 1]) {
    legs.push([
      limb(root, cow ? denim : cloth, 'thigh', cow),
      limb(root, cow ? boot : cloth, 'calf', cow),
      shoe(root, cow),
    ])
    let hand = group(root)
    oval(hand, cow ? boot : skin, 0, 0, 0, 0.058, 0.073, 0.058)
    for (let k = 0; k < 4; k++)
      oval(
        hand,
        cow ? boot : skin,
        i * 0.031,
        0.041 - 0.026 * k,
        0.028,
        0.025,
        0.016,
        0.037,
      )
    oval(hand, cow ? boot : skin, -i * 0.035, 0.021, 0.03, 0.023, 0.041, 0.022)
    batch(hand)
    arms.push([
      limb(root, fabric, 'sleeve', cow),
      limb(root, cow ? coat : ink, 'fore', cow),
      hand,
    ])
    let gun = group(hand)
    weapons.push(gun)
    if (cow) {
      box(gun, boot, 0, 0, 0, 0.051, 0.157, 0.057).rotation.x = 0.28
      box(gun, steel, 0, 0.072, 0.044, 0.043, 0.069, 0.133)
      tube(gun, steel, 0, 0.097, 0.198, 0.017, 0.233).rotation.x = pi / 2
      tube(gun, steel, 0, 0.07, 0.089, 0.04, 0.084).rotation.x = pi / 2
      tube(gun, ink, 0, 0.097, 0.316, 0.012, 0.009).rotation.x = pi / 2
      tube(gun, steel, 0, 0.068, 0.203, 0.008, 0.124).rotation.x = pi / 2
      box(gun, ink, 0, 0.119, 0.292, 0.007, 0.013, 0.016)
      box(gun, steel, 0, 0.111, -0.015, 0.014, 0.047, 0.013).rotation.x = -0.55
      batch(gun)
      gun.flash = glow(gun, 0, 0.09, 0.32, 0xffad43, 0.8)
    } else if (i === 1) {
      tube(gun, ink, 0, 0, 0, 0.024, 0.357)
      for (let j = 0; j < 8; j++)
        tube(gun, gold, 0, j * 0.036 - 0.126, 0, 0.025, 0.008)
      tube(gun, gold, 0, 0.17, 0, 0.079, 0.022)
      form(
        gun,
        steel,
        Array.from({ length: 22 }, (_, k) => [
          0.18 + 0.049 * k,
          k === 21 ? 0.0004 : 0.008,
          k === 21 ? 0.001 : 0.022 - k * 0.00031,
          -0.00016 * k * k,
        ]),
        0,
        8,
      )
      batch(gun)
      gun.flare = glow(gun, 0, 0.94, 0, 0x5ad9ff, 0.95)
    }
  }
  let phase = 0,
    dead = null,
    oldTip = null
  let ribbon
  if (!cow) {
    let geo = new T.BufferGeometry()
    let positions = new T.BufferAttribute(new Float32Array(6 * 5 * 3), 3)
    geo.setAttribute('position', positions)
    ribbon = mesh(
      scene,
      geo,
      new T.MeshBasicMaterial({
        color: 0xbaeaff,
        transparent: true,
        opacity: 0.115,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
    ribbon.frustumCulled = false
    ribbon.castShadow = ribbon.receiveShadow = false
  }

  function pose(f, dt, t) {
    let {
      x,
      y,
      z,
      yaw,
      step,
      dash,
      air,
      crouch,
      attack,
      charge,
      ult,
      reload,
      hurt,
      ammo,
      flash,
    } = f
    root.position.set(x, y, z)
    root.rotation.y = lastYaw ?? yaw
    shadow.position.set(x, 0.016, z)
    shadow.material.opacity = 0.89 / (1 + y)
    if (f.hp <= 0) {
      if (ribbon) ribbon.visible = false
      if (!dead) {
        for (const [upper, lower] of legs) upper.visible = lower.visible = true
        // Retire the standing cloth surfaces and use the articulated limbs for collapse.
        for (const o of root.children) if (o.userData.drape) o.visible = false
        dead = fall(root)
      }
      dead(dt)
      return
    }
    // Smooth short angle turns across the ±π boundary and blend locomotion by time.
    const smooth = (a, b, n) => T.MathUtils.lerp(a, b, 1 - Math.exp(-n * dt))
    const s = Math.sin,
      co = Math.cos
    const wrap = (a) => Math.atan2(s(a), co(a))
    if (lastYaw === null) lastYaw = yaw
    lastYaw += wrap(yaw - lastYaw) * (1 - Math.exp(-dt * 24))
    root.rotation.y = lastYaw
    race = smooth(race, Math.min(step / 5.64, 1), 13)
    forward = smooth(forward, f.forward, 15)
    side = smooth(side, f.side, 15)
    jump = smooth(jump, air ? 1 : 0, air ? 18 : 13)
    if (wasAir && !air) landing = 0.13
    wasAir = air
    landing = smooth(landing, 0, 13)
    phase += dt * (race > 0.015 ? (8 + race * 8.2) * (1 - 0.65 * jump) : 0)
    const stride = s(phase),
      lift = co(phase),
      slash = 1 - attack / 0.47
    const ease = (a, b) => T.MathUtils.smoothstep(slash, a, b)
    const wind = Math.min(charge / 0.53, 1)
    const overhead = f.cleave && attack > 0
    const draw = ult > 0 && !cow
    const prep = overhead
      ? ease(0, 0.23) * (1 - ease(0.24, 0.48))
      : ease(0, 0.115) * (1 - ease(0.13, 0.27))
    const cut = overhead
      ? ease(0.21, 0.46) * (1 - ease(0.57, 1))
      : ease(0.105, 0.33) * (1 - ease(0.51, 1))
    const lunge = attack > 0 && !cow ? cut : 0
    bend = smooth(
      bend,
      Math.max(
        crouch * 0.347,
        wind * (cow ? 0.095 : 0.401),
        dash > 0 ? 0.252 : 0,
        draw ? 0.25 : 0,
        lunge * 0.081,
      ),
      20,
    )
    const hip =
      0.932 - bend - 0.036 * race * lift * lift + 0.005 * s(t * 2.7) - landing
    torso.position.set(0.025 * race * stride, hip, 0)
    torso.rotation.set(
      0.065 +
        0.19 * race +
        0.63 * bend -
        hurt * 1.55 +
        0.14 * lunge -
        0.15 * prep,
      (cow ? -0.29 : 0.22) +
        0.15 * stride * race +
        (cow
          ? 0.07 * flash
          : overhead
            ? -0.22 * lunge
            : 0.54 * prep - 1.09 * cut) +
        wind * 0.47,
      0.053 * lift * race + 0.09 * lunge,
    )
    head.rotation.set(
      -torso.rotation.x * 0.66 + 0.023 * s(t * 2.6),
      -0.8 * torso.rotation.y,
      -torso.rotation.z * 0.65,
    )
    tail.rotation.x = smooth(
      tail.rotation.x,
      0.48 +
        race * 0.76 +
        0.11 * s(t * 4) +
        0.13 * s(phase) * race +
        wind * 0.43,
      10,
    )
    tail.rotation.y = 0.17 * s(t * 3) + side * 0.5
    clothPose(dt, hip, race, phase, forward, side, jump > 0.25, dash, bend, t)
    torso.updateMatrix()
    // Hand and sword targets share a hilt axis, including the overhead and draw poses.
    let grip = V(
      0.116 + 0.026 * race * stride,
      hip + 0.338 + 0.025 * race * lift,
      0.38 + 0.04 * race,
    )
    let angles = V(0.69, -0.11, 0.18)
    if (overhead) {
      const raise = ease(0, 0.2) * (1 - ease(0.24, 0.47))
      grip
        .lerp(V(0.018, hip + 0.965, 0.355), raise)
        .lerp(V(0.02, hip + 0.166, 0.569), cut)
      angles.lerp(V(-0.91, 0, 0), raise).lerp(V(1.92, 0, 0), cut)
    } else {
      grip
        .lerp(V(0.292, hip + 0.488, 0.245), prep)
        .lerp(V(-0.31, hip + 0.24, 0.459), cut)
      angles.lerp(V(0.33, 0.95, -0.94), prep).lerp(V(1.46, -1.29, 0.18), cut)
    }
    grip.lerp(V(0.23, hip + 0.133, 0.2), wind)
    angles.lerp(V(1.42, 0.62, 0.04), wind)
    gripPose.lerp(grip, first ? 1 : 1 - Math.exp(-dt * (attack ? 49 : 19)))
    bladePose.lerp(angles, first ? 1 : 1 - Math.exp(-dt * (attack ? 54 : 20)))
    let rot = new T.Euler(bladePose.x, bladePose.y, bladePose.z, 'YXZ'),
      axis = up.clone().applyEuler(rot)
    for (let j = 0; j < 2; j++) {
      let i = j * 2 - 1,
        [thigh, shin, foot] = legs[j],
        a = V(i * 0.105, hip, 0)
      // Feet travel at ground speed through stance and ease forward during swing.
      const phi = ((phase + (i < 0 ? pi : 0) + pi / 2) % (2 * pi)) / (2 * pi)
      const swingTime = 0.56
      const swing =
        phi < swingTime ? Math.sin((pi * phi) / swingTime) * race : 0
      const cycle = (2 * pi) / (8 + race * 8.2)
      const reach = Math.min(0.39, cycle * 5.64 * race * (1 - swingTime) * 0.5)
      const travel =
        reach *
        (phi < swingTime
          ? -co((pi * phi) / swingTime)
          : 1 - (2 * (phi - swingTime)) / (1 - swingTime))
      const ankle = V(
        i * (0.152 + 0.121 * bend) + side * travel,
        0.098 + 0.175 * swing + jump * (j ? 0.31 : 0.146),
        i * (0.182 * (1 - race) + bend * 0.37 + 0.083 * lunge) +
          travel * forward -
          jump * (j ? 0.194 : -0.114),
      )
      if (!air) {
        const fx = x + ankle.x * co(yaw) + ankle.z * s(yaw),
          fz = z + ankle.z * co(yaw) - ankle.x * s(yaw)
        for (let ledge of cover)
          if (
            Math.abs(fx - ledge.x) < ledge.w / 2 &&
            Math.abs(fz - ledge.z) < ledge.d / 2 &&
            ledge.h - y < 0.33
          )
            ankle.y = Math.max(ankle.y, ledge.h - y + 0.098)
      }
      const knee = chain(a, ankle, V(i * (0.28 + 0.62 * bend), 0, 1), 0.448)
      link(thigh, a, knee)
      link(shin, knee, ankle)
      if (!cow) {
        thigh.visible = shin.visible = false
        trousers[j](ankle, knee, a, phase, race)
      }
      foot.position.copy(ankle)
      foot.position.z += 0.054
      foot.position.y -= 0.021
      foot.rotation.set(swing * 0.55 + jump * 0.43, i * 0.19 + side * 0.3, 0)
      const [upper, lower, hand] = arms[j],
        shoulder = V(i * 0.208, 0.478, 0).applyMatrix4(torso.matrix),
        gun = weapons[j]
      if (cow) {
        const holding =
          (j === 0 ? ammo > 6 : ammo <= 6) ||
          ult > 0 ||
          reload > 0 ||
          wind > 0.09
        const shot = flash > 0 && j === f.barrel ? flash / 0.145 : 0
        const recoil = Math.sin((1 - shot) * pi) * shot * 0.79
        const loading = reload > 0
        const r = (3 - reload) * pi * 4 + i * 1.54
        const target = loading
          ? V(
              i * (0.133 + 0.028 * co(r)),
              hip + 0.239 + 0.069 * s(r),
              0.294 + 0.062 * co(r),
            )
          : holding
            ? V(
                i * (ult ? 0.19 : 0.145),
                hip +
                  0.475 +
                  recoil * 0.336 -
                  0.103 * race +
                  0.017 * lift * race,
                0.607 - recoil * 0.236 - 0.055 * race,
              )
            : V(
                i * 0.31,
                hip - 0.063 + 0.18 * race,
                0.074 - 0.221 * i * race * stride,
              )
        const k = first
          ? 1
          : 1 - Math.exp(-dt * (shot ? 43 : loading ? 20 : 14))
        hand.position.lerp(target, k)
        gun.rotation.x = T.MathUtils.lerp(
          gun.rotation.x,
          loading
            ? -0.81 + 0.32 * s(r)
            : holding
              ? -recoil + 0.18 * race
              : 1.41,
          k,
        )
        gun.rotation.y = T.MathUtils.lerp(
          gun.rotation.y,
          loading ? -i * 0.25 : 0,
          k,
        )
        gun.visible = holding || hand.position.y > hip + 0.19
        gun.flash.visible = shot > 0.58
      } else {
        hand.position.copy(gripPose).addScaledVector(axis, j ? 0 : -0.129)
        gun.rotation.copy(rot)
        if (j) gun.flare.visible = ult > 0 || wind > 0.61
      }
      let elbow = chain(shoulder, hand.position, V(i * 0.83, -1, -0.49), 0.322)
      link(upper, shoulder, elbow)
      link(lower, elbow, hand.position)
      if (!cow) {
        upper.scale.z = smooth(
          upper.scale.z,
          1.24 + 0.37 * race + 0.32 * cut,
          11,
        )
        upper.position.y -= 0.024
      }
    }
    first = false
  }
  return {
    root,
    torso,
    head,
    tail,
    arms,
    legs,
    weapons,
    pose(f, dt, t) {
      pose(f, dt, t)
      if (!ribbon || f.hp <= 0) return
      let sword = weapons[1],
        p = ribbon.geometry.attributes.position
      let tip = sword.localToWorld(V(0, 1.25, -0.049)),
        base = sword.localToWorld(V(0, 0.69, 0))
      ribbon.visible = f.attack > 0.06 && !!oldTip
      if (ribbon.visible) {
        p.array.copyWithin(18, 0, p.array.length - 18)
        let verts = [tip, base, oldTip[0], oldTip[0], base, oldTip[1]]
        verts.forEach((v, i) => p.setXYZ(i, v.x, v.y, v.z))
        p.needsUpdate = true
      } else p.array.fill(0)
      oldTip = f.attack > 0.06 ? [tip, base] : null
    },
    dispose() {
      root.traverse((o) => {
        if (o.userData.custom) o.geometry.dispose()
      })
      scene.remove(root, shadow)
      shadow.geometry.dispose()
      shadow.material.dispose()
      if (ribbon) {
        scene.remove(ribbon)
        ribbon.material.dispose()
        ribbon.geometry.dispose()
      }
    },
  }
}
// Verlet motion for the torso, head and free limbs, with ground constraints.
function fall(root) {
  let nodes = [],
    ties = []
  function point(p) {
    nodes.push({
      p,
      prev: p
        .clone()
        .add(V(Math.random() * 0.026, 0.005, 0.045 + Math.random() * 0.03)),
    })
    return p
  }
  let hip = point(V(0, 0.87, 0)),
    neck = point(V(0, 1.48, 0))
  ties.push([hip, neck, 0.61])
  let posed = []
  for (let o of root.children) {
    if (o.userData.drape) continue
    if (o === root.children[0]) {
      posed.push(() => {
        o.position.copy(hip)
        o.quaternion.setFromUnitVectors(up, neck.clone().sub(hip).normalize())
      })
      continue
    }
    let target = o.position.y > 1 ? neck : hip,
      n = point(o.position.clone())
    ties.push([target, n, target.distanceTo(n)])
    if (o.isGroup)
      for (let g of o.children) if (g.flash) g.flash.visible = false
    posed.push(() => {
      o.position.copy(n)
      if (o.isMesh && o.scale.y > 0.19)
        o.quaternion.setFromUnitVectors(up, target.clone().sub(n).normalize())
    })
  }
  let acc = 0
  return (dt) => {
    acc += dt
    while (acc > 1 / 60) {
      acc -= 1 / 60
      for (let n of nodes) {
        let v = n.p
          .clone()
          .sub(n.prev)
          .multiplyScalar(n.p.y < 0.19 ? 0.81 : 0.985)
        n.prev.copy(n.p)
        n.p.add(v)
        n.p.y -= 0.0044
      }
      for (let j = 0; j < 6; j++) {
        for (let [a, b, len] of ties) {
          let d = b.clone().sub(a),
            l = d.length() || 1
          d.multiplyScalar(((l - len) * 0.5) / l)
          a.add(d)
          b.sub(d)
        }
        for (let n of nodes) n.p.y = Math.max(0.17 - root.position.y, n.p.y)
      }
    }
    posed.forEach((fn) => fn())
  }
}
